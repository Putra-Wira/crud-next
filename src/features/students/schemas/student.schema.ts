import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  value === "" || value === null ? undefined : value;

const nisField = z
  .string({ error: "NIS wajib berupa teks" })
  .trim()
  .min(3, "NIS minimal 3 karakter")
  .max(20, "NIS maksimal 20 karakter");

const nameField = z
  .string({ error: "Nama wajib berupa teks" })
  .trim()
  .min(2, "Nama siswa minimal 2 karakter")
  .max(100, "Nama siswa maksimal 100 karakter");

const classNameField = z
  .string({ error: "Kelas wajib berupa teks" })
  .trim()
  .min(1, "Kelas wajib diisi")
  .max(50, "Kelas maksimal 50 karakter");

const genderField = z.enum(["L", "P"], {
  error: "Jenis kelamin harus 'L' atau 'P'",
});

export const createStudentSchema = z.object({
  nis: nisField,
  name: nameField,
  class_name: classNameField,
  gender: genderField,
});

export const updateStudentSchema = z
  .object({
    nis: nisField.optional(),
    name: nameField.optional(),
    class_name: classNameField.optional(),
    gender: genderField.optional(),
  })
  .refine((data) => Object.values(data).some((val) => val !== undefined), {
    message: "Minimal satu field harus diisi untuk diperbarui",
  });

export const studentIdSchema = z
  .string({ error: "ID siswa wajib diisi" })
  .uuid("ID siswa harus berupa UUID yang valid");

export const studentQuerySchema = z.object({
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
  search: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(100, "Kata kunci pencarian maksimal 100 karakter").optional()
  ),
  class_name: z.preprocess(
    emptyToUndefined,
    z.string().trim().max(50, "Filter kelas maksimal 50 karakter").optional()
  ),
  gender: z.preprocess(emptyToUndefined, genderField.optional()),
});
