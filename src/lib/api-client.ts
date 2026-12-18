import type { ApiResponse, PaginationMeta } from "@/lib/api-response";

export class ApiClientError extends Error {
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
    this.name = "ApiClientError";
    this.status = options.status;
    this.code = options.code;
    this.details = options.details ?? null;
  }

  getFieldErrors(): Record<string, string> {
    if (!this.details || typeof this.details === "string") {
      return {};
    }

    const mapped: Record<string, string> = {};
    for (const [field, messages] of Object.entries(this.details)) {
      if (Array.isArray(messages) && messages.length > 0) {
        mapped[field] = messages[0];
      }
    }
    return mapped;
  }
}

export interface ApiSuccessResult<T> {
  status: number;
  message: string;
  data: T;
  pagination: PaginationMeta | null;
}

/**
 * Wrapper fetch client-side untuk seluruh endpoint REST API berformat 5-key seragam.
 */
export async function apiRequest<T>(
  url: string,
  init?: RequestInit
): Promise<ApiSuccessResult<T>> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body !== undefined
        ? { "Content-Type": "application/json" }
        : {}),
      ...init?.headers,
    },
  });

  const json = (await response.json().catch(() => null)) as ApiResponse<T> | null;

  if (!json) {
    throw new ApiClientError({
      status: response.status,
      code: "INVALID_RESPONSE",
      message: "Server mengembalikan respons yang tidak valid",
    });
  }

  if (!response.ok || json.error !== null || json.data === null) {
    throw new ApiClientError({
      status: json.status ?? response.status,
      code: json.error?.code ?? "REQUEST_FAILED",
      message: json.message || "Permintaan gagal diproses",
      details: json.error?.details ?? null,
    });
  }

  return {
    status: json.status,
    message: json.message,
    data: json.data,
    pagination: json.pagination,
  };
}
