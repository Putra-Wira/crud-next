"use client";

import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import type { Student } from "@/features/students/types/student.types";

interface DeleteStudentDialogProps {
  student: Student | null;
  submitting: boolean;
  onClose: () => void;
  onConfirm: (student: Student) => Promise<void>;
}

export function DeleteStudentDialog({
  student,
  submitting,
  onClose,
  onConfirm,
}: DeleteStudentDialogProps) {
  const handleConfirm = async () => {
    if (!student) return;
    await onConfirm(student);
    onClose();
  };

  return (
    <Modal
      open={student !== null}
      onClose={onClose}
      title="Konfirmasi Hapus Siswa"
      maxWidthClass="max-w-md"
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900">
          <AlertTriangle
            className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
            aria-hidden="true"
          />
          <div>
            <p className="font-medium">
              Anda yakin ingin menghapus data siswa{" "}
              <span className="font-bold">{student?.name}</span> (NIS:{" "}
              <span className="font-mono">{student?.nis}</span>)?
            </p>
            <p className="mt-1 text-xs text-rose-700">
              Data siswa akan dihapus permanen, namun riwayat aktivitas tetap tersimpan di log dan notifikasi akan dikirim ke Telegram.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            autoFocus={student !== null}
            onClick={onClose}
            disabled={submitting}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="danger"
            loading={submitting}
            onClick={handleConfirm}
          >
            Ya, Hapus Siswa
          </Button>
        </div>
      </div>
    </Modal>
  );
}
