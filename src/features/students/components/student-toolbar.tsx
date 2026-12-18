"use client";

import { useState, type FormEvent } from "react";
import { Plus, RotateCcw, Search } from "lucide-react";
import type { StudentGender } from "@/lib/supabase/database.types";
import { Button } from "@/components/ui/button";

interface StudentToolbarProps {
  onFilterChange: (filters: {
    search?: string;
    class_name?: string;
    gender?: StudentGender;
  }) => void;
  onAddClick: () => void;
  loading?: boolean;
}

export function StudentToolbar({
  onFilterChange,
  onAddClick,
  loading = false,
}: StudentToolbarProps) {
  const [search, setSearch] = useState("");
  const [className, setClassName] = useState("");
  const [gender, setGender] = useState<"" | StudentGender>("");

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onFilterChange({
      search: search.trim() || undefined,
      class_name: className.trim() || undefined,
      gender: gender || undefined,
    });
  };

  const handleReset = () => {
    setSearch("");
    setClassName("");
    setGender("");
    onFilterChange({});
  };

  const hasActiveFilters = Boolean(search.trim() || className.trim() || gender);

  return (
    <div className="flex flex-col gap-4 border-b border-slate-200 p-4 lg:flex-row lg:items-end lg:justify-between">
      <search className="flex-1">
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end"
        >
          <div className="flex flex-col gap-1 lg:min-w-60 lg:flex-1">
            <label
              htmlFor="student-search"
              className="text-xs font-medium text-slate-600"
            >
              Cari Nama / NIS
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="student-search"
                type="search"
                name="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Contoh: Budi atau 2026001"
                autoCorrect="off"
                spellCheck={false}
                className="min-h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-indigo-600"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1 lg:w-44">
            <label
              htmlFor="student-filter-class"
              className="text-xs font-medium text-slate-600"
            >
              Filter Kelas
            </label>
            <input
              id="student-filter-class"
              type="text"
              name="class_name"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              placeholder="Misal: XII IPA 1"
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-base sm:text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-indigo-600"
            />
          </div>

          <div className="flex flex-col gap-1 lg:w-36">
            <label
              htmlFor="student-filter-gender"
              className="text-xs font-medium text-slate-600"
            >
              Gender
            </label>
            <select
              id="student-filter-gender"
              name="gender"
              value={gender}
              onChange={(e) => setGender(e.target.value as "" | StudentGender)}
              className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-base sm:text-sm text-slate-900 focus-visible:outline-2 focus-visible:outline-indigo-600"
            >
              <option value="">Semua</option>
              <option value="L">Laki-laki (L)</option>
              <option value="P">Perempuan (P)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Button type="submit" variant="secondary" size="sm" disabled={loading}>
              Terapkan
            </Button>
            {hasActiveFilters ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleReset}
                disabled={loading}
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset
              </Button>
            ) : null}
          </div>
        </form>
      </search>

      <div className="shrink-0">
        <Button type="button" onClick={onAddClick} className="w-full lg:w-auto">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Tambah Siswa
        </Button>
      </div>
    </div>
  );
}
