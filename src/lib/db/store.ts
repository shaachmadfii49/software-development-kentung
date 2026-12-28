import { promises as fs } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getServerConfig } from "@/lib/config";
import { SEED_SCAM_REGISTRY } from "@/lib/db/seed-data";
import {
  normalizeAccountNumber,
  normalizeDomain,
  normalizePhone,
} from "@/lib/format";
import type {
  ActorType,
  AuditEventRecord,
  CaseBundle,
  DispatchChannel,
  DispatchLogRecord,
  ScamCaseRecord,
  ScamRegistryRecord,
} from "@/types/scam";

interface LocalDatabaseShape {
  scam_registry: ScamRegistryRecord[];
  cases: ScamCaseRecord[];
  dispatch_logs: DispatchLogRecord[];
  audit_events: AuditEventRecord[];
}

const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "golden-hour-data")
  : path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

let supabaseSingleton: SupabaseClient | null = null;
let fileLock: Promise<unknown> = Promise.resolve();

function getSupabase(): SupabaseClient | null {
  const cfg = getServerConfig();
  if (!cfg.supabaseConfigured) return null;
  if (!supabaseSingleton) {
    supabaseSingleton = createClient(cfg.supabaseUrl, cfg.supabaseServiceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseSingleton;
}

async function readLocalDb(): Promise<LocalDatabaseShape> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<LocalDatabaseShape>;
    return {
      scam_registry: Array.isArray(parsed.scam_registry)
        ? parsed.scam_registry
        : [...SEED_SCAM_REGISTRY],
      cases: Array.isArray(parsed.cases) ? parsed.cases : [],
      dispatch_logs: Array.isArray(parsed.dispatch_logs) ? parsed.dispatch_logs : [],
      audit_events: Array.isArray(parsed.audit_events) ? parsed.audit_events : [],
    };
  } catch {
    const initial = emptyLocalDb();
    await writeLocalDb(initial);
    return initial;
  }
}

function emptyLocalDb(): LocalDatabaseShape {
  return { scam_registry: [...SEED_SCAM_REGISTRY], cases: [], dispatch_logs: [], audit_events: [] };
}

async function writeLocalDb(db: LocalDatabaseShape): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(db, null, 2), "utf-8");
}

function withFileLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = fileLock.then(fn, fn);
  fileLock = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

function mutateLocal<T>(fn: (db: LocalDatabaseShape) => T): Promise<T> {
  return withFileLock(async () => {
    const db = await readLocalDb();
    const result = fn(db);
    await writeLocalDb(db);
    return result;
  });
}

export async function listRegistryRecords(query?: string): Promise<ScamRegistryRecord[]> {
  const supabase = getSupabase();
  let rows: ScamRegistryRecord[];

  if (supabase) {
    const { data, error } = await supabase
      .from("scam_registry")
      .select("*")
      .order("report_count", { ascending: false });
    if (error) throw new Error(`Gagal membaca scam_registry dari Supabase: ${error.message}`);
    rows = (data ?? []) as ScamRegistryRecord[];
  } else {
    const db = await readLocalDb();
    rows = [...db.scam_registry].sort((a, b) => b.report_count - a.report_count);
  }

  const q = query?.trim().toLowerCase();
  if (!q) return rows;
  const qDigits = q.replace(/[^\d]/g, "");

  return rows.filter((row) => {
    const textMatch =
      row.identifier.toLowerCase().includes(q) ||
      row.normalized_identifier.toLowerCase().includes(q) ||
      (row.alias_name ?? "").toLowerCase().includes(q) ||
      (row.bank_name ?? "").toLowerCase().includes(q) ||
      row.category.toLowerCase().includes(q) ||
      (row.notes ?? "").toLowerCase().includes(q);
    const digitMatch =
      qDigits.length >= 4 &&
      row.normalized_identifier.replace(/[^\d]/g, "").includes(qDigits);
    return textMatch || digitMatch;
  });
}

export async function addRegistryRecord(input: {
  entity_type: ScamRegistryRecord["entity_type"];
  identifier: string;
  bank_name?: string | null;
  alias_name?: string | null;
  category: string;
  loss_amount?: number;
  notes?: string | null;
  verified_level?: ScamRegistryRecord["verified_level"];
}): Promise<ScamRegistryRecord> {
  const normalized =
    input.entity_type === "url"
      ? normalizeDomain(input.identifier)
      : input.entity_type === "phone"
        ? normalizePhone(input.identifier)
        : normalizeAccountNumber(input.identifier);

  if (!normalized) {
    throw new Error("Identitas penipu tidak valid.");
  }

  const now = new Date().toISOString();
  const loss = Math.max(0, Math.round(input.loss_amount ?? 0));
  const supabase = getSupabase();

  if (supabase) {
    const { data: existing } = await supabase
      .from("scam_registry")
      .select("*")
      .eq("entity_type", input.entity_type)
      .eq("normalized_identifier", normalized)
      .maybeSingle();

    if (existing) {
      const { data: updated, error } = await supabase
        .from("scam_registry")
        .update({
          report_count: (existing.report_count ?? 0) + 1,
          total_reported_loss: Number(existing.total_reported_loss ?? 0) + loss,
          last_reported_at: now,
          notes: input.notes || existing.notes,
        })
        .eq("id", existing.id)
        .select("*")
        .single();
      if (error) throw new Error(error.message);
      return updated as ScamRegistryRecord;
    }

    const { data: created, error } = await supabase
      .from("scam_registry")
      .insert({
        entity_type: input.entity_type,
        identifier: input.identifier.trim(),
        normalized_identifier: normalized,
        bank_name: input.bank_name || null,
        alias_name: input.alias_name || null,
        category: input.category.trim() || "Penipuan Online",
        report_count: 1,
        total_reported_loss: loss,
        verified_level: input.verified_level ?? "community",
        notes: input.notes || null,
        last_reported_at: now,
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return created as ScamRegistryRecord;
  }

  return mutateLocal((db) => {
    const existing = db.scam_registry.find(
      (r) =>
        r.entity_type === input.entity_type && r.normalized_identifier === normalized
    );
    if (existing) {
      existing.report_count += 1;
      existing.total_reported_loss += loss;
      existing.last_reported_at = now;
      if (input.notes) existing.notes = input.notes;
      return existing;
    }
    const created: ScamRegistryRecord = {
      id: crypto.randomUUID(),
      entity_type: input.entity_type,
      identifier: input.identifier.trim(),
      normalized_identifier: normalized,
      bank_name: input.bank_name || null,
      alias_name: input.alias_name || null,
      category: input.category.trim() || "Penipuan Online",
      report_count: 1,
      total_reported_loss: loss,
      verified_level: input.verified_level ?? "community",
      notes: input.notes || null,
      last_reported_at: now,
    };
    db.scam_registry.unshift(created);
    return created;
  });
}

export async function createCase(
  data: Omit<ScamCaseRecord, "id" | "created_at" | "updated_at">
): Promise<ScamCaseRecord> {
  const now = new Date().toISOString();
  const supabase = getSupabase();

  if (supabase) {
    const { data: created, error } = await supabase
      .from("cases")
      .insert({ ...data, created_at: now, updated_at: now })
      .select("*")
      .single();
    if (error) throw new Error(`Gagal menyimpan kasus ke Supabase: ${error.message}`);
    return created as ScamCaseRecord;
  }

  return mutateLocal((db) => {
    const record: ScamCaseRecord = { ...data, id: crypto.randomUUID(), created_at: now, updated_at: now };
    db.cases.unshift(record);
    return record;
  });
}

export async function updateCase(
  id: string,
  patch: Partial<ScamCaseRecord>
): Promise<ScamCaseRecord | null> {
  const now = new Date().toISOString();
  const supabase = getSupabase();

  if (supabase) {
    const { data: updated, error } = await supabase
      .from("cases")
      .update({ ...patch, updated_at: now })
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(`Gagal memperbarui kasus: ${error.message}`);
    return (updated as ScamCaseRecord) ?? null;
  }

  return withFileLock(async () => {
    const db = await readLocalDb();
    const idx = db.cases.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    db.cases[idx] = { ...db.cases[idx], ...patch, updated_at: now };
    await writeLocalDb(db);
    return db.cases[idx];
  });
}

export async function deleteCase(id: string): Promise<boolean> {
  const supabase = getSupabase();
  if (supabase) {
    // dispatch_logs & audit_events ikut terhapus lewat on delete cascade
    const { data, error } = await supabase.from("cases").delete().eq("id", id).select("id");
    if (error) throw new Error(`Gagal menghapus kasus: ${error.message}`);
    return (data ?? []).length > 0;
  }
  return withFileLock(async () => {
    const db = await readLocalDb();
    if (!db.cases.some((c) => c.id === id)) return false;
    db.cases = db.cases.filter((c) => c.id !== id);
    db.dispatch_logs = db.dispatch_logs.filter((l) => l.case_id !== id);
    db.audit_events = db.audit_events.filter((e) => e.case_id !== id);
    await writeLocalDb(db);
    return true;
  });
}

export async function listCases(): Promise<ScamCaseRecord[]> {
  const supabase = getSupabase();
  if (supabase) {
    const { data, error } = await supabase
      .from("cases")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(`Gagal memuat riwayat kasus: ${error.message}`);
    return (data ?? []) as ScamCaseRecord[];
  }
  const db = await readLocalDb();
  return [...db.cases].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getCaseBundle(id: string): Promise<CaseBundle | null> {
  const supabase = getSupabase();

  if (supabase) {
    const { data: caseRow, error } = await supabase
      .from("cases")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!caseRow) return null;

    const [{ data: logs }, { data: events }] = await Promise.all([
      supabase
        .from("dispatch_logs")
        .select("*")
        .eq("case_id", id)
        .order("sent_at", { ascending: true }),
      supabase
        .from("audit_events")
        .select("*")
        .eq("case_id", id)
        .order("created_at", { ascending: true }),
    ]);

    return {
      caseRecord: caseRow as ScamCaseRecord,
      dispatchLogs: (logs ?? []) as DispatchLogRecord[],
      auditEvents: (events ?? []) as AuditEventRecord[],
    };
  }

  const db = await readLocalDb();
  const caseRecord = db.cases.find((c) => c.id === id);
  if (!caseRecord) return null;

  return {
    caseRecord,
    dispatchLogs: db.dispatch_logs
      .filter((l) => l.case_id === id)
      .sort((a, b) => a.sent_at.localeCompare(b.sent_at)),
    auditEvents: db.audit_events
      .filter((e) => e.case_id === id)
      .sort((a, b) => a.created_at.localeCompare(b.created_at)),
  };
}

export async function addAuditEvent(input: {
  case_id: string;
  actor: ActorType;
  action: string;
  detail: string;
}): Promise<AuditEventRecord> {
  const now = new Date().toISOString();
  const supabase = getSupabase();

  if (supabase) {
    const { data, error } = await supabase
      .from("audit_events")
      .insert({ ...input, created_at: now })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as AuditEventRecord;
  }

  return mutateLocal((db) => {
    const record: AuditEventRecord = { id: crypto.randomUUID(), ...input, created_at: now };
    db.audit_events.push(record);
    return record;
  });
}

export async function addDispatchLog(
  input: Omit<DispatchLogRecord, "id" | "sent_at">
): Promise<DispatchLogRecord> {
  const now = new Date().toISOString();
  const supabase = getSupabase();

  if (supabase) {
    const { data, error } = await supabase
      .from("dispatch_logs")
      .insert({ ...input, sent_at: now })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as DispatchLogRecord;
  }

  return mutateLocal((db) => {
    const record: DispatchLogRecord = { id: crypto.randomUUID(), ...input, sent_at: now };
    db.dispatch_logs.unshift(record);
    return record;
  });
}

export async function listDispatchLogs(
  channel?: DispatchChannel
): Promise<DispatchLogRecord[]> {
  const supabase = getSupabase();

  if (supabase) {
    let query = supabase
      .from("dispatch_logs")
      .select("*")
      .order("sent_at", { ascending: false })
      .limit(100);
    if (channel) {
      query = query.eq("channel", channel);
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as DispatchLogRecord[];
  }

  const db = await readLocalDb();
  return db.dispatch_logs
    .filter((l) => (channel ? l.channel === channel : true))
    .sort((a, b) => b.sent_at.localeCompare(a.sent_at));
}
