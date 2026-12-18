import type { Database, StudentGender } from "@/lib/supabase/database.types";
import type { PaginationMeta } from "@/lib/api-response";

export type Student = Database["public"]["Tables"]["students"]["Row"];

export interface CreateStudentInput {
  nis: string;
  name: string;
  class_name: string;
  gender: StudentGender;
}

export interface UpdateStudentInput {
  nis?: string;
  name?: string;
  class_name?: string;
  gender?: StudentGender;
}

export interface ListStudentsParams {
  page: number;
  limit: number;
  search?: string;
  class_name?: string;
  gender?: StudentGender;
}

export interface ListStudentsResult {
  items: Student[];
  pagination: PaginationMeta;
}
