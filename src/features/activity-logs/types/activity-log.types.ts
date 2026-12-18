import type {
  ActivityAction,
  ActivityStatus,
  Database,
  Json,
} from "@/lib/supabase/database.types";
import type { PaginationMeta } from "@/lib/api-response";

export type ActivityLog = Database["public"]["Tables"]["activity_logs"]["Row"];

export interface RecordActivityLogInput {
  action: ActivityAction;
  status: ActivityStatus;
  studentId?: string | null;
  studentName?: string | null;
  payload?: Json | null;
  errorMessage?: string | null;
  telegramSent?: boolean;
  telegramError?: string | null;
}

export interface ListActivityLogsParams {
  page: number;
  limit: number;
  action?: ActivityAction;
  status?: ActivityStatus;
  date?: string;
  start_date?: string;
  end_date?: string;
}

export interface ListActivityLogsResult {
  items: ActivityLog[];
  pagination: PaginationMeta;
}
