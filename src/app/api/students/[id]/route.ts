import type { NextRequest } from "next/server";
import {
  apiSuccess,
  handleRouteError,
  parseJsonBody,
} from "@/lib/api-response";
import {
  deleteStudent,
  getStudentById,
  updateStudent,
} from "@/features/students/services/student.service";

interface StudentRouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  context: StudentRouteContext
) {
  try {
    const { id } = await context.params;
    const student = await getStudentById(id);

    return apiSuccess({
      status: 200,
      message: "Berhasil mengambil detail siswa",
      data: student,
    });
  } catch (error) {
    return handleRouteError(error, {
      method: request.method,
      path: request.nextUrl.pathname,
    });
  }
}

export async function PATCH(
  request: NextRequest,
  context: StudentRouteContext
) {
  try {
    const { id } = await context.params;
    const body = await parseJsonBody(request);
    const updated = await updateStudent(id, body);

    return apiSuccess({
      status: 200,
      message: "Data siswa berhasil diperbarui",
      data: updated,
    });
  } catch (error) {
    return handleRouteError(error, {
      method: request.method,
      path: request.nextUrl.pathname,
    });
  }
}

export async function DELETE(
  request: NextRequest,
  context: StudentRouteContext
) {
  try {
    const { id } = await context.params;
    const deleted = await deleteStudent(id);

    return apiSuccess({
      status: 200,
      message: "Data siswa berhasil dihapus",
      data: deleted,
    });
  } catch (error) {
    return handleRouteError(error, {
      method: request.method,
      path: request.nextUrl.pathname,
    });
  }
}
