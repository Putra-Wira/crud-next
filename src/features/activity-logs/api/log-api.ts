import { apiRequest, type ApiSuccessResult } from "@/lib/api-client";
import type {
  ActivityLog,
  ListActivityLogsParams,
} from "@/features/activity-logs/types/activity-log.types";

export async function fetchActivityLogs(
  params: Partial<ListActivityLogsParams>
): Promise<ApiSuccessResult<ActivityLog[]>> {
  const searchParams = new URLSearchParams();

  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.action) searchParams.set("action", params.action);
  if (params.status) searchParams.set("status", params.status);
  if (params.date) searchParams.set("date", params.date);
  if (params.start_date) searchParams.set("start_date", params.start_date);
  if (params.end_date) searchParams.set("end_date", params.end_date);

  const query = searchParams.toString();
  const url = query ? `/api/activity-logs?${query}` : "/api/activity-logs";

  return apiRequest<ActivityLog[]>(url, { cache: "no-store" });
}
