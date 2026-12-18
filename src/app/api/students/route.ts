import type { NextRequest } from "next/server";
import {
  apiSuccess,
  handleRouteError,
  parseJsonBody,
} from "@/lib/api-response";
import { studentQuerySchema } from "@/features/students/schemas/student.schema";
import {
  createStudent,
  listStudents,
} from "@/features/students/services/student.service";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const query = studentQuerySchema.parse({
      page: searchParams.get("page"),
      limit: searchParams.get("limit"),
      search: searchParams.get("search"),
      class_name: searchParams.get("class_name"),
      gender: searchParams.get("gender"),
    });

    const result = await listStudents(query);

    return apiSuccess({
      status: 200,
      message: "Berhasil mengambil data siswa",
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

export async function POST(request: NextRequest) {
  try {
    const body = await parseJsonBody(request);
    const created = await createStudent(body);

    return apiSuccess({
      status: 201,
      message: "Siswa berhasil ditambahkan",
      data: created,
    });
  } catch (error) {
    return handleRouteError(error, {
      method: request.method,
      path: request.nextUrl.pathname,
    });
  }
}
