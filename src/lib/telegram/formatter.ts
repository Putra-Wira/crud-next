import type { PaginationMeta } from "@/lib/api-response";
import type {
  ActivityAction,
  ActivityStatus,
} from "@/lib/supabase/database.types";
import type { ActivityLog } from "@/features/activity-logs/types/activity-log.types";
import type { Student } from "@/features/students/types/student.types";

export interface StudentNotificationParams {
  action: ActivityAction;
  status: ActivityStatus;
  student?: Student | null;
  previousStudent?: Student | null;
  studentId?: string | null;
  studentName?: string | null;
  errorMessage?: string | null;
  occurredAt?: Date | string;
}

const ACTION_LABELS: Record<ActivityAction, string> = {
  CREATE: "TAMBAH SISWA",
  UPDATE: "UBAH DATA SISWA",
  DELETE: "HAPUS SISWA",
};

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function formatWibDateTime(dateInput?: Date | string): string {
  const date = dateInput ? new Date(dateInput) : new Date();
  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      dateStyle: "medium",
      timeStyle: "medium",
    }).format(date) + " WIB"
  );
}

/**
 * Menyusun pesan HTML Telegram untuk notifikasi error aktivitas CRUD siswa.
 */
export function formatStudentNotification(
  params: StudentNotificationParams
): string {
  const actionLabel = ACTION_LABELS[params.action];
  const timestamp = formatWibDateTime(params.occurredAt);

  const lines: string[] = [
    `❌ <b>[ERROR ${actionLabel}]</b>`,
    "",
  ];

  if (params.studentName) {
    lines.push(`<b>Nama:</b> ${escapeHtml(params.studentName)}`);
  }
  if (params.studentId) {
    lines.push(`<b>ID Siswa:</b> <code>${escapeHtml(params.studentId)}</code>`);
  }
  if (params.errorMessage) {
    lines.push(`<b>Alasan Gagal:</b> ${escapeHtml(params.errorMessage)}`);
  }

  lines.push("");
  lines.push(`🕒 <i>${escapeHtml(timestamp)}</i>`);

  return lines.join("\n");
}

/**
 * Menyusun pesan HTML Telegram untuk error API global (validasi query/JSON maupun server 500).
 */
export function formatApiErrorNotification(options: {
  method?: string;
  path?: string;
  status: number;
  code: string;
  message: string;
  details?: string | null;
  occurredAt?: Date | string;
}): string {
  const isServerError = options.status >= 500;
  const badge = isServerError ? "🚨" : "⚠️";
  const label = isServerError ? "SERVER ERROR (500)" : `API ERROR (${options.status})`;
  const routeInfo =
    options.method && options.path
      ? `${options.method} ${options.path}`
      : options.path ?? "API Route";

  const lines: string[] = [
    `${badge} <b>[${label}]</b>`,
    "",
    `<b>Endpoint:</b> <code>${escapeHtml(routeInfo)}</code>`,
    `<b>Kode:</b> <code>${escapeHtml(options.code)}</code>`,
    `<b>Pesan:</b> ${escapeHtml(options.message)}`,
  ];

  if (options.details) {
    lines.push(`<b>Detail:</b> <code>${escapeHtml(options.details)}</code>`);
  }

  lines.push("");
  lines.push(`🕒 <i>${escapeHtml(formatWibDateTime(options.occurredAt))}</i>`);

  return lines.join("\n");
}

/**
 * Menyusun balasan daftar activity logs yang rapi untuk perintah bot Telegram (/logs, /errors).
 */
export function formatActivityLogsBotReply(options: {
  title: string;
  filterSummary: string;
  logs: ActivityLog[];
  pagination: PaginationMeta;
}): string {
  const { title, filterSummary, logs, pagination } = options;

  const lines: string[] = [
    `📋 <b>${escapeHtml(title)}</b>`,
    `<i>Filter: ${escapeHtml(filterSummary)}</i>`,
    "",
  ];

  if (logs.length === 0) {
    lines.push("Tidak ada aktivitas yang cocok dengan filter tersebut.");
    return lines.join("\n");
  }

  for (const [index, log] of logs.entries()) {
    const num = (pagination.page - 1) * pagination.limit + index + 1;
    const icon = log.status === "SUCCESS" ? "✅" : "❌";
    const target = log.student_name
      ? escapeHtml(log.student_name)
      : log.student_id
        ? `<code>${escapeHtml(log.student_id.slice(0, 8))}</code>`
        : "—";

    lines.push(
      `${num}. ${icon} <b>${log.action}</b> • ${target}`
    );
    lines.push(`   🕒 ${escapeHtml(formatWibDateTime(log.created_at))}`);

    if (log.status === "FAILED" && log.error_message) {
      const shortError =
        log.error_message.length > 140
          ? `${log.error_message.slice(0, 140)}...`
          : log.error_message;
      lines.push(`   ⚠️ ${escapeHtml(shortError)}`);
    }
  }

  lines.push("");
  lines.push(
    `Halaman <b>${pagination.page}/${pagination.totalPages}</b> • Total <b>${pagination.total}</b> log`
  );

  if (pagination.page < pagination.totalPages) {
    lines.push(
      `<i>Tip: tambahkan <code>page=${pagination.page + 1}</code> untuk halaman berikutnya.</i>`
    );
  }

  return lines.join("\n");
}
