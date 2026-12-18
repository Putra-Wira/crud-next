"use client";

import { useState } from "react";
import Link from "next/link";
import { RefreshCw, Users } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { ActivityLogFilters } from "@/features/activity-logs/components/activity-log-filters";
import { ActivityLogTable } from "@/features/activity-logs/components/activity-log-table";
import { useActivityLogs } from "@/features/activity-logs/hooks/use-activity-logs";
import type { ActivityLog } from "@/features/activity-logs/types/activity-log.types";
import { formatDateTimeWib } from "@/utils/format-date";

export function ActivityLogsWorkspace() {
  const {
    logs,
    pagination,
    loading,
    alert,
    setAlert,
    setLogFilters,
    setPage,
    refresh,
  } = useActivityLogs();

  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null);

  return (
    <section aria-labelledby="logs-heading" className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1
            id="logs-heading"
            className="text-2xl font-bold tracking-tight text-slate-900"
          >
            Riwayat Aktivitas & Status Telegram
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Audit trail seluruh aktivitas mutasi siswa (SUCCESS & FAILED) beserta status pengirimannya ke Telegram.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={refresh}
            disabled={loading}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </Button>
          <Link
            href="/"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <Users className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            Kembali ke Data Siswa
          </Link>
        </div>
      </div>

      <Alert alert={alert} onDismiss={() => setAlert(null)} />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <ActivityLogFilters onFilterChange={setLogFilters} loading={loading} />

        <ActivityLogTable
          logs={logs}
          loading={loading}
          onInspect={setSelectedLog}
        />

        <Pagination
          pagination={pagination}
          onPageChange={setPage}
          disabled={loading}
        />
      </div>

      <Modal
        open={selectedLog !== null}
        onClose={() => setSelectedLog(null)}
        title="Detail Log Aktivitas"
        maxWidthClass="max-w-2xl"
      >
        {selectedLog ? (
          <div className="flex flex-col gap-4 text-sm">
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Waktu</p>
                <p className="font-medium text-slate-900">
                  {formatDateTimeWib(selectedLog.created_at)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Aksi & Status</p>
                <div className="mt-1 flex items-center gap-2">
                  <Badge variant="info">{selectedLog.action}</Badge>
                  <Badge
                    variant={
                      selectedLog.status === "SUCCESS" ? "success" : "danger"
                    }
                  >
                    {selectedLog.status}
                  </Badge>
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500">Siswa</p>
                <p className="font-medium text-slate-900">
                  {selectedLog.student_name ?? "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Status Telegram</p>
                <p className="font-medium text-slate-900">
                  {selectedLog.telegram_sent
                    ? "Terkirim ke Telegram"
                    : selectedLog.status === "SUCCESS" && !selectedLog.telegram_error
                      ? "Tidak dikirim (notifikasi khusus error)"
                      : `Gagal: ${selectedLog.telegram_error ?? "Tidak diketahui"}`}
                </p>
              </div>
            </div>

            {selectedLog.error_message ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-rose-900">
                <p className="text-xs font-semibold uppercase tracking-wide text-rose-700">
                  Pesan Error
                </p>
                <p className="mt-1 font-medium">{selectedLog.error_message}</p>
              </div>
            ) : null}

            <div>
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Payload / Snapshot Data
              </p>
              <pre className="max-h-72 overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-slate-100">
                {JSON.stringify(selectedLog.payload, null, 2)}
              </pre>
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setSelectedLog(null)}
              >
                Tutup
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
