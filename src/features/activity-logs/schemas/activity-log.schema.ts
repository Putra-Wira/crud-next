import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  value === "" || value === null ? undefined : value;

function isValidCalendarDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }

  const [year, month, day] = dateStr.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

const dateField = z
  .string({ error: "Tanggal harus berupa teks" })
  .trim()
  .refine(isValidCalendarDate, {
    message: "Format tanggal harus YYYY-MM-DD yang valid (contoh: 2026-12-18)",
  });

export const activityLogQuerySchema = z
  .object({
    page: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number({ error: "page harus berupa angka" })
        .int("page harus bilangan bulat")
        .min(1, "page minimal 1")
        .default(1)
    ),
    limit: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number({ error: "limit harus berupa angka" })
        .int("limit harus bilangan bulat")
        .min(1, "limit minimal 1")
        .max(100, "limit maksimal 100")
        .default(10)
    ),
    action: z.preprocess(
      emptyToUndefined,
      z
        .enum(["CREATE", "UPDATE", "DELETE"], {
          error: "action harus salah satu dari CREATE, UPDATE, atau DELETE",
        })
        .optional()
    ),
    status: z.preprocess(
      emptyToUndefined,
      z
        .enum(["SUCCESS", "FAILED"], {
          error: "status harus SUCCESS atau FAILED",
        })
        .optional()
    ),
    date: z.preprocess(emptyToUndefined, dateField.optional()),
    start_date: z.preprocess(emptyToUndefined, dateField.optional()),
    end_date: z.preprocess(emptyToUndefined, dateField.optional()),
  })
  .refine(
    (data) => {
      if (data.start_date && data.end_date) {
        return data.start_date <= data.end_date;
      }
      return true;
    },
    {
      path: ["end_date"],
      message: "end_date tidak boleh lebih kecil dari start_date",
    }
  );

export type ActivityLogQueryInput = z.infer<typeof activityLogQuerySchema>;
