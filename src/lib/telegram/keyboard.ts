import type { PaginationMeta } from "@/lib/api-response";
import type {
  ActivityAction,
  ActivityStatus,
} from "@/lib/supabase/database.types";
import type {
  TelegramInlineKeyboardButton,
  TelegramInlineKeyboardMarkup,
} from "@/lib/telegram/client";
import type { ListActivityLogsParams } from "@/features/activity-logs/types/activity-log.types";

const STATUS_TO_CODE: Record<ActivityStatus, string> = {
  SUCCESS: "S",
  FAILED: "F",
};

const CODE_TO_STATUS: Record<string, ActivityStatus> = {
  S: "SUCCESS",
  F: "FAILED",
};

const ACTION_TO_CODE: Record<ActivityAction, string> = {
  CREATE: "C",
  UPDATE: "U",
  DELETE: "D",
};

const CODE_TO_ACTION: Record<string, ActivityAction> = {
  C: "CREATE",
  U: "UPDATE",
  D: "DELETE",
};

export function getWibDateString(offsetDays = 0): string {
  const target = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(target);
}

function encodeDateToken(query: Partial<ListActivityLogsParams>): string {
  if (query.date) {
    if (query.date === getWibDateString(0)) return "T";
    if (query.date === getWibDateString(-1)) return "Y";
    return query.date;
  }

  if (query.start_date || query.end_date) {
    return `${query.start_date ?? ""}..${query.end_date ?? ""}`;
  }

  return "";
}

function decodeDateToken(token: string): {
  date?: string;
  start_date?: string;
  end_date?: string;
} {
  if (!token) return {};
  if (token === "T") return { date: getWibDateString(0) };
  if (token === "Y") return { date: getWibDateString(-1) };

  if (token.includes("..")) {
    const [start, end] = token.split("..");
    return {
      start_date: start || undefined,
      end_date: end || undefined,
    };
  }

  return { date: token };
}

export function encodeLogsCallbackData(
  query: Partial<ListActivityLogsParams>
): string {
  const dateToken = encodeDateToken(query);
  const statusCode = query.status ? STATUS_TO_CODE[query.status] : "";
  const actionCode = query.action ? ACTION_TO_CODE[query.action] : "";
  const page = query.page ?? 1;

  return `L|${dateToken}|${statusCode}|${actionCode}|${page}`;
}

export function decodeLogsCallbackData(
  rawData: string
): Partial<ListActivityLogsParams> | null {
  const parts = rawData.split("|");
  if (parts[0] !== "L" || parts.length !== 5) {
    return null;
  }

  const [, dateToken, statusCode, actionCode, pageRaw] = parts;
  const page = Number(pageRaw);

  return {
    ...decodeDateToken(dateToken),
    status: CODE_TO_STATUS[statusCode],
    action: CODE_TO_ACTION[actionCode],
    page: Number.isInteger(page) && page >= 1 ? page : 1,
    limit: 8,
  };
}

/**
 * Keyboard cepat yang dilampirkan pada notifikasi error otomatis.
 */
export const ERROR_ALERT_KEYBOARD: TelegramInlineKeyboardMarkup = {
  inline_keyboard: [
    [
      {
        text: "📋 Error Hari Ini",
        callback_data: "L|T|F||1",
      },
      {
        text: "🗓️ Semua Aktivitas Hari Ini",
        callback_data: "L|T|||1",
      },
    ],
  ],
};

/**
 * Keyboard awal saat user mengirim /start atau /help.
 */
export const STARTER_MENU_KEYBOARD: TelegramInlineKeyboardMarkup = {
  inline_keyboard: [
    [
      { text: "📅 Log Hari Ini", callback_data: "L|T|||1" },
      { text: "⏪ Kemarin", callback_data: "L|Y|||1" },
    ],
    [
      { text: "❌ Error Hari Ini", callback_data: "L|T|F||1" },
      { text: "📋 Semua Log Terbaru", callback_data: "L||||1" },
    ],
  ],
};

/**
 * Menyusun tombol filter tanggal, status, refresh, dan pagination di bawah hasil /logs.
 */
export function buildLogsKeyboard(
  query: ListActivityLogsParams,
  pagination: PaginationMeta
): TelegramInlineKeyboardMarkup {
  const today = getWibDateString(0);
  const yesterday = getWibDateString(-1);

  const isToday = query.date === today;
  const isYesterday = query.date === yesterday;
  const isAllDates = !query.date && !query.start_date && !query.end_date;

  const currentDateFilter = {
    date: query.date,
    start_date: query.start_date,
    end_date: query.end_date,
  };

  const rowDates: TelegramInlineKeyboardButton[] = [
    {
      text: isToday ? "• 📅 Hari Ini" : "📅 Hari Ini",
      callback_data: encodeLogsCallbackData({
        date: today,
        status: query.status,
        action: query.action,
        page: 1,
      }),
    },
    {
      text: isYesterday ? "• ⏪ Kemarin" : "⏪ Kemarin",
      callback_data: encodeLogsCallbackData({
        date: yesterday,
        status: query.status,
        action: query.action,
        page: 1,
      }),
    },
    {
      text: isAllDates ? "• 🗓️ Semua" : "🗓️ Semua",
      callback_data: encodeLogsCallbackData({
        status: query.status,
        action: query.action,
        page: 1,
      }),
    },
  ];

  const rowStatus: TelegramInlineKeyboardButton[] = [
    {
      text: query.status === "FAILED" ? "• ❌ Error" : "❌ Error",
      callback_data: encodeLogsCallbackData({
        ...currentDateFilter,
        status: query.status === "FAILED" ? undefined : "FAILED",
        action: query.action,
        page: 1,
      }),
    },
    {
      text: query.status === "SUCCESS" ? "• ✅ Sukses" : "✅ Sukses",
      callback_data: encodeLogsCallbackData({
        ...currentDateFilter,
        status: query.status === "SUCCESS" ? undefined : "SUCCESS",
        action: query.action,
        page: 1,
      }),
    },
    {
      text: "🔄 Refresh",
      callback_data: encodeLogsCallbackData(query),
    },
  ];

  const rows: TelegramInlineKeyboardButton[][] = [rowDates, rowStatus];

  if (pagination.totalPages > 1) {
    const rowPagination: TelegramInlineKeyboardButton[] = [];

    if (pagination.page > 1) {
      rowPagination.push({
        text: "⬅️ Sebelumnya",
        callback_data: encodeLogsCallbackData({
          ...query,
          page: pagination.page - 1,
        }),
      });
    }

    if (pagination.page < pagination.totalPages) {
      rowPagination.push({
        text: "Berikutnya ➡️",
        callback_data: encodeLogsCallbackData({
          ...query,
          page: pagination.page + 1,
        }),
      });
    }

    if (rowPagination.length > 0) {
      rows.push(rowPagination);
    }
  }

  return { inline_keyboard: rows };
}
