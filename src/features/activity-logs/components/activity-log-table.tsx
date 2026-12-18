"use client";

import { useId } from "react";
import { Activity, Eye, Send, AlertCircle } from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ActivityLog } from "@/features/activity-logs/types/activity-log.types";
import type { ActivityAction } from "@/lib/supabase/database.types";
import { formatDateTimeWib } from "@/utils/format-date";

interface ActivityLogTableProps {
  logs: ActivityLog[];
  loading: boolean;
  onInspect: (log: ActivityLog) => void;
}

const ACTION_BADGE_VARIANTS: Record<ActivityAction, BadgeVariant> = {
  CREATE: "info",
  UPDATE: "warning",
  DELETE: "danger",
};

export function ActivityLogTable({
  logs,
  loading,
  onInspect,
}: ActivityLogTableProps) {
  const captionId = useId();

  if (loading) {
    return (
      <div className="space-y-3 p-6" aria-busy="true" aria-label="Memuat riwayat aktivitas">
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className="h-12 w-full animate-pulse rounded-lg bg-slate-100"
          />
        ))}
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <Activity className="h-6 w-6" aria-hidden="true" />
        </span>
        <h3 className="mt-3 text-base font-semibold text-slate-900">
          Belum ada riwayat aktivitas
        </h3>
        <p className="mt-1 max-w-sm text-sm text-slate-500">
          Lakukan operasi tambah, ubah, atau hapus pada halaman Data Siswa untuk melihat rekaman log di sini.
        </p>
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={captionId}
      className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-indigo-600"
    >
      <table className="min-w-full border-collapse text-left text-sm">
        <caption id={captionId} className="sr-only">
          Riwayat aktivitas sistem dan status notifikasi Telegram
        </caption>

        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
          <tr>
            <th scope="col" className="px-4 py-3">
              Waktu (WIB)
            </th>
            <th scope="col" className="px-4 py-3">
              Aksi
            </th>
            <th scope="col" className="px-4 py-3">
              Status
            </th>
            <th scope="col" className="px-4 py-3">
              Siswa / Target
            </th>
            <th scope="col" className="px-4 py-3">
              Notif Telegram
            </th>
            <th scope="col" className="px-4 py-3">
              Ringkasan
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Detail
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-200 bg-white">
          {logs.map((log) => (
            <tr key={log.id} className="transition-colors hover:bg-slate-50/80">
              <th
                scope="row"
                className="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-600"
              >
                {formatDateTimeWib(log.created_at)}
              </th>
              <td className="whitespace-nowrap px-4 py-3">
                <Badge variant={ACTION_BADGE_VARIANTS[log.action]}>
                  {log.action}
                </Badge>
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <Badge
                  variant={log.status === "SUCCESS" ? "success" : "danger"}
                >
                  {log.status}
                </Badge>
              </td>
              <td className="px-4 py-3 text-slate-800">
                <span className="font-medium">
                  {log.student_name ?? "—"}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                {log.telegram_sent ? (
                  <Badge variant="success">
                    <Send className="h-3 w-3" aria-hidden="true" />
                    Terkirim
                  </Badge>
                ) : log.status === "SUCCESS" && !log.telegram_error ? (
                  <Badge variant="neutral">Hanya Error</Badge>
                ) : (
                  <Badge variant="danger">
                    <AlertCircle className="h-3 w-3" aria-hidden="true" />
                    Gagal
                  </Badge>
                )}
              </td>
              <td className="max-w-xs truncate px-4 py-3 text-xs text-slate-600">
                {log.error_message ? (
                  <span className="text-rose-700">{log.error_message}</span>
                ) : (
                  <span className="text-slate-500">Operasi berhasil</span>
                )}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onInspect(log)}
                  aria-label={`Lihat detail log ${log.action} pada ${formatDateTimeWib(log.created_at)}`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Detail
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
