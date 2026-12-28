import type { SystemHealthStatus } from "@/types/scam";

const env = (key: string, fallback = "") => process.env[key]?.trim() || fallback;

export function getServerConfig() {
  const supabaseUrl = env("SUPABASE_URL");
  const supabaseServiceRoleKey = env("SUPABASE_SERVICE_ROLE_KEY");
  const telegramBotToken = env("TELEGRAM_BOT_TOKEN");
  const telegramChatId = env("TELEGRAM_CHAT_ID");

  return {
    geminiApiKey: env("GEMINI_API_KEY"),
    geminiModel: env("GEMINI_MODEL", "gemini-2.5-flash"),
    groqApiKey: env("GROQ_API_KEY"),
    groqModel: env("GROQ_MODEL", "llama-3.3-70b-versatile"),
    groqVisionModel: env("GROQ_VISION_MODEL", "meta-llama/llama-4-scout-17b-16e-instruct"),
    supabaseUrl,
    supabaseServiceRoleKey,
    telegramBotToken,
    telegramChatId,
    supabaseConfigured: Boolean(supabaseUrl && supabaseServiceRoleKey),
    telegramConfigured: Boolean(telegramBotToken && telegramChatId),
  };
}

export function getSystemHealth(): SystemHealthStatus {
  const cfg = getServerConfig();
  const geminiConfigured = Boolean(cfg.geminiApiKey);
  const groqConfigured = Boolean(cfg.groqApiKey);

  let activeAiLabel = "Mode Demo Heuristik (isi GEMINI_API_KEY / GROQ_API_KEY)";
  if (geminiConfigured && groqConfigured) {
    activeAiLabel = `Gemini Flash (${cfg.geminiModel}) + Fallback Groq`;
  } else if (geminiConfigured) {
    activeAiLabel = `Gemini Flash (${cfg.geminiModel})`;
  } else if (groqConfigured) {
    activeAiLabel = `Groq (${cfg.groqModel})`;
  }

  return {
    geminiConfigured,
    groqConfigured,
    supabaseConfigured: cfg.supabaseConfigured,
    telegramConfigured: cfg.telegramConfigured,
    activeAiLabel,
    storageLabel: cfg.supabaseConfigured
      ? "Supabase PostgreSQL"
      : "Penyimpanan Lokal (.data/store.json)",
    telegramLabel: cfg.telegramConfigured
      ? "Telegram Bot Aktif (Live)"
      : "Simulasi Telegram (isi TELEGRAM_BOT_TOKEN)",
  };
}
