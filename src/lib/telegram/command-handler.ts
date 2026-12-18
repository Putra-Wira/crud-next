import { getTelegramEnv } from "@/lib/env";
import { formatZodErrors } from "@/lib/api-response";
import { sendTelegramMessage } from "@/lib/telegram/client";
import {
  escapeHtml,
  formatActivityLogsBotReply,
} from "@/lib/telegram/formatter";
import { activityLogQuerySchema } from "@/features/activity-logs/schemas/activity-log.schema";
import { listActivityLogs } from "@/features/activity-logs/services/activity-log.service";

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
}

function getWibDateString(offsetDays = 0): string {
  const now = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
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
    "Bot ini otomatis mengirim notifikasi <b>hanya saat terjadi error</b> (validasi, duplikat, maupun server 500), dan bisa dipakai untuk mengecek riwayat aktivitas.",
    "",
    "<b>Perintah yang tersedia:</b>",
    "• <code>/logs</code> — lihat 8 aktivitas terbaru",
    "• <code>/logs 2026-12-18</code> — log pada tanggal tertentu (WIB)",
    "• <code>/logs today</code> atau <code>/logs yesterday</code>",
    "• <code>/logs date=2026-12-18 status=FAILED</code>",
    "• <code>/logs?date=2026-12-18&amp;action=CREATE&amp;limit=10</code>",
    "• <code>/logs from=2026-12-15 to=2026-12-18</code>",
    "• <code>/errors</code> atau <code>/errors 2026-12-18</code> — khusus log gagal",
    "• <code>/help</code> — tampilkan bantuan ini",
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

function summarizeFilters(query: {
  date?: string;
  start_date?: string;
  end_date?: string;
  status?: string;
  action?: string;
}): string {
  const parts: string[] = [];
  if (query.date) parts.push(`date=${query.date}`);
  if (query.start_date) parts.push(`start_date=${query.start_date}`);
  if (query.end_date) parts.push(`end_date=${query.end_date}`);
  if (query.action) parts.push(`action=${query.action}`);
  if (query.status) parts.push(`status=${query.status}`);
  return parts.length > 0 ? parts.join(", ") : "Terbaru (Semua)";
}

/**
 * Memproses update pesan dari Telegram Webhook dan membalas perintah admin.
 */
export async function handleTelegramUpdate(
  update: TelegramUpdate
): Promise<void> {
  const envResult = getTelegramEnv();
  if (!envResult.ok) {
    return;
  }

  const chatId = update.message?.chat?.id;
  const rawText = update.message?.text?.trim();

  if (chatId === undefined || chatId === null || !rawText) {
    return;
  }

  const chatIdStr = String(chatId);
  if (chatIdStr !== envResult.data.TELEGRAM_CHAT_ID) {
    await sendTelegramMessage(
      "⛔ Akses ditolak. Bot ini hanya melayani admin terdaftar.",
      { chatId: chatIdStr }
    );
    return;
  }

  if (!rawText.startsWith("/")) {
    await sendTelegramMessage(
      "Gunakan perintah <code>/logs</code>, <code>/errors</code>, atau <code>/help</code>.",
      { chatId: chatIdStr }
    );
    return;
  }

  // Mendukung /logs?date=... maupun /logs date=... serta /logs@botname
  const match = rawText.match(/^(\/[a-zA-Z0-9_]+)(?:@[a-zA-Z0-9_]+)?([\s\S]*)$/);
  if (!match) {
    return;
  }

  const command = match[1].toLowerCase();
  const rawArgs = match[2] ?? "";

  if (command === "/start" || command === "/help") {
    await sendTelegramMessage(buildHelpMessage(), { chatId: chatIdStr });
    return;
  }

  if (command !== "/logs" && command !== "/errors") {
    await sendTelegramMessage(
      `Perintah <code>${escapeHtml(command)}</code> tidak dikenal.\n\n${buildHelpMessage()}`,
      { chatId: chatIdStr }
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

  const validation = activityLogQuerySchema.safeParse(parsedArgs.queryInput);
  if (!validation.success) {
    const fieldErrors = formatZodErrors(validation.error);
    const errorLines = Object.entries(fieldErrors)
      .map(([k, msgs]) => `• <code>${escapeHtml(k)}</code>: ${escapeHtml(msgs.join(", "))}`)
      .join("\n");

    await sendTelegramMessage(
      `⚠️ <b>Query parameter tidak valid:</b>\n${errorLines}`,
      { chatId: chatIdStr }
    );
    return;
  }

  const query = {
    ...validation.data,
    limit: Math.min(validation.data.limit, 20),
  };

  try {
    const result = await listActivityLogs(query);
    const reply = formatActivityLogsBotReply({
      title: command === "/errors" ? "Daftar Log Error" : "Riwayat Aktivitas",
      filterSummary: summarizeFilters(query),
      logs: result.items,
      pagination: result.pagination,
    });

    await sendTelegramMessage(reply, { chatId: chatIdStr });
  } catch (error) {
    const msg =
      error instanceof Error ? error.message : "Gagal mengambil data log";
    await sendTelegramMessage(
      `🚨 <b>Gagal membaca database log:</b> ${escapeHtml(msg)}`,
      { chatId: chatIdStr }
    );
  }
}
