import type { Metadata } from "next";
import { ActivityLogsWorkspace } from "@/features/activity-logs/components/activity-logs-workspace";

export const metadata: Metadata = {
  title: "Riwayat Aktivitas",
  description:
    "Pantau log aktivitas CRUD siswa (SUCCESS & FAILED) serta status pengiriman notifikasi Telegram.",
};

export default function ActivityLogsPage() {
  return <ActivityLogsWorkspace />;
}
