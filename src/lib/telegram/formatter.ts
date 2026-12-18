import type {
  ActivityAction,
  ActivityStatus,
} from "@/lib/supabase/database.types";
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

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatWibDateTime(dateInput?: Date | string): string {
  const date = dateInput ? new Date(dateInput) : new Date();
  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      dateStyle: "medium",
      timeStyle: "medium",
    }).format(date) + " WIB"
  );
}

function formatUpdateChanges(
  before: Student,
  after: Student
): string[] {
  const fields: Array<{ key: keyof Student; label: string }> = [
    { key: "nis", label: "NIS" },
    { key: "name", label: "Nama" },
    { key: "class_name", label: "Kelas" },
    { key: "gender", label: "Gender" },
  ];

  const changes: string[] = [];
  for (const field of fields) {
    if (before[field.key] !== after[field.key]) {
      changes.push(
        `• ${field.label}: <code>${escapeHtml(String(before[field.key]))}</code> → <code>${escapeHtml(String(after[field.key]))}</code>`
      );
    }
  }

  return changes;
}

/**
 * Menyusun pesan HTML Telegram untuk notifikasi aktivitas CRUD siswa (SUCCESS maupun FAILED).
 */
export function formatStudentNotification(
  params: StudentNotificationParams
): string {
  const isSuccess = params.status === "SUCCESS";
  const badge = isSuccess ? "✅" : "❌";
  const statusLabel = isSuccess ? "BERHASIL" : "GAGAL";
  const actionLabel = ACTION_LABELS[params.action];
  const timestamp = formatWibDateTime(params.occurredAt);

  const lines: string[] = [
    `${badge} <b>[${actionLabel} - ${statusLabel}]</b>`,
    "",
  ];

  if (isSuccess && params.student) {
    lines.push(`<b>Nama:</b> ${escapeHtml(params.student.name)}`);
    lines.push(`<b>NIS:</b> <code>${escapeHtml(params.student.nis)}</code>`);
    lines.push(`<b>Kelas:</b> ${escapeHtml(params.student.class_name)}`);
    lines.push(`<b>Gender:</b> ${escapeHtml(params.student.gender)}`);

    if (params.action === "UPDATE" && params.previousStudent) {
      const changes = formatUpdateChanges(
        params.previousStudent,
        params.student
      );
      if (changes.length > 0) {
        lines.push("");
        lines.push("<b>Perubahan:</b>");
        lines.push(...changes);
      }
    }
  } else {
    if (params.studentName) {
      lines.push(`<b>Nama:</b> ${escapeHtml(params.studentName)}`);
    }
    if (params.studentId) {
      lines.push(`<b>ID Siswa:</b> <code>${escapeHtml(params.studentId)}</code>`);
    }
    if (params.errorMessage) {
      lines.push(`<b>Alasan Gagal:</b> ${escapeHtml(params.errorMessage)}`);
    }
  }

  lines.push("");
  lines.push(`🕒 <i>${escapeHtml(timestamp)}</i>`);

  return lines.join("\n");
}
