"use client";

import { useCallback, useEffect, useState } from "react";
import type { PaginationMeta } from "@/lib/api-response";
import type {
  ActivityAction,
  ActivityStatus,
} from "@/lib/supabase/database.types";
import type { AlertState } from "@/components/ui/alert";
import { fetchActivityLogs } from "@/features/activity-logs/api/log-api";
import type {
  ActivityLog,
  ListActivityLogsParams,
} from "@/features/activity-logs/types/activity-log.types";

const DEFAULT_LIMIT = 10;

export function useActivityLogs() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [filters, setFilters] = useState<ListActivityLogsParams>({
    page: 1,
    limit: DEFAULT_LIMIT,
  });
  const [refreshTick, setRefreshTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<AlertState | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetchActivityLogs(filters)
      .then((result) => {
        if (cancelled) return;
        setLogs(result.data);
        setPagination(result.pagination);
      })
      .catch((error) => {
        if (cancelled) return;
        const message =
          error instanceof Error
            ? error.message
            : "Gagal memuat riwayat aktivitas";
        setAlert({ type: "error", message });
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [filters, refreshTick]);

  const setLogFilters = useCallback(
    (next: {
      action?: ActivityAction;
      status?: ActivityStatus;
      date?: string;
    }) => {
      setLoading(true);
      setFilters((prev) => ({
        ...prev,
        page: 1,
        action: next.action || undefined,
        status: next.status || undefined,
        date: next.date || undefined,
      }));
    },
    []
  );

  const setPage = useCallback((page: number) => {
    setLoading(true);
    setFilters((prev) => ({ ...prev, page }));
  }, []);

  const refresh = useCallback(() => {
    setLoading(true);
    setRefreshTick((prev) => prev + 1);
  }, []);

  return {
    logs,
    pagination,
    filters,
    loading,
    alert,
    setAlert,
    setLogFilters,
    setPage,
    refresh,
  };
}
