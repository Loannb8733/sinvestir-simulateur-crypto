/**
 * Client Supabase — résilient par conception (cf. ADR-0006).
 *
 * `getSupabaseClient()` renvoie `null` si les variables d'environnement sont
 * absentes : le service de prix saute alors proprement le niveau « cache DB »
 * sans jamais planter.
 *
 * @module lib/supabase
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// `undefined` = pas encore tenté ; `null` = non configuré ; sinon = client prêt.
let client: SupabaseClient | null | undefined;

export function getSupabaseClient(): SupabaseClient | null {
  if (client !== undefined) return client;

  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    client = null;
    return null;
  }

  try {
    client = createClient(url, key, { auth: { persistSession: false } });
  } catch {
    client = null;
  }
  return client;
}

/** True si Supabase est réellement configuré et joignable côté config. */
export function isSupabaseConfigured(): boolean {
  return getSupabaseClient() !== null;
}
