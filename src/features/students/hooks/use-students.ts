"use client";

import { useCallback, useEffect, useState } from "react";
import { ApiClientError } from "@/lib/api-client";
import type { PaginationMeta } from "@/lib/api-response";
import type { AlertState } from "@/components/ui/alert";
import {
  createStudentApi,
  deleteStudentApi,
  fetchStudents,
  updateStudentApi,
} from "@/features/students/api/student-api";
import type {
  CreateStudentInput,
  ListStudentsParams,
  Student,
  UpdateStudentInput,
} from "@/features/students/types/student.types";

const DEFAULT_LIMIT = 8;

export function useStudents() {
  const [students, setStudents] = useState<Student[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [filters, setFilters] = useState<ListStudentsParams>({
    page: 1,
    limit: DEFAULT_LIMIT,
  });
  const [refreshTick, setRefreshTick] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState<AlertState | null>(null);

  useEffect(() => {
    let cancelled = false;

    fetchStudents(filters)
      .then((result) => {
        if (cancelled) return;
        setStudents(result.data);
        setPagination(result.pagination);
      })
      .catch((error) => {
        if (cancelled) return;
        const message =
          error instanceof Error
            ? error.message
            : "Gagal memuat daftar siswa";
        setAlert({ type: "error", message });
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [filters, refreshTick]);

  const setSearchFilters = useCallback(
    (next: Pick<ListStudentsParams, "search" | "class_name" | "gender">) => {
      setLoading(true);
      setFilters((prev) => ({
        ...prev,
        page: 1,
        search: next.search || undefined,
        class_name: next.class_name || undefined,
        gender: next.gender || undefined,
      }));
    },
    []
  );

  const setPage = useCallback((page: number) => {
    setLoading(true);
    setFilters((prev) => ({ ...prev, page }));
  }, []);

  const refresh = useCallback(() => {
    setLoading(true);
    setRefreshTick((prev) => prev + 1);
  }, []);

  const createStudent = useCallback(async (input: CreateStudentInput) => {
    setSubmitting(true);
    try {
      const result = await createStudentApi(input);
      setAlert({
        type: "success",
        message: `${result.message} (aktivitas tercatat & notifikasi Telegram diproses).`,
      });
      setLoading(true);
      setFilters((prev) => ({ ...prev, page: 1 }));
      setRefreshTick((prev) => prev + 1);
      return result.data;
    } finally {
      setSubmitting(false);
    }
  }, []);

  const updateStudent = useCallback(
    async (id: string, input: UpdateStudentInput) => {
      setSubmitting(true);
      try {
        const result = await updateStudentApi(id, input);
        setAlert({
          type: "success",
          message: `${result.message} (aktivitas tercatat & notifikasi Telegram diproses).`,
        });
        setLoading(true);
        setRefreshTick((prev) => prev + 1);
        return result.data;
      } finally {
        setSubmitting(false);
      }
    },
    []
  );

  const deleteStudent = useCallback(
    async (id: string) => {
      setSubmitting(true);
      try {
        const result = await deleteStudentApi(id);
        setAlert({
          type: "success",
          message: `${result.message} (aktivitas tercatat & notifikasi Telegram diproses).`,
        });

        const shouldGoPrevPage =
          students.length <= 1 && filters.page > 1;
        setLoading(true);
        if (shouldGoPrevPage) {
          setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }));
        }
        setRefreshTick((prev) => prev + 1);
        return result.data;
      } catch (error) {
        const message =
          error instanceof ApiClientError || error instanceof Error
            ? error.message
            : "Gagal menghapus data siswa";
        setAlert({ type: "error", message });
        throw error;
      } finally {
        setSubmitting(false);
      }
    },
    [filters.page, students.length]
  );

  return {
    students,
    pagination,
    filters,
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
  };
}
