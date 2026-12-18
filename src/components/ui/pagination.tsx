"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationMeta } from "@/lib/api-response";
import { Button } from "@/components/ui/button";

interface PaginationProps {
  pagination: PaginationMeta | null;
  onPageChange: (nextPage: number) => void;
  disabled?: boolean;
}

export function Pagination({
  pagination,
  onPageChange,
  disabled = false,
}: PaginationProps) {
  if (!pagination || pagination.total === 0) {
    return null;
  }

  const { page, totalPages, total } = pagination;
  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  return (
    <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-slate-600">
        Halaman <span className="font-medium text-slate-900">{page}</span> dari{" "}
        <span className="font-medium text-slate-900">{totalPages}</span>{" "}
        <span className="text-slate-400">•</span>{" "}
        <span className="font-medium text-slate-900">{total}</span> total data
      </p>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={disabled || !hasPrev}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Sebelumnya
        </Button>

        <Button
          variant="secondary"
          size="sm"
          disabled={disabled || !hasNext}
          onClick={() => onPageChange(page + 1)}
        >
          Berikutnya
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
