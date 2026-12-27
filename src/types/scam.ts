export type CaseStatus =
  | "NEEDS_CLARIFICATION"
  | "AWAITING_APPROVAL"
  | "DISPATCHED"
  | "CANCELLED";

export type RiskLevel = "KRITIS" | "TINGGI" | "SEDANG" | "RENDAH";

export type ActorType = "ai_agent" | "system" | "human";

export type DispatchChannel = "bank" | "iasc" | "komdigi" | "telegram";

export interface EvidenceFileMeta {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: "transfer_receipt" | "chat_screenshot" | "other";
}

export interface EvidenceUploadInput {
  name: string;
  mimeType: string;
  dataUrl: string;
  kind?: "transfer_receipt" | "chat_screenshot" | "other";
}

export interface ExtractedScamData {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  amount: number | null;
  transactionDate: string; // YYYY-MM-DD
  transactionTime: string; // HH:mm
  scammerPhone: string;
  phishingUrl: string;
  scamPlatform: string; // WhatsApp, Telegram, Instagram, Web, dll.
  scamCategory: string;
  referenceNumber: string;
  chronology: string;
  clarityScore: number; // 0.0 - 1.0
  uncertainFields: string[];
  aiNotes: string;
}

export interface TaskPlanItem {
  id: string;
  title: string;
  actor: ActorType;
  status: "done" | "in_progress" | "waiting_human" | "blocked" | "pending" | "skipped";
  detail: string;
}

export interface ClarificationQuestion {
  field: keyof ExtractedScamData | "general";
  question: string;
  reason: string;
  placeholder?: string;
}

export interface ScamRegistryRecord {
  id: string;
  entity_type: "bank_account" | "phone" | "url" | "ewallet";
  identifier: string;
  normalized_identifier: string;
  bank_name: string | null;
  alias_name: string | null;
  category: string;
  report_count: number;
  total_reported_loss: number;
  verified_level: "verified" | "community" | "watch";
  notes: string | null;
  last_reported_at: string;
}

export interface RegistryMatch {
  record: ScamRegistryRecord;
  matchedField: "accountNumber" | "scammerPhone" | "phishingUrl";
  matchedValue: string;
  summary: string;
}

export interface RiskFactor {
  code: string;
  label: string;
  points: number;
  reason: string;
  severity: "critical" | "high" | "medium" | "low";
}

export interface RiskAssessment {
  score: number; // 0 - 100
  level: RiskLevel;
  headline: string;
  recommendation: string;
  minutesSinceTransfer: number | null;
  goldenHourRemainingMinutes: number | null;
  isWithinGoldenHour: boolean;
  factors: RiskFactor[];
}

export interface ChannelSelection {
  bank: boolean;
  iasc: boolean;
  komdigi: boolean;
  telegram: boolean;
}

export interface RecoveryChecklistItem {
  id: string;
  title: string;
  description: string;
  priority: "DARURAT" | "TINGGI" | "PENTING";
  completed: boolean;
}

export interface DispatchLogRecord {
  id: string;
  case_id: string;
  ticket_number: string;
  channel: DispatchChannel;
  recipient_name: string;
  delivery_mode: "mock_endpoint" | "telegram_live" | "telegram_simulated";
  status: "sent" | "failed" | "skipped";
  reference_number: string;
  payload: Record<string, unknown>;
  response_summary: string;
  sent_at: string;
}

export interface AuditEventRecord {
  id: string;
  case_id: string;
  actor: ActorType;
  action: string;
  detail: string;
  created_at: string;
}

export interface ScamCaseRecord {
  id: string;
  ticket_number: string;
  status: CaseStatus;
  ai_provider: string;
  user_story: string;
  victim_name: string;
  victim_contact: string;
  family_contact_name: string;
  family_telegram_chat_id: string;
  extracted_data: ExtractedScamData;
  task_plan: TaskPlanItem[];
  clarification_questions: ClarificationQuestion[];
  clarification_answers: Record<string, string>;
  registry_matches: RegistryMatch[];
  risk_assessment: RiskAssessment;
  report_narrative: string;
  evidence_files: EvidenceFileMeta[];
  selected_channels: ChannelSelection;
  recovery_checklist: RecoveryChecklistItem[];
  approved_at: string | null;
  approved_by: string | null;
  cancelled_at: string | null;
  dispatched_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CaseBundle {
  caseRecord: ScamCaseRecord;
  dispatchLogs: DispatchLogRecord[];
  auditEvents: AuditEventRecord[];
}

export interface SystemHealthStatus {
  geminiConfigured: boolean;
  groqConfigured: boolean;
  supabaseConfigured: boolean;
  telegramConfigured: boolean;
  activeAiLabel: string;
  storageLabel: string;
  telegramLabel: string;
}
