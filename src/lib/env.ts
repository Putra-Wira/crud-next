import { z, type ZodIssue } from "zod";

const supabaseEnvSchema = z.object({
  SUPABASE_URL: z
    .string()
    .trim()
    .url("SUPABASE_URL harus berupa URL valid")
    .transform((url) => url.replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "")),
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .trim()
    .min(1, "SUPABASE_SERVICE_ROLE_KEY wajib diisi"),
});

const telegramEnvSchema = z.object({
  TELEGRAM_BOT_TOKEN: z
    .string({ error: "TELEGRAM_BOT_TOKEN wajib diisi" })
    .trim()
    .min(1, "TELEGRAM_BOT_TOKEN wajib diisi"),
  TELEGRAM_CHAT_ID: z
    .string({ error: "TELEGRAM_CHAT_ID wajib diisi" })
    .trim()
    .min(1, "TELEGRAM_CHAT_ID wajib diisi"),
});

export type SupabaseEnv = z.infer<typeof supabaseEnvSchema>;
export type TelegramEnv = z.infer<typeof telegramEnvSchema>;

function formatEnvIssues(issues: ZodIssue[]): string {
  return issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
}

/**
 * Validasi dan ambil konfigurasi Supabase khusus server.
 * Menormalkan URL jika mengandung akhiran `/rest/v1/`.
 */
export function getSupabaseEnv(): SupabaseEnv {
  const parsed = supabaseEnvSchema.safeParse({
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });

  if (!parsed.success) {
    throw new Error(
      `Konfigurasi environment Supabase tidak valid: ${formatEnvIssues(parsed.error.issues)}`
    );
  }

  return parsed.data;
}

/**
 * Validasi konfigurasi Telegram secara aman (tidak melempar error agar CRUD tetap berjalan).
 */
export function getTelegramEnv():
  | { ok: true; data: TelegramEnv }
  | { ok: false; error: string } {
  const parsed = telegramEnvSchema.safeParse({
    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN,
    TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID,
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: `Konfigurasi Telegram belum lengkap: ${formatEnvIssues(parsed.error.issues)}`,
    };
  }

  return { ok: true, data: parsed.data };
}

/**
 * Mengambil secret token opsional untuk verifikasi header webhook Telegram.
 */
export function getTelegramWebhookSecret(): string | null {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  return secret && secret.length > 0 ? secret : null;
}
