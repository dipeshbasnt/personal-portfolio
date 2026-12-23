import { createClient } from "@supabase/supabase-js";

// Uses the secret key, which bypasses Row Level Security.
// Import it only from server code that has already checked who is asking.
export const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  { auth: { persistSession: false, autoRefreshToken: false } }
);
