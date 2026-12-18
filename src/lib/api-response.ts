import { NextResponse } from "next/server";
import type { ZodError } from "zod";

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

/**
 * Handler error terpusat untuk Route Handlers agar format response selalu seragam.
 */
export function handleRouteError(error: unknown): NextResponse<ApiResponse<null>> {
  if (error instanceof AppError) {
    return apiError({
      status: error.status,
      code: error.code,
      message: error.message,
      details: error.details,
    });
  }

  if (isZodError(error)) {
    return apiError({
      status: 400,
      code: "VALIDATION_ERROR",
      message: "Validasi input gagal",
      details: formatZodErrors(error),
    });
  }

  const message =
    error instanceof Error ? error.message : "Terjadi kesalahan pada server";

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
