// Re-export the application's Supabase client configured via environment variables.
// This avoids hardcoded URLs/keys and ensures a single source of truth.
export { supabase } from "@/lib/supabase";