import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import { sendTelegramMessage } from "@/lib/telegram/client";
import { formatApiErrorNotification } from "@/lib/telegram/formatter";
import { ERROR_ALERT_KEYBOARD } from "@/lib/telegram/keyboard";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiErrorPayload {
  code: string;
  details: Record<string, string[]> | string | null;
}

export interface ApiResponse<T> {
  status: number;
  message: string;
  data: T | null;
  error: ApiErrorPayload | null;
  pagination: PaginationMeta | null;
}

export class AppError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: Record<string, string[]> | string | null;

  constructor(options: {
    status: number;
    code: string;
    message: string;
    details?: Record<string, string[]> | string | null;
  }) {
    super(options.message);
    this.name = "AppError";
    this.status = options.status;
    this.code = options.code;
    this.details = options.details ?? null;
  }
}

export function apiSuccess<T>(options: {
  status?: number;
  message: string;
  data: T;
  pagination?: PaginationMeta | null;
}): NextResponse<ApiResponse<T>> {
  const status = options.status ?? 200;

  return NextResponse.json(
    {
      status,
      message: options.message,
      data: options.data,
      error: null,
      pagination: options.pagination ?? null,
    },
    { status }
  );
}

export function apiError(options: {
  status: number;
  message: string;
  code: string;
  details?: Record<string, string[]> | string | null;
}): NextResponse<ApiResponse<null>> {
  return NextResponse.json(
    {
      status: options.status,
      message: options.message,
      data: null,
      error: {
        code: options.code,
        details: options.details ?? null,
      },
      pagination: null,
    },
    { status: options.status }
  );
}

/**
 * Mengonversi ZodError menjadi map field -> daftar pesan error.
 */
export function formatZodErrors(error: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    if (!fieldErrors[key]) {
      fieldErrors[key] = [];
    }
    fieldErrors[key].push(issue.message);
  }

  return fieldErrors;
}

/**
 * Parsing body JSON secara aman agar JSON yang rusak mengembalikan 400 Bad Request.
 */
export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new AppError({
      status: 400,
      code: "INVALID_JSON",
      message: "Format body JSON tidak valid",
    });
  }
}

const notifiedErrors = new WeakSet<object>();

/**
 * Menandai error yang sudah dicatat dan dikirim notifikasinya agar tidak dikirim ganda.
 */
export function markErrorNotified(error: unknown): void {
  if (typeof error === "object" && error !== null) {
    notifiedErrors.add(error);
  }
}

export function wasErrorNotified(error: unknown): boolean {
  return typeof error === "object" && error !== null && notifiedErrors.has(error);
}

function serializeDetailsForNotification(
  details: Record<string, string[]> | string | null | undefined
): string | null {
  if (!details) return null;
  if (typeof details === "string") return details;

  return Object.entries(details)
    .map(([field, messages]) => `${field}: ${messages.join(", ")}`)
    .join(" | ");
}

/**
 * Handler error terpusat untuk Route Handlers agar format response selalu seragam
 * dan setiap error (validasi maupun server 500) yang belum dinotifikasi tetap terkirim ke Telegram.
 */
export async function handleRouteError(
  error: unknown,
  context?: { method?: string; path?: string }
): Promise<NextResponse<ApiResponse<null>>> {
  const alreadyNotified = wasErrorNotified(error);

  if (error instanceof AppError) {
    if (!alreadyNotified) {
      await sendTelegramMessage(
        formatApiErrorNotification({
          method: context?.method,
          path: context?.path,
          status: error.status,
          code: error.code,
          message: error.message,
          details: serializeDetailsForNotification(error.details),
        }),
        { replyMarkup: ERROR_ALERT_KEYBOARD }
      );
    }

    return apiError({
      status: error.status,
      code: error.code,
      message: error.message,
      details: error.details,
    });
  }

  if (isZodError(error)) {
    const fieldErrors = formatZodErrors(error);

    if (!alreadyNotified) {
      await sendTelegramMessage(
        formatApiErrorNotification({
          method: context?.method,
          path: context?.path,
          status: 400,
          code: "VALIDATION_ERROR",
          message: "Validasi input gagal",
          details: serializeDetailsForNotification(fieldErrors),
        }),
        { replyMarkup: ERROR_ALERT_KEYBOARD }
      );
    }

    return apiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Validasi input gagal",
      details: fieldErrors,
    });
  }

  const message =
    error instanceof Error ? error.message : "Terjadi kesalahan pada server";

  if (!alreadyNotified) {
    await sendTelegramMessage(
      formatApiErrorNotification({
        method: context?.method,
        path: context?.path,
        status: 500,
        code: "INTERNAL_SERVER_ERROR",
        message: "Terjadi kesalahan internal pada server",
        details: message,
      }),
      { replyMarkup: ERROR_ALERT_KEYBOARD }
    );
  }

  return apiError({
    status: 500,
    code: "INTERNAL_SERVER_ERROR",
    message: "Terjadi kesalahan internal pada server",
    details: process.env.NODE_ENV === "development" ? message : null,
  });
}

function isZodError(error: unknown): error is ZodError {
  return (
    typeof error === "object" &&
    error !== null &&
    "issues" in error &&
    Array.isArray((error as { issues?: unknown }).issues)
  );
}
