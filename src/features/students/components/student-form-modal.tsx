"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ApiClientError } from "@/lib/api-client";
import type { StudentGender } from "@/lib/supabase/database.types";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import type {
  CreateStudentInput,
  Student,
} from "@/features/students/types/student.types";

interface StudentFormModalProps {
  open: boolean;
  editingStudent: Student | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (values: CreateStudentInput) => Promise<void>;
}

export function StudentFormModal({
  open,
  editingStudent,
  submitting,
  onClose,
  onSubmit,
}: StudentFormModalProps) {
  const isEditing = editingStudent !== null;

  const [nis, setNis] = useState("");
  const [name, setName] = useState("");
  const [className, setClassName] = useState("");
  const [gender, setGender] = useState<StudentGender>("L");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    if (editingStudent) {
      setNis(editingStudent.nis);
      setName(editingStudent.name);
      setClassName(editingStudent.class_name);
      setGender(editingStudent.gender);
    } else {
      setNis("");
      setName("");
      setClassName("");
      setGender("L");
    }
    setFieldErrors({});
    setFormError(null);
  }, [open, editingStudent]);

  const clearFieldError = (field: string) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFieldErrors({});
    setFormError(null);

    try {
      await onSubmit({
        nis,
        name,
        class_name: className,
        gender,
      });
      onClose();
    } catch (error) {
      if (error instanceof ApiClientError) {
        const parsedFieldErrors = error.getFieldErrors();
        setFieldErrors(parsedFieldErrors);

        if (error.code === "DUPLICATE_NIS") {
          setFieldErrors((prev) => ({ ...prev, nis: error.message }));
        } else if (Object.keys(parsedFieldErrors).length === 0) {
          setFormError(error.message);
        } else {
          setFormError(
            `${error.message}. Periksa kolom yang ditandai (aktivitas gagal tercatat & dikirim ke Telegram).`
          );
        }
        return;
      }

      setFormError(
        error instanceof Error ? error.message : "Gagal menyimpan data siswa"
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? "Edit Data Siswa" : "Tambah Siswa Baru"}
      description={
        isEditing
          ? "Perubahan akan disimpan ke Supabase dan dicatat di activity logs (notifikasi Telegram dikirim jika gagal)."
          : "Data siswa baru akan disimpan ke Supabase dan dicatat di activity logs (notifikasi Telegram dikirim jika gagal)."
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError ? (
          <Alert alert={{ type: "error", message: formError }} />
        ) : null}

        <Input
          label="NIS (Nomor Induk Siswa)"
          name="nis"
          value={nis}
          onChange={(e) => {
            setNis(e.target.value);
            clearFieldError("nis");
          }}
          placeholder="Contoh: 2026001"
          hint="3–20 karakter dan harus unik."
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus={open}
          required
          error={fieldErrors.nis}
        />

        <Input
          label="Nama Lengkap"
          name="name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            clearFieldError("name");
          }}
          placeholder="Contoh: Budi Santoso"
          required
          error={fieldErrors.name}
        />

        <Input
          label="Kelas"
          name="class_name"
          value={className}
          onChange={(e) => {
            setClassName(e.target.value);
            clearFieldError("class_name");
          }}
          placeholder="Contoh: XII IPA 1"
          required
          error={fieldErrors.class_name}
        />

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium text-slate-700">
            Jenis Kelamin{" "}
            <span className="text-rose-600" aria-hidden="true">
              *
            </span>
          </legend>

          <div className="grid grid-cols-2 gap-3">
            {(
              [
                { value: "L", label: "Laki-laki (L)" },
                { value: "P", label: "Perempuan (P)" },
              ] as const
            ).map((option) => (
              <label
                key={option.value}
                className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 transition-colors has-[:checked]:border-indigo-600 has-[:checked]:bg-indigo-50 has-[:checked]:font-medium has-[:checked]:text-indigo-900"
              >
                <input
                  type="radio"
                  name="gender"
                  value={option.value}
                  checked={gender === option.value}
                  onChange={() => {
                    setGender(option.value);
                    clearFieldError("gender");
                  }}
                  className="h-4 w-4 accent-indigo-600"
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>

          {fieldErrors.gender ? (
            <p role="alert" className="text-xs font-medium text-rose-600">
              {fieldErrors.gender}
            </p>
          ) : null}
        </fieldset>

        <div className="mt-2 flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Batal
          </Button>
          <Button type="submit" loading={submitting}>
            {isEditing ? "Simpan Perubahan" : "Simpan Siswa"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
