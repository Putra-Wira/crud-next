import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/database.types";

let cachedAdminClient: SupabaseClient<Database> | null = null;

/**
 * Mengembalikan Supabase Admin client (khusus server) menggunakan service role / secret key.
 * Hanya boleh dipanggil dari Server Components, Route Handlers, atau Service Layer.
 */
export function getSupabaseAdmin(): SupabaseClient<Database> {
  if (typeof window !== "undefined") {
    throw new Error(
      "getSupabaseAdmin() tidak boleh dipanggil di sisi client/browser."
    );
  }

  if (cachedAdminClient) {
    return cachedAdminClient;
  }

  const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = getSupabaseEnv();

  cachedAdminClient = createClient<Database>(
    SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );

  return cachedAdminClient;
}
