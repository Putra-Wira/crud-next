import { getTelegramEnv } from "@/lib/env";

export type TelegramSendResult =
  | { ok: true }
  | { ok: false; error: string };

interface TelegramApiResponse {
  ok?: boolean;
  description?: string;
  error_code?: number;
}

const TELEGRAM_MAX_LENGTH = 4096;

function clampTelegramHtml(text: string): string {
  if (text.length <= TELEGRAM_MAX_LENGTH) {
    return text;
  }

  const suffix = "\n\n<i>... (pesan dipotong karena melebihi batas Telegram)</i>";
  return `${text.slice(0, TELEGRAM_MAX_LENGTH - suffix.length)}${suffix}`;
}

/**
 * Mengirim pesan HTML ke Bot Telegram melalui Telegram Bot API.
 * Tidak melempar error agar kegagalan jaringan Telegram tidak menggagalkan operasi database.
 */
export async function sendTelegramMessage(
  htmlText: string,
  options?: { chatId?: string }
): Promise<TelegramSendResult> {
  if (typeof window !== "undefined") {
    return {
      ok: false,
      error: "sendTelegramMessage() hanya boleh dipanggil di sisi server",
    };
  }

  const envResult = getTelegramEnv();
  if (!envResult.ok) {
    return { ok: false, error: envResult.error };
  }

  const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID } = envResult.data;
  const targetChatId = options?.chatId?.trim() || TELEGRAM_CHAT_ID;
  const endpoint = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        chat_id: targetChatId,
        text: clampTelegramHtml(htmlText),
        parse_mode: "HTML",
      }),
      signal: AbortSignal.timeout(5000),
    });

    const payload = (await response
      .json()
      .catch(() => null)) as TelegramApiResponse | null;

    if (!response.ok || !payload?.ok) {
      const description =
        payload?.description ??
        `HTTP ${response.status} ${response.statusText}`;
      return { ok: false, error: description };
    }

    return { ok: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Gagal menghubungi Telegram API";
    return { ok: false, error: message };
  }
}
