import { apiRequest, type ApiSuccessResult } from "@/lib/api-client";
import type {
  CreateStudentInput,
  ListStudentsParams,
  Student,
  UpdateStudentInput,
} from "@/features/students/types/student.types";

export async function fetchStudents(
  params: Partial<ListStudentsParams>
): Promise<ApiSuccessResult<Student[]>> {
  const searchParams = new URLSearchParams();

  if (params.page) searchParams.set("page", String(params.page));
  if (params.limit) searchParams.set("limit", String(params.limit));
  if (params.search) searchParams.set("search", params.search);
  if (params.class_name) searchParams.set("class_name", params.class_name);
  if (params.gender) searchParams.set("gender", params.gender);

  const query = searchParams.toString();
  const url = query ? `/api/students?${query}` : "/api/students";

  return apiRequest<Student[]>(url, { cache: "no-store" });
}

export async function createStudentApi(
  input: CreateStudentInput
): Promise<ApiSuccessResult<Student>> {
  return apiRequest<Student>("/api/students", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateStudentApi(
  id: string,
  input: UpdateStudentInput
): Promise<ApiSuccessResult<Student>> {
  return apiRequest<Student>(`/api/students/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
}

export async function deleteStudentApi(
  id: string
): Promise<ApiSuccessResult<Student>> {
  return apiRequest<Student>(`/api/students/${id}`, {
    method: "DELETE",
  });
}
