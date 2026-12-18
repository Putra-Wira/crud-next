import {
  AppError,
  formatZodErrors,
  markErrorNotified,
} from "@/lib/api-response";
import type {
  ActivityAction,
  ActivityStatus,
  Json,
} from "@/lib/supabase/database.types";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { sendTelegramMessage } from "@/lib/telegram/client";
import { formatStudentNotification } from "@/lib/telegram/formatter";
import { ERROR_ALERT_KEYBOARD } from "@/lib/telegram/keyboard";
import {
  recordActivityLog,
  updateActivityLogTelegramStatus,
} from "@/features/activity-logs/services/activity-log.service";
import {
  createStudentSchema,
  studentIdSchema,
  updateStudentSchema,
} from "@/features/students/schemas/student.schema";
import type {
  ListStudentsParams,
  ListStudentsResult,
  Student,
} from "@/features/students/types/student.types";
import type { PostgrestError } from "@supabase/supabase-js";
import type { ZodError } from "zod";

function toJsonPayload(value: unknown): Json | null {
  if (value === undefined) {
    return null;
  }

  try {
    return JSON.parse(JSON.stringify(value)) as Json;
  } catch {
    return null;
  }
}

function mapSupabaseError(
  error: PostgrestError,
  fallbackMessage: string
): AppError {
  if (error.code === "23505") {
    return new AppError({
      status: 409,
      code: "DUPLICATE_NIS",
      message: "NIS sudah terdaftar, gunakan NIS lain",
      details: error.message,
    });
  }

  if (error.code === "PGRST116") {
    return new AppError({
      status: 404,
      code: "STUDENT_NOT_FOUND",
      message: "Siswa tidak ditemukan",
    });
  }

  return new AppError({
    status: 500,
    code: "DATABASE_ERROR",
    message: fallbackMessage,
    details: error.message,
  });
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof AppError) {
    return error.message;
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "issues" in error &&
    Array.isArray((error as { issues?: unknown }).issues)
  ) {
    const fieldErrors = formatZodErrors(error as ZodError);
    return Object.entries(fieldErrors)
      .map(([field, messages]) => `${field}: ${messages.join(", ")}`)
      .join(" | ");
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Terjadi kesalahan yang tidak diketahui";
}

function extractStudentNameFromRaw(rawInput: unknown): string | null {
  if (
    typeof rawInput === "object" &&
    rawInput !== null &&
    "name" in rawInput &&
    typeof (rawInput as { name?: unknown }).name === "string"
  ) {
    const trimmed = (rawInput as { name: string }).name.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  return null;
}

/**
 * Mencatat semua aktivitas ke activity_logs, dan mengirim notifikasi Telegram
 * HANYA ketika status FAILED (error validasi, konflik, not found, maupun server error).
 */
async function recordAndNotify(options: {
  action: ActivityAction;
  status: ActivityStatus;
  student?: Student | null;
  previousStudent?: Student | null;
  studentId?: string | null;
  studentName?: string | null;
  payload?: Json | null;
  errorMessage?: string | null;
}): Promise<void> {
  const log = await recordActivityLog({
    action: options.action,
    status: options.status,
    studentId: options.studentId ?? options.student?.id ?? null,
    studentName: options.studentName ?? options.student?.name ?? null,
    payload: options.payload ?? null,
    errorMessage: options.errorMessage ?? null,
  });

  if (options.status !== "FAILED") {
    return;
  }

  const message = formatStudentNotification({
    action: options.action,
    status: options.status,
    student: options.student,
    previousStudent: options.previousStudent,
    studentId: options.studentId ?? options.student?.id ?? null,
    studentName: options.studentName ?? options.student?.name ?? null,
    errorMessage: options.errorMessage,
    occurredAt: log?.created_at,
  });

  const telegramResult = await sendTelegramMessage(message, {
    replyMarkup: ERROR_ALERT_KEYBOARD,
  });

  if (log?.id) {
    await updateActivityLogTelegramStatus(log.id, {
      telegramSent: telegramResult.ok,
      telegramError: telegramResult.ok ? null : telegramResult.error,
    });
  }
}

/**
 * Mengambil daftar siswa dengan pagination, pencarian nama/NIS, dan filter kelas/gender.
 */
export async function listStudents(
  params: ListStudentsParams
): Promise<ListStudentsResult> {
  const supabase = getSupabaseAdmin();
  const from = (params.page - 1) * params.limit;
  const to = from + params.limit - 1;

  let query = supabase
    .from("students")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false });

  if (params.search) {
    const safeSearch = params.search.replace(/[,()%*]/g, "").trim();
    if (safeSearch.length > 0) {
      query = query.or(
        `name.ilike.%${safeSearch}%,nis.ilike.%${safeSearch}%`
      );
    }
  }

  if (params.class_name) {
    query = query.eq("class_name", params.class_name);
  }

  if (params.gender) {
    query = query.eq("gender", params.gender);
  }

  const { data, error, count } = await query.range(from, to);

  if (error) {
    throw mapSupabaseError(error, "Gagal mengambil daftar siswa");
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

async function findStudentOrThrow(
  id: string,
  fetchErrorMessage: string
): Promise<Student> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("students")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error, fetchErrorMessage);
  }

  if (!data) {
    throw new AppError({
      status: 404,
      code: "STUDENT_NOT_FOUND",
      message: "Siswa tidak ditemukan",
    });
  }

  return data;
}

/**
 * Mengambil detail 1 siswa berdasarkan UUID.
 */
export async function getStudentById(rawId: string): Promise<Student> {
  const id = studentIdSchema.parse(rawId);
  return findStudentOrThrow(id, "Gagal mengambil detail siswa");
}

/**
 * Menambahkan siswa baru dan mencatat hasil (SUCCESS / FAILED) ke activity_logs.
 */
export async function createStudent(rawInput: unknown): Promise<Student> {
  try {
    const input = createStudentSchema.parse(rawInput);
    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("students")
      .insert(input)
      .select()
      .single();

    if (error) {
      throw mapSupabaseError(error, "Gagal menambahkan data siswa");
    }

    await recordAndNotify({
      action: "CREATE",
      status: "SUCCESS",
      student: data,
      payload: toJsonPayload(data),
    });

    return data;
  } catch (error) {
    await recordAndNotify({
      action: "CREATE",
      status: "FAILED",
      studentId: null,
      studentName: extractStudentNameFromRaw(rawInput),
      payload: toJsonPayload(rawInput),
      errorMessage: extractErrorMessage(error),
    });
    markErrorNotified(error);

    throw error;
  }
}

/**
 * Memperbarui data siswa dan mencatat before/after (atau kegagalan) ke activity_logs.
 */
export async function updateStudent(
  rawId: string,
  rawInput: unknown
): Promise<Student> {
  let validId: string | null = null;
  let existingStudent: Student | null = null;

  try {
    validId = studentIdSchema.parse(rawId);
    const input = updateStudentSchema.parse(rawInput);
    const current = await findStudentOrThrow(
      validId,
      "Gagal memeriksa data siswa"
    );
    existingStudent = current;

    const supabase = getSupabaseAdmin();
    const { data: updated, error: updateError } = await supabase
      .from("students")
      .update(input)
      .eq("id", validId)
      .select()
      .single();

    if (updateError) {
      throw mapSupabaseError(updateError, "Gagal memperbarui data siswa");
    }

    await recordAndNotify({
      action: "UPDATE",
      status: "SUCCESS",
      student: updated,
      previousStudent: current,
      payload: toJsonPayload({
        before: current,
        after: updated,
      }),
    });

    return updated;
  } catch (error) {
    await recordAndNotify({
      action: "UPDATE",
      status: "FAILED",
      studentId: validId,
      studentName:
        existingStudent?.name ?? extractStudentNameFromRaw(rawInput),
      payload: toJsonPayload({
        id: rawId,
        input: rawInput,
      }),
      errorMessage: extractErrorMessage(error),
    });
    markErrorNotified(error);

    throw error;
  }
}

/**
 * Menghapus siswa berdasarkan UUID dan mencatat hasil (SUCCESS / FAILED) ke activity_logs.
 */
export async function deleteStudent(rawId: string): Promise<Student> {
  let validId: string | null = null;
  let existingStudent: Student | null = null;

  try {
    validId = studentIdSchema.parse(rawId);
    const current = await findStudentOrThrow(
      validId,
      "Gagal memeriksa data siswa"
    );
    existingStudent = current;

    const supabase = getSupabaseAdmin();
    const { error: deleteError } = await supabase
      .from("students")
      .delete()
      .eq("id", validId);

    if (deleteError) {
      throw mapSupabaseError(deleteError, "Gagal menghapus data siswa");
    }

    await recordAndNotify({
      action: "DELETE",
      status: "SUCCESS",
      student: current,
      payload: toJsonPayload(current),
    });

    return current;
  } catch (error) {
    await recordAndNotify({
      action: "DELETE",
      status: "FAILED",
      studentId: validId,
      studentName: existingStudent?.name ?? null,
      payload: toJsonPayload({ id: rawId }),
      errorMessage: extractErrorMessage(error),
    });
    markErrorNotified(error);

    throw error;
  }
}
