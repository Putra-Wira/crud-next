-- ============================================================
-- Schema Database: Next.js CRUD Siswa + Activity Logs
-- Jalankan script ini di Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Tabel Master Data Siswa
CREATE TABLE IF NOT EXISTS public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nis text NOT NULL UNIQUE,
  name text NOT NULL,
  class_name text NOT NULL,
  gender text NOT NULL CHECK (gender IN ('L', 'P')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Index untuk pencarian & sorting data siswa
CREATE INDEX IF NOT EXISTS idx_students_created_at
  ON public.students (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_students_class_name
  ON public.students (class_name);

-- 2. Trigger otomatis untuk memperbarui kolom updated_at saat UPDATE
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_students_updated_at ON public.students;
CREATE TRIGGER trg_students_updated_at
  BEFORE UPDATE ON public.students
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 3. Tabel Rekam Aktivitas (Success & Failed) + Status Notifikasi Telegram
-- Catatan: student_id sengaja tidak memakai FOREIGN KEY ON DELETE CASCADE
-- agar riwayat aktivitas saat DELETE siswa atau saat CREATE gagal tetap tersimpan.
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL CHECK (action IN ('CREATE', 'UPDATE', 'DELETE')),
  status text NOT NULL CHECK (status IN ('SUCCESS', 'FAILED')),
  student_id uuid NULL,
  student_name text NULL,
  payload jsonb NULL,
  error_message text NULL,
  telegram_sent boolean NOT NULL DEFAULT false,
  telegram_error text NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Index untuk query halaman log & filter status/action
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at
  ON public.activity_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_activity_logs_status
  ON public.activity_logs (status);

CREATE INDEX IF NOT EXISTS idx_activity_logs_action
  ON public.activity_logs (action);

-- 4. Keamanan: Aktifkan Row Level Security (RLS)
-- Tidak ada policy publik (anon) karena seluruh akses DB hanya dilakukan
-- melalui server-side API Route Next.js menggunakan SUPABASE_SERVICE_ROLE_KEY.
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
