"use client";

import { useState, type FormEvent } from "react";
import { RotateCcw } from "lucide-react";
import type {
  ActivityAction,
  ActivityStatus,
} from "@/lib/supabase/database.types";
import { Button } from "@/components/ui/button";

interface ActivityLogFiltersProps {
  onFilterChange: (filters: {
    action?: ActivityAction;
    status?: ActivityStatus;
    date?: string;
  }) => void;
  loading?: boolean;
}

export function ActivityLogFilters({
  onFilterChange,
  loading = false,
}: ActivityLogFiltersProps) {
  const [date, setDate] = useState("");
  const [action, setAction] = useState<"" | ActivityAction>("");
  const [status, setStatus] = useState<"" | ActivityStatus>("");

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onFilterChange({
      date: date || undefined,
      action: action || undefined,
      status: status || undefined,
    });
  };

  const handleReset = () => {
    setDate("");
    setAction("");
    setStatus("");
    onFilterChange({});
  };

  const hasFilters = Boolean(date || action || status);

  return (
    <div className="border-b border-slate-200 p-4">
      <search>
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
        >
          <div className="flex flex-col gap-1 sm:w-44">
            <label
              htmlFor="log-filter-date"
              className="text-xs font-medium text-slate-600"
            >
              Tanggal (WIB)
            </label>
            <input
              id="log-filter-date"
              type="date"
              name="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-base sm:text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-600"
            />
          </div>

          <div className="flex flex-col gap-1 sm:w-44">
            <label
              htmlFor="log-filter-action"
              className="text-xs font-medium text-slate-600"
            >
              Filter Aksi
            </label>
            <select
              id="log-filter-action"
              name="action"
              value={action}
              onChange={(e) => setAction(e.target.value as "" | ActivityAction)}
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-base sm:text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-600"
            >
              <option value="">Semua Aksi</option>
              <option value="CREATE">CREATE</option>
              <option value="UPDATE">UPDATE</option>
              <option value="DELETE">DELETE</option>
            </select>
          </div>

          <div className="flex flex-col gap-1 sm:w-44">
            <label
              htmlFor="log-filter-status"
              className="text-xs font-medium text-slate-600"
            >
              Filter Status
            </label>
            <select
              id="log-filter-status"
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value as "" | ActivityStatus)}
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-base sm:text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-600"
            >
              <option value="">Semua Status</option>
              <option value="SUCCESS">SUCCESS</option>
              <option value="FAILED">FAILED</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Button type="submit" variant="secondary" size="sm" disabled={loading}>
              Terapkan Filter
            </Button>
            {hasFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleReset}
                disabled={loading}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset
              </Button>
            ) : null}
          </div>
        </form>
      </search>
    </div>
  );
}
