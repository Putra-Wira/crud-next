"use client";

import { useState } from "react";
import Link from "next/link";
import { Activity, RefreshCw } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { DeleteStudentDialog } from "@/features/students/components/delete-student-dialog";
import { StudentFormModal } from "@/features/students/components/student-form-modal";
import { StudentTable } from "@/features/students/components/student-table";
import { StudentToolbar } from "@/features/students/components/student-toolbar";
import { useStudents } from "@/features/students/hooks/use-students";
import type {
  CreateStudentInput,
  Student,
} from "@/features/students/types/student.types";

export function StudentsWorkspace() {
  const {
    students,
    pagination,
    loading,
    submitting,
    alert,
    setAlert,
    setSearchFilters,
    setPage,
    refresh,
    createStudent,
    updateStudent,
    deleteStudent,
  } = useStudents();

  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);

  const handleOpenCreate = () => {
    setEditingStudent(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (student: Student) => {
    setEditingStudent(student);
    setFormOpen(true);
  };

  const handleFormSubmit = async (values: CreateStudentInput) => {
    if (editingStudent) {
      await updateStudent(editingStudent.id, values);
    } else {
      await createStudent(values);
    }
  };

  const handleDeleteConfirm = async (student: Student) => {
    await deleteStudent(student.id);
  };

  return (
    <section aria-labelledby="students-heading" className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1
            id="students-heading"
            className="text-2xl font-bold tracking-tight text-slate-900"
          >
            Manajemen Data Siswa
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Seluruh aktivitas tambah, ubah, dan hapus tercatat ke database, sedangkan Bot Telegram mengirim alert saat terjadi error & melayani cek log.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={refresh}
            disabled={loading}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Refresh
          </Button>
          <Link
            href="/logs"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <Activity className="h-4 w-4 text-indigo-600" aria-hidden="true" />
            Lihat Log Aktivitas
          </Link>
        </div>
      </div>

      <Alert alert={alert} onDismiss={() => setAlert(null)} />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <StudentToolbar
          onFilterChange={setSearchFilters}
          onAddClick={handleOpenCreate}
          loading={loading}
        />

        <StudentTable
          students={students}
          loading={loading}
          onEdit={handleOpenEdit}
          onDelete={setDeletingStudent}
        />

        <Pagination
          pagination={pagination}
          onPageChange={setPage}
          disabled={loading}
        />
      </div>

      <StudentFormModal
        open={formOpen}
        editingStudent={editingStudent}
        submitting={submitting}
        onClose={() => setFormOpen(false)}
        onSubmit={handleFormSubmit}
      />

      <DeleteStudentDialog
        student={deletingStudent}
        submitting={submitting}
        onClose={() => setDeletingStudent(null)}
        onConfirm={handleDeleteConfirm}
      />
    </section>
  );
}
