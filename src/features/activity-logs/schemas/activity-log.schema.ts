import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  value === "" || value === null ? undefined : value;

export const activityLogQuerySchema = z.object({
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
});

export type ActivityLogQueryInput = z.infer<typeof activityLogQuerySchema>;
