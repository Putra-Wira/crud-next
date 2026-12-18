import { getTelegramEnv } from "@/lib/env";

export type TelegramSendResult =
  | { ok: true }
  | { ok: false; error: string };

export interface TelegramInlineKeyboardButton {
  text: string;
  callback_data: string;
}

export interface TelegramInlineKeyboardMarkup {
  inline_keyboard: TelegramInlineKeyboardButton[][];
}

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

async function postTelegramApi(
  method: string,
  body: Record<string, unknown>
): Promise<TelegramSendResult> {
  if (typeof window !== "undefined") {
    return {
      ok: false,
      error: "Telegram API client hanya boleh dipanggil di sisi server",
    };
  }

  const envResult = getTelegramEnv();
  if (!envResult.ok) {
    return { ok: false, error: envResult.error };
  }

  const endpoint = `https://api.telegram.org/bot${envResult.data.TELEGRAM_BOT_TOKEN}/${method}`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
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

/**
 * Mengirim pesan HTML ke Bot Telegram dengan dukungan opsional inline keyboard.
 */
export async function sendTelegramMessage(
  htmlText: string,
  options?: {
    chatId?: string;
    replyMarkup?: TelegramInlineKeyboardMarkup;
  }
): Promise<TelegramSendResult> {
  const envResult = getTelegramEnv();
  if (!envResult.ok) {
    return { ok: false, error: envResult.error };
  }

  const targetChatId =
    options?.chatId?.trim() || envResult.data.TELEGRAM_CHAT_ID;

  return postTelegramApi("sendMessage", {
    chat_id: targetChatId,
    text: clampTelegramHtml(htmlText),
    parse_mode: "HTML",
    ...(options?.replyMarkup ? { reply_markup: options.replyMarkup } : {}),
  });
}

/**
 * Memperbarui pesan Telegram yang sudah ada secara in-place (dipakai saat tombol inline ditekan).
 */
export async function editTelegramMessage(options: {
  chatId: string;
  messageId: number;
  htmlText: string;
  replyMarkup?: TelegramInlineKeyboardMarkup;
}): Promise<TelegramSendResult> {
  const result = await postTelegramApi("editMessageText", {
    chat_id: options.chatId,
    message_id: options.messageId,
    text: clampTelegramHtml(options.htmlText),
    parse_mode: "HTML",
    ...(options.replyMarkup ? { reply_markup: options.replyMarkup } : {}),
  });

  if (!result.ok && result.error.includes("message is not modified")) {
    return { ok: true };
  }

  return result;
}

/**
 * Menjawab callback query agar indikator loading pada tombol Telegram segera berhenti.
 */
export async function answerCallbackQuery(
  callbackQueryId: string,
  text?: string
): Promise<TelegramSendResult> {
  return postTelegramApi("answerCallbackQuery", {
    callback_query_id: callbackQueryId,
    ...(text ? { text } : {}),
  });
}
