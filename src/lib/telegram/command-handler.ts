import { getTelegramEnv } from "@/lib/env";
import { formatZodErrors } from "@/lib/api-response";
import {
  answerCallbackQuery,
  editTelegramMessage,
  sendTelegramMessage,
} from "@/lib/telegram/client";
import {
  escapeHtml,
  formatActivityLogsBotReply,
} from "@/lib/telegram/formatter";
import {
  buildLogsKeyboard,
  decodeLogsCallbackData,
  getWibDateString,
  STARTER_MENU_KEYBOARD,
} from "@/lib/telegram/keyboard";
import { activityLogQuerySchema } from "@/features/activity-logs/schemas/activity-log.schema";
import { listActivityLogs } from "@/features/activity-logs/services/activity-log.service";
import type { ListActivityLogsParams } from "@/features/activity-logs/types/activity-log.types";

export interface TelegramUpdate {
  update_id?: number;
  message?: {
    message_id?: number;
    text?: string;
    chat?: {
      id: number | string;
      type?: string;
    };
  };
  callback_query?: {
    id: string;
    data?: string;
    message?: {
      message_id: number;
      chat?: {
        id: number | string;
        type?: string;
      };
    };
  };
}

function resolveDateShortcut(value: string): string {
  const lower = value.toLowerCase();
  if (lower === "today" || lower === "hari-ini") {
    return getWibDateString(0);
  }
  if (lower === "yesterday" || lower === "kemarin") {
    return getWibDateString(-1);
  }
  return value;
}

function buildHelpMessage(): string {
  return [
    "🤖 <b>Bot Monitoring Sistem Data Siswa</b>",
    "",
    "Bot ini otomatis mengirim notifikasi <b>hanya saat terjadi error</b> (validasi, duplikat, maupun server 500). Gunakan tombol di bawah atau ketik perintah berikut:",
    "",
    "<b>Perintah cepat:</b>",
    "• <code>/today</code> — log aktivitas hari ini (WIB)",
    "• <code>/yesterday</code> — log aktivitas kemarin",
    "• <code>/errors</code> — khusus log gagal (<code>FAILED</code>)",
    "• <code>/logs</code> — aktivitas terbaru + tombol filter",
    "• <code>/logs 2026-12-18</code> — log tanggal tertentu",
    "• <code>/logs?date=2026-12-18&amp;status=FAILED</code>",
    "• <code>/logs from=2026-12-15 to=2026-12-18</code>",
  ].join("\n");
}

function parseLogsCommandArgs(
  rawArgs: string,
  forcedStatus?: "FAILED"
):
  | { ok: true; queryInput: Record<string, string | number> }
  | { ok: false; message: string } {
  const normalized = rawArgs.trim().replace(/^\?/, "").replace(/&/g, " ");
  const tokens = normalized ? normalized.split(/\s+/) : [];

  const queryInput: Record<string, string | number> = {
    limit: 8,
    page: 1,
  };

  for (const token of tokens) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(token)) {
      queryInput.date = token;
      continue;
    }

    const lowerToken = token.toLowerCase();
    if (
      lowerToken === "today" ||
      lowerToken === "hari-ini" ||
      lowerToken === "yesterday" ||
      lowerToken === "kemarin"
    ) {
      queryInput.date = resolveDateShortcut(lowerToken);
      continue;
    }

    if (!token.includes("=")) {
      return {
        ok: false,
        message: `Parameter <code>${escapeHtml(token)}</code> tidak dikenali. Contoh: <code>/logs 2026-12-18</code> atau <code>/logs date=2026-12-18 status=FAILED</code>`,
      };
    }

    const eqIndex = token.indexOf("=");
    const rawKey = token.slice(0, eqIndex).trim().toLowerCase();
    const rawValue = token.slice(eqIndex + 1).trim();

    if (!rawValue) {
      return {
        ok: false,
        message: `Nilai untuk parameter <code>${escapeHtml(rawKey)}</code> tidak boleh kosong.`,
      };
    }

    switch (rawKey) {
      case "date":
      case "tanggal":
        queryInput.date = resolveDateShortcut(rawValue);
        break;
      case "start_date":
      case "from":
        queryInput.start_date = resolveDateShortcut(rawValue);
        break;
      case "end_date":
      case "to":
        queryInput.end_date = resolveDateShortcut(rawValue);
        break;
      case "status":
        queryInput.status = rawValue.toUpperCase();
        break;
      case "action":
        queryInput.action = rawValue.toUpperCase();
        break;
      case "limit":
        queryInput.limit = rawValue;
        break;
      case "page":
        queryInput.page = rawValue;
        break;
      default:
        return {
          ok: false,
          message: `Query param <code>${escapeHtml(rawKey)}</code> tidak didukung. Gunakan: <code>date</code>, <code>start_date</code>, <code>end_date</code>, <code>status</code>, <code>action</code>, <code>limit</code>, atau <code>page</code>.`,
        };
    }
  }

  if (forcedStatus) {
    queryInput.status = forcedStatus;
  }

  return { ok: true, queryInput };
}

function summarizeFilters(query: ListActivityLogsParams): string {
  const parts: string[] = [];
  if (query.date) parts.push(`date=${query.date}`);
  if (query.start_date) parts.push(`start_date=${query.start_date}`);
  if (query.end_date) parts.push(`end_date=${query.end_date}`);
  if (query.action) parts.push(`action=${query.action}`);
  if (query.status) parts.push(`status=${query.status}`);
  return parts.length > 0 ? parts.join(", ") : "Terbaru (Semua)";
}

async function respondWithLogs(options: {
  chatId: string;
  queryInput: Record<string, unknown>;
  editMessageId?: number;
}): Promise<void> {
  const validation = activityLogQuerySchema.safeParse(options.queryInput);
  if (!validation.success) {
    const fieldErrors = formatZodErrors(validation.error);
    const errorLines = Object.entries(fieldErrors)
      .map(
        ([k, msgs]) =>
          `• <code>${escapeHtml(k)}</code>: ${escapeHtml(msgs.join(", "))}`
      )
      .join("\n");

    await sendTelegramMessage(
      `⚠️ <b>Query parameter tidak valid:</b>\n${errorLines}`,
      { chatId: options.chatId }
    );
    return;
  }

  const query: ListActivityLogsParams = {
    ...validation.data,
    limit: Math.min(validation.data.limit, 20),
  };

  try {
    const result = await listActivityLogs(query);
    const title =
      query.status === "FAILED" ? "Daftar Log Error" : "Riwayat Aktivitas";
    const replyText = formatActivityLogsBotReply({
      title,
      filterSummary: summarizeFilters(query),
      logs: result.items,
      pagination: result.pagination,
    });
    const keyboard = buildLogsKeyboard(query, result.pagination);

    if (options.editMessageId !== undefined) {
      await editTelegramMessage({
        chatId: options.chatId,
        messageId: options.editMessageId,
        htmlText: replyText,
        replyMarkup: keyboard,
      });
    } else {
      await sendTelegramMessage(replyText, {
        chatId: options.chatId,
        replyMarkup: keyboard,
      });
    }
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Gagal mengambil data log";
    await sendTelegramMessage(
      `🚨 <b>Gagal membaca database log:</b> ${escapeHtml(msg)}`,
      { chatId: options.chatId }
    );
  }
}

async function handleCallbackQuery(
  callback: NonNullable<TelegramUpdate["callback_query"]>,
  allowedChatId: string
): Promise<void> {
  const chatId = callback.message?.chat?.id;
  const messageId = callback.message?.message_id;

  if (chatId === undefined || chatId === null || messageId === undefined) {
    await answerCallbackQuery(callback.id);
    return;
  }

  const chatIdStr = String(chatId);
  if (chatIdStr !== allowedChatId) {
    await answerCallbackQuery(callback.id, "⛔ Akses ditolak.");
    return;
  }

  const decodedQuery = callback.data
    ? decodeLogsCallbackData(callback.data)
    : null;

  if (!decodedQuery) {
    await answerCallbackQuery(callback.id, "Tombol tidak dikenali.");
    return;
  }

  await answerCallbackQuery(callback.id);
  await respondWithLogs({
    chatId: chatIdStr,
    queryInput: decodedQuery as Record<string, unknown>,
    editMessageId: messageId,
  });
}

/**
 * Memproses update pesan teks maupun tombol inline callback_query dari Telegram Webhook.
 */
export async function handleTelegramUpdate(
  update: TelegramUpdate
): Promise<void> {
  const envResult = getTelegramEnv();
  if (!envResult.ok) {
    return;
  }

  const allowedChatId = envResult.data.TELEGRAM_CHAT_ID;

  if (update.callback_query) {
    await handleCallbackQuery(update.callback_query, allowedChatId);
    return;
  }

  const chatId = update.message?.chat?.id;
  const rawText = update.message?.text?.trim();

  if (chatId === undefined || chatId === null || !rawText) {
    return;
  }

  const chatIdStr = String(chatId);
  if (chatIdStr !== allowedChatId) {
    await sendTelegramMessage(
      "⛔ Akses ditolak. Bot ini hanya melayani admin terdaftar.",
      { chatId: chatIdStr }
    );
    return;
  }

  if (!rawText.startsWith("/")) {
    await sendTelegramMessage(
      "Pilih tombol cepat di bawah atau ketik <code>/logs</code>, <code>/today</code>, <code>/errors</code>, <code>/help</code>.",
      { chatId: chatIdStr, replyMarkup: STARTER_MENU_KEYBOARD }
    );
    return;
  }

  const match = rawText.match(/^(\/[a-zA-Z0-9_]+)(?:@[a-zA-Z0-9_]+)?([\s\S]*)$/);
  if (!match) {
    return;
  }

  const command = match[1].toLowerCase();
  const rawArgs = match[2] ?? "";

  if (command === "/start" || command === "/help") {
    await sendTelegramMessage(buildHelpMessage(), {
      chatId: chatIdStr,
      replyMarkup: STARTER_MENU_KEYBOARD,
    });
    return;
  }

  if (command === "/today") {
    await respondWithLogs({
      chatId: chatIdStr,
      queryInput: { date: getWibDateString(0), limit: 8, page: 1 },
    });
    return;
  }

  if (command === "/yesterday") {
    await respondWithLogs({
      chatId: chatIdStr,
      queryInput: { date: getWibDateString(-1), limit: 8, page: 1 },
    });
    return;
  }

  if (command !== "/logs" && command !== "/errors") {
    await sendTelegramMessage(
      `Perintah <code>${escapeHtml(command)}</code> tidak dikenal.\n\n${buildHelpMessage()}`,
      { chatId: chatIdStr, replyMarkup: STARTER_MENU_KEYBOARD }
    );
    return;
  }

  const parsedArgs = parseLogsCommandArgs(
    rawArgs,
    command === "/errors" ? "FAILED" : undefined
  );

  if (!parsedArgs.ok) {
    await sendTelegramMessage(`⚠️ ${parsedArgs.message}`, {
      chatId: chatIdStr,
    });
    return;
  }

  await respondWithLogs({
    chatId: chatIdStr,
    queryInput: parsedArgs.queryInput,
  });
}
