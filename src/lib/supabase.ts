import { supabase } from "@/integrations/supabase/client";

// Lovable Cloud client. Only the publishable key is used in the browser; Row Level Security protects the data.
export const supabaseConfigured = true;

/** Browser client. Call only from effects/handlers/queries, never during SSR render. */
export function getSupabase() {
  return supabase;
}
