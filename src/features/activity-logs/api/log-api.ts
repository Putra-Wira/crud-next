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

  const query = searchParams.toString();
  const url = query ? `/api/activity-logs?${query}` : "/api/activity-logs";

  return apiRequest<ActivityLog[]>(url, { cache: "no-store" });
}
