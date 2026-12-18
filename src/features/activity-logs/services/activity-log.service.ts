import { AppError } from "@/lib/api-response";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import type {
  ActivityLog,
  ListActivityLogsParams,
  ListActivityLogsResult,
  RecordActivityLogInput,
} from "@/features/activity-logs/types/activity-log.types";

/**
 * Mencatat aktivitas mutasi (SUCCESS atau FAILED) ke tabel activity_logs.
 * Tidak melempar error jika logging gagal agar tidak menutupi response utama.
 */
export async function recordActivityLog(
  input: RecordActivityLogInput
): Promise<ActivityLog | null> {
  try {
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("activity_logs")
      .insert({
        action: input.action,
        status: input.status,
        student_id: input.studentId ?? null,
        student_name: input.studentName ?? null,
        payload: input.payload ?? null,
        error_message: input.errorMessage ?? null,
        telegram_sent: input.telegramSent ?? false,
        telegram_error: input.telegramError ?? null,
      })
      .select()
      .single();

    if (error) {
      console.error("[activity-log] Gagal menyimpan log ke Supabase:", error);
      return null;
    }

    return data;
  } catch (err) {
    console.error("[activity-log] Error tak terduga saat menyimpan log:", err);
    return null;
  }
}

/**
 * Memperbarui status pengiriman notifikasi Telegram pada baris activity_logs tertentu.
 */
export async function updateActivityLogTelegramStatus(
  logId: string,
  result: { telegramSent: boolean; telegramError?: string | null }
): Promise<void> {
  try {
    const supabase = getSupabaseAdmin();

    const { error } = await supabase
      .from("activity_logs")
      .update({
        telegram_sent: result.telegramSent,
        telegram_error: result.telegramError ?? null,
      })
      .eq("id", logId);

    if (error) {
      console.error(
        "[activity-log] Gagal memperbarui status Telegram pada log:",
        error
      );
    }
  } catch (err) {
    console.error(
      "[activity-log] Error tak terduga saat update status Telegram:",
      err
    );
  }
}

function toWibDayStartIso(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00.000+07:00`).toISOString();
}

function toWibDayEndIso(dateStr: string): string {
  return new Date(`${dateStr}T23:59:59.999+07:00`).toISOString();
}

/**
 * Mengambil daftar riwayat aktivitas beserta metadata pagination dan filter tanggal WIB.
 */
export async function listActivityLogs(
  params: ListActivityLogsParams
): Promise<ListActivityLogsResult> {
  const supabase = getSupabaseAdmin();
  const from = (params.page - 1) * params.limit;
  const to = from + params.limit - 1;

  let query = supabase
    .from("activity_logs")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (params.action) {
    query = query.eq("action", params.action);
  }

  if (params.status) {
    query = query.eq("status", params.status);
  }

  const effectiveStart = params.date ?? params.start_date;
  const effectiveEnd = params.date ?? params.end_date;

  if (effectiveStart) {
    query = query.gte("created_at", toWibDayStartIso(effectiveStart));
  }

  if (effectiveEnd) {
    query = query.lte("created_at", toWibDayEndIso(effectiveEnd));
  }

  const { data, error, count } = await query.range(from, to);

  if (error) {
    throw new AppError({
      status: 500,
      code: "DATABASE_ERROR",
      message: "Gagal mengambil riwayat aktivitas",
      details: error.message,
    });
  }

  const total = count ?? 0;

  return {
    items: data ?? [],
    pagination: {
      page: params.page,
      limit: params.limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / params.limit),
    },
  };
}
