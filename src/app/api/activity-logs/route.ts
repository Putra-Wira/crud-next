import type { NextRequest } from "next/server";
import { apiSuccess, handleRouteError } from "@/lib/api-response";
import { activityLogQuerySchema } from "@/features/activity-logs/schemas/activity-log.schema";
import { listActivityLogs } from "@/features/activity-logs/services/activity-log.service";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = activityLogQuerySchema.parse({
      page: searchParams.get("page"),
      limit: searchParams.get("limit"),
      action: searchParams.get("action"),
      status: searchParams.get("status"),
      date: searchParams.get("date"),
      start_date: searchParams.get("start_date"),
      end_date: searchParams.get("end_date"),
    });

    const result = await listActivityLogs(query);

    return apiSuccess({
      status: 200,
      message: "Berhasil mengambil riwayat aktivitas",
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    return handleRouteError(error, {
      method: request.method,
      path: request.nextUrl.pathname,
    });
  }
}
