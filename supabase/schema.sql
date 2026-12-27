-- ==============================================================================
-- Golden Hour Scam Response Agent - Supabase PostgreSQL Schema
-- Jalankan file ini di Supabase Dashboard -> SQL Editor -> New Query
-- ==============================================================================

create extension if not exists "pgcrypto";

-- 1. Buku Catatan Penipu (Scam Registry)
create table if not exists public.scam_registry (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('bank_account', 'phone', 'url', 'ewallet')),
  identifier text not null,
  normalized_identifier text not null,
  bank_name text,
  alias_name text,
  category text not null default 'Penipuan Online',
  report_count integer not null default 1,
  total_reported_loss bigint not null default 0,
  verified_level text not null default 'community' check (verified_level in ('verified', 'community', 'watch')),
  notes text,
  last_reported_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (entity_type, normalized_identifier)
);

create index if not exists idx_scam_registry_norm on public.scam_registry (normalized_identifier);

-- 2. Kasus Darurat Penipuan (Cases)
create table if not exists public.cases (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique,
  status text not null check (status in (
    'NEEDS_CLARIFICATION',
    'AWAITING_APPROVAL',
    'DISPATCHED',
    'CANCELLED'
  )),
  ai_provider text not null,
  user_story text not null,
  victim_name text,
  victim_contact text,
  family_contact_name text,
  family_telegram_chat_id text,
  extracted_data jsonb not null default '{}'::jsonb,
  task_plan jsonb not null default '[]'::jsonb,
  clarification_questions jsonb not null default '[]'::jsonb,
  clarification_answers jsonb not null default '{}'::jsonb,
  registry_matches jsonb not null default '[]'::jsonb,
  risk_assessment jsonb not null default '{}'::jsonb,
  report_narrative text not null default '',
  evidence_files jsonb not null default '[]'::jsonb,
  selected_channels jsonb not null default '{}'::jsonb,
  recovery_checklist jsonb not null default '[]'::jsonb,
  approved_at timestamptz,
  approved_by text,
  cancelled_at timestamptz,
  dispatched_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_cases_created_at on public.cases (created_at desc);
create index if not exists idx_cases_ticket on public.cases (ticket_number);

-- 3. Log Pengiriman / Inbox Instansi Tiruan & Telegram
create table if not exists public.dispatch_logs (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  ticket_number text not null,
  channel text not null check (channel in ('bank', 'iasc', 'komdigi', 'telegram')),
  recipient_name text not null,
  delivery_mode text not null check (delivery_mode in ('mock_endpoint', 'telegram_live', 'telegram_simulated')),
  status text not null check (status in ('sent', 'failed', 'skipped')),
  reference_number text not null,
  payload jsonb not null default '{}'::jsonb,
  response_summary text not null default '',
  sent_at timestamptz not null default now()
);

create index if not exists idx_dispatch_logs_case on public.dispatch_logs (case_id);
create index if not exists idx_dispatch_logs_channel on public.dispatch_logs (channel, sent_at desc);

-- 4. Jejak Audit (Siapa Ngerjain Apa)
create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  actor text not null check (actor in ('ai_agent', 'system', 'human')),
  action text not null,
  detail text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_audit_events_case on public.audit_events (case_id, created_at asc);

-- RLS: Akses melalui server-side service role key (aman dari akses anon langsung)
alter table public.scam_registry enable row level security;
alter table public.cases enable row level security;
alter table public.dispatch_logs enable row level security;
alter table public.audit_events enable row level security;

-- ==============================================================================
-- Data Awal (Seed) Buku Catatan Penipu - DATA FIKTIF UNTUK DEMO / PENGUJIAN
-- ==============================================================================
insert into public.scam_registry (
  entity_type, identifier, normalized_identifier, bank_name, alias_name,
  category, report_count, total_reported_loss, verified_level, notes
) values
  (
    'bank_account', '884012349901', '884012349901', 'BCA', 'BUDI SANTOSO (Diduga Rekening Penampung)',
    'Penipuan Phishing Undangan / APK', 9, 64500000, 'verified',
    'Rekening fiktif demo. Dilaporkan berulang kali dengan modus undangan pernikahan digital dan CS bank palsu.'
  ),
  (
    'bank_account', '1370098765432', '1370098765432', 'Mandiri', 'PT SOLUSI KILAT ABADI (Fiktif)',
    'Investasi Bodong / Tugas Like & Subscribe', 14, 182000000, 'verified',
    'Rekening fiktif demo. Modus deposit misi Telegram dengan janji komisi 30%.'
  ),
  (
    'bank_account', '008901223344556', '008901223344556', 'BRI', 'SITI AMINAH (Rekening Pinjaman)',
    'Penipuan Marketplace / Jual Beli', 5, 19800000, 'community',
    'Rekening fiktif demo. Modus jual HP harga miring di media sosial lalu blokir pembeli.'
  ),
  (
    'ewallet', '081299887766', '081299887766', 'DANA', 'Akun DANA Anonim',
    'Penipuan GiveAway / Hadiah Palsu', 6, 8750000, 'community',
    'Nomor e-wallet fiktif demo yang sering meminta biaya admin pencairan hadiah.'
  ),
  (
    'phone', '+6281299887766', '6281299887766', null, 'CS Palsu / Admin Telegram',
    'Impersonasi Customer Service Bank', 11, 95400000, 'verified',
    'Nomor WhatsApp fiktif demo yang mengaku petugas resmi bank untuk meminta kode OTP.'
  ),
  (
    'phone', '085711223344', '6285711223344', null, 'HRD Paruh Waktu Palsu',
    'Penipuan Lowongan Kerja / Misi Berbayar', 4, 24000000, 'watch',
    'Nomor fiktif demo yang menghubungi korban secara acak melalui WhatsApp.'
  ),
  (
    'url', 'https://blokir-kartu-bca-resmi.example.com/verifikasi', 'blokir-kartu-bca-resmi.example.com', null, 'Situs Phishing Bank Palsu',
    'Phishing Kredensial Perbankan', 17, 143000000, 'verified',
    'Domain fiktif demo (example.com). Meniru tampilan formulir perubahan tarif transfer bank.'
  ),
  (
    'url', 'https://hadiah-kilat-claim.example.net/bonus', 'hadiah-kilat-claim.example.net', null, 'Situs Undian Palsu',
    'Phishing & Pencurian Data', 7, 16200000, 'community',
    'Domain fiktif demo (example.net). Meminta PIN dan OTP e-wallet.'
  )
on conflict (entity_type, normalized_identifier) do nothing;
