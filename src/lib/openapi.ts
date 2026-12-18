import { z } from "zod";
import { activityLogQuerySchema } from "@/features/activity-logs/schemas/activity-log.schema";
import {
  createStudentSchema,
  studentIdSchema,
  studentQuerySchema,
  updateStudentSchema,
} from "@/features/students/schemas/student.schema";

type JsonSchemaObject = Record<string, unknown>;

function toOpenApiSchema(
  schema: z.ZodType,
  io: "input" | "output" = "input"
): JsonSchemaObject {
  const jsonSchema = z.toJSONSchema(schema, {
    target: "openapi-3.0",
    unrepresentable: "any",
    io,
  }) as JsonSchemaObject;

  delete jsonSchema.$schema;
  return jsonSchema;
}

function queryParametersFromZod(
  schema: z.ZodType,
  descriptions: Record<string, string>
) {
  const jsonSchema = toOpenApiSchema(schema, "output");
  const properties = (jsonSchema.properties ?? {}) as Record<
    string,
    JsonSchemaObject
  >;

  return Object.entries(properties).map(([name, propSchema]) => ({
    name,
    in: "query",
    required: false,
    description: descriptions[name] ?? "",
    schema: propSchema,
  }));
}

function uniformResponse(options: {
  status: number;
  description: string;
  messageExample: string;
  dataSchema: JsonSchemaObject | null;
  withPagination?: boolean;
  errorCodeExample?: string;
}) {
  const isError = options.status >= 400;

  return {
    description: options.description,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["status", "message", "data", "error", "pagination"],
          properties: {
            status: { type: "integer", example: options.status },
            message: { type: "string", example: options.messageExample },
            data: options.dataSchema
              ? { nullable: true, ...options.dataSchema }
              : { type: "object", nullable: true, example: null },
            error: isError
              ? {
                  $ref: "#/components/schemas/ApiErrorPayload",
                  example: {
                    code: options.errorCodeExample ?? "ERROR",
                    details: null,
                  },
                }
              : { type: "object", nullable: true, example: null },
            pagination: options.withPagination
              ? { $ref: "#/components/schemas/PaginationMeta" }
              : { type: "object", nullable: true, example: null },
          },
        },
      },
    },
  };
}

const studentIdPathParam = {
  name: "id",
  in: "path",
  required: true,
  description: "UUID siswa",
  schema: toOpenApiSchema(studentIdSchema),
};

export function getOpenApiDocument() {
  return {
    openapi: "3.0.3",
    info: {
      title: "Next CRUD Siswa API",
      version: "1.0.0",
      description:
        "Dokumentasi REST API CRUD Data Siswa dan Activity Logs (Next.js + TypeScript + Zod + Supabase PostgreSQL).",
    },
    servers: [
      {
        url: "/",
        description: "Current Origin",
      },
    ],
    tags: [
      { name: "Students", description: "Manajemen data master siswa" },
      {
        name: "Activity Logs",
        description: "Riwayat aktivitas mutasi (SUCCESS & FAILED)",
      },
    ],
    paths: {
      "/api/students": {
        get: {
          tags: ["Students"],
          summary: "Ambil daftar siswa",
          description:
            "Mengambil daftar siswa dengan pagination, pencarian nama/NIS, serta filter kelas dan jenis kelamin.",
          parameters: queryParametersFromZod(studentQuerySchema, {
            page: "Nomor halaman (mulai dari 1)",
            limit: "Jumlah data per halaman (maksimal 100)",
            search: "Cari berdasarkan nama atau NIS siswa",
            class_name: "Filter berdasarkan kelas persis (misal: XII IPA 1)",
            gender: "Filter berdasarkan jenis kelamin (L atau P)",
          }),
          responses: {
            "200": uniformResponse({
              status: 200,
              description: "Berhasil mengambil data siswa",
              messageExample: "Berhasil mengambil data siswa",
              dataSchema: {
                type: "array",
                items: { $ref: "#/components/schemas/Student" },
              },
              withPagination: true,
            }),
            "400": uniformResponse({
              status: 400,
              description: "Parameter query tidak valid",
              messageExample: "Validasi input gagal",
              dataSchema: null,
              errorCodeExample: "VALIDATION_ERROR",
            }),
          },
        },
        post: {
          tags: ["Students"],
          summary: "Tambah siswa baru",
          description:
            "Menambahkan siswa baru dan otomatis mencatat hasil (SUCCESS maupun FAILED) ke tabel activity_logs.",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CreateStudentInput" },
              },
            },
          },
          responses: {
            "201": uniformResponse({
              status: 201,
              description: "Siswa berhasil ditambahkan",
              messageExample: "Siswa berhasil ditambahkan",
              dataSchema: { $ref: "#/components/schemas/Student" },
            }),
            "400": uniformResponse({
              status: 400,
              description: "Validasi Zod gagal atau JSON tidak valid",
              messageExample: "Validasi input gagal",
              dataSchema: null,
              errorCodeExample: "VALIDATION_ERROR",
            }),
            "409": uniformResponse({
              status: 409,
              description: "NIS sudah terdaftar",
              messageExample: "NIS sudah terdaftar, gunakan NIS lain",
              dataSchema: null,
              errorCodeExample: "DUPLICATE_NIS",
            }),
          },
        },
      },
      "/api/students/{id}": {
        get: {
          tags: ["Students"],
          summary: "Ambil detail siswa",
          parameters: [studentIdPathParam],
          responses: {
            "200": uniformResponse({
              status: 200,
              description: "Berhasil mengambil detail siswa",
              messageExample: "Berhasil mengambil detail siswa",
              dataSchema: { $ref: "#/components/schemas/Student" },
            }),
            "400": uniformResponse({
              status: 400,
              description: "Format UUID tidak valid",
              messageExample: "Validasi input gagal",
              dataSchema: null,
              errorCodeExample: "VALIDATION_ERROR",
            }),
            "404": uniformResponse({
              status: 404,
              description: "Siswa tidak ditemukan",
              messageExample: "Siswa tidak ditemukan",
              dataSchema: null,
              errorCodeExample: "STUDENT_NOT_FOUND",
            }),
          },
        },
        patch: {
          tags: ["Students"],
          summary: "Perbarui data siswa",
          description:
            "Memperbarui sebagian atau seluruh data siswa dan mencatat snapshot before/after (atau gagal) ke activity_logs.",
          parameters: [studentIdPathParam],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/UpdateStudentInput" },
              },
            },
          },
          responses: {
            "200": uniformResponse({
              status: 200,
              description: "Data siswa berhasil diperbarui",
              messageExample: "Data siswa berhasil diperbarui",
              dataSchema: { $ref: "#/components/schemas/Student" },
            }),
            "400": uniformResponse({
              status: 400,
              description: "Validasi UUID atau payload gagal",
              messageExample: "Validasi input gagal",
              dataSchema: null,
              errorCodeExample: "VALIDATION_ERROR",
            }),
            "404": uniformResponse({
              status: 404,
              description: "Siswa tidak ditemukan",
              messageExample: "Siswa tidak ditemukan",
              dataSchema: null,
              errorCodeExample: "STUDENT_NOT_FOUND",
            }),
            "409": uniformResponse({
              status: 409,
              description: "NIS bentrok dengan siswa lain",
              messageExample: "NIS sudah terdaftar, gunakan NIS lain",
              dataSchema: null,
              errorCodeExample: "DUPLICATE_NIS",
            }),
          },
        },
        delete: {
          tags: ["Students"],
          summary: "Hapus siswa",
          description:
            "Menghapus data siswa dan mencatat riwayat penghapusan (atau gagal) ke activity_logs.",
          parameters: [studentIdPathParam],
          responses: {
            "200": uniformResponse({
              status: 200,
              description: "Data siswa berhasil dihapus",
              messageExample: "Data siswa berhasil dihapus",
              dataSchema: { $ref: "#/components/schemas/Student" },
            }),
            "400": uniformResponse({
              status: 400,
              description: "Format UUID tidak valid",
              messageExample: "Validasi input gagal",
              dataSchema: null,
              errorCodeExample: "VALIDATION_ERROR",
            }),
            "404": uniformResponse({
              status: 404,
              description: "Siswa tidak ditemukan",
              messageExample: "Siswa tidak ditemukan",
              dataSchema: null,
              errorCodeExample: "STUDENT_NOT_FOUND",
            }),
          },
        },
      },
      "/api/activity-logs": {
        get: {
          tags: ["Activity Logs"],
          summary: "Ambil riwayat aktivitas sistem",
          description:
            "Mengambil daftar log mutasi siswa (CREATE, UPDATE, DELETE) dengan status SUCCESS atau FAILED.",
          parameters: queryParametersFromZod(activityLogQuerySchema, {
            page: "Nomor halaman (mulai dari 1)",
            limit: "Jumlah log per halaman (maksimal 100)",
            action: "Filter berdasarkan aksi (CREATE, UPDATE, DELETE)",
            status: "Filter berdasarkan hasil (SUCCESS atau FAILED)",
            date: "Filter tanggal persis WIB (YYYY-MM-DD, misal: 2026-12-18)",
            start_date: "Filter mulai tanggal WIB (YYYY-MM-DD)",
            end_date: "Filter sampai tanggal WIB (YYYY-MM-DD)",
          }),
          responses: {
            "200": uniformResponse({
              status: 200,
              description: "Berhasil mengambil riwayat aktivitas",
              messageExample: "Berhasil mengambil riwayat aktivitas",
              dataSchema: {
                type: "array",
                items: { $ref: "#/components/schemas/ActivityLog" },
              },
              withPagination: true,
            }),
            "400": uniformResponse({
              status: 400,
              description: "Parameter query tidak valid",
              messageExample: "Validasi input gagal",
              dataSchema: null,
              errorCodeExample: "VALIDATION_ERROR",
            }),
          },
        },
      },
    },
    components: {
      schemas: {
        CreateStudentInput: {
          ...toOpenApiSchema(createStudentSchema),
          example: {
            nis: "2026001",
            name: "Budi Santoso",
            class_name: "XII IPA 1",
            gender: "L",
          },
        },
        UpdateStudentInput: {
          ...toOpenApiSchema(updateStudentSchema),
          example: {
            name: "Budi Santoso Wijaya",
            class_name: "XII IPA 2",
          },
        },
        Student: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            nis: { type: "string", example: "2026001" },
            name: { type: "string", example: "Budi Santoso" },
            class_name: { type: "string", example: "XII IPA 1" },
            gender: { type: "string", enum: ["L", "P"], example: "L" },
            created_at: { type: "string", format: "date-time" },
            updated_at: { type: "string", format: "date-time" },
          },
        },
        ActivityLog: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            action: {
              type: "string",
              enum: ["CREATE", "UPDATE", "DELETE"],
            },
            status: {
              type: "string",
              enum: ["SUCCESS", "FAILED"],
            },
            student_id: { type: "string", format: "uuid", nullable: true },
            student_name: { type: "string", nullable: true },
            payload: { type: "object", nullable: true },
            error_message: { type: "string", nullable: true },
            telegram_sent: { type: "boolean", example: false },
            telegram_error: { type: "string", nullable: true },
            created_at: { type: "string", format: "date-time" },
          },
        },
        PaginationMeta: {
          type: "object",
          nullable: true,
          properties: {
            page: { type: "integer", example: 1 },
            limit: { type: "integer", example: 10 },
            total: { type: "integer", example: 25 },
            totalPages: { type: "integer", example: 3 },
          },
        },
        ApiErrorPayload: {
          type: "object",
          nullable: true,
          properties: {
            code: { type: "string", example: "VALIDATION_ERROR" },
            details: { nullable: true },
          },
        },
      },
    },
  };
}
