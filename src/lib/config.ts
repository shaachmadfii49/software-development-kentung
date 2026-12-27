import type { SystemHealthStatus } from "@/types/scam";

export function getServerConfig() {
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim() || "";
  const geminiModel = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const groqApiKey = process.env.GROQ_API_KEY?.trim() || "";
  const groqModel = process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile";
  const groqVisionModel =
    process.env.GROQ_VISION_MODEL?.trim() || "meta-llama/llama-4-scout-17b-16e-instruct";
  const supabaseUrl = process.env.SUPABASE_URL?.trim() || "";
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  const telegramBotToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || "";
  const telegramChatId = process.env.TELEGRAM_CHAT_ID?.trim() || "";

  return {
    geminiApiKey,
    geminiModel,
    groqApiKey,
    groqModel,
    groqVisionModel,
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
