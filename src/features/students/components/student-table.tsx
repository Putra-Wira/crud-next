"use client";

import { useId } from "react";
import { Pencil, Trash2, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Student } from "@/features/students/types/student.types";
import { formatDateTimeWib } from "@/utils/format-date";

interface StudentTableProps {
  students: Student[];
  loading: boolean;
  onEdit: (student: Student) => void;
  onDelete: (student: Student) => void;
}

export function StudentTable({
  students,
  loading,
  onEdit,
  onDelete,
}: StudentTableProps) {
  const captionId = useId();

  if (loading) {
    return (
      <div className="space-y-3 p-6" aria-busy="true" aria-label="Memuat data siswa">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-12 w-full animate-pulse rounded-lg bg-slate-100"
          />
        ))}
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
          <Users className="h-6 w-6" aria-hidden="true" />
        </span>
        <h3 className="mt-3 text-base font-semibold text-slate-900">
          Belum ada data siswa
        </h3>
        <p className="mt-1 max-w-sm text-sm text-slate-500">
          Tambahkan siswa baru atau ubah kata kunci pencarian dan filter yang sedang aktif.
        </p>
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby={captionId}
      className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-indigo-600"
    >
      <table className="min-w-full border-collapse text-left text-sm">
        <caption id={captionId} className="sr-only">
          Daftar data siswa terdaftar
        </caption>

        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
          <tr>
            <th scope="col" className="px-4 py-3">
              NIS
            </th>
            <th scope="col" className="px-4 py-3">
              Nama Siswa
            </th>
            <th scope="col" className="px-4 py-3">
              Kelas
            </th>
            <th scope="col" className="px-4 py-3">
              Gender
            </th>
            <th scope="col" className="px-4 py-3">
              Diperbarui
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Aksi
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-200 bg-white">
          {students.map((student) => (
            <tr
              key={student.id}
              className="transition-colors hover:bg-slate-50/80"
            >
              <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-medium text-slate-700">
                {student.nis}
              </td>
              <th
                scope="row"
                className="px-4 py-3 font-semibold text-slate-900"
              >
                {student.name}
              </th>
              <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                {student.class_name}
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <Badge variant={student.gender === "L" ? "info" : "warning"}>
                  {student.gender === "L" ? "Laki-laki (L)" : "Perempuan (P)"}
                </Badge>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">
                {formatDateTimeWib(student.updated_at)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                <div className="inline-flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onEdit(student)}
                    aria-label={`Ubah data ${student.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => onDelete(student)}
                    aria-label={`Hapus data ${student.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Hapus
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
