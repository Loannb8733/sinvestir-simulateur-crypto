/**
 * seed-cache.mjs — Réchauffe le cache Supabase `price_history`.
 *
 * Récupère les séries de prix via l'API de l'app (qui applique la cascade
 * Supabase → CoinGecko → fixtures) et les upserte dans Supabase. Utile pour
 * peupler le cache localement quand CoinGecko est rate-limité.
 *
 * Lancement : npm run seed   (équiv. node --env-file=.env.local scripts/seed-cache.mjs)
 */
import { createClient } from "@supabase/supabase-js";

const URL = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL || !KEY) {
  console.error("✗ SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY absents (.env.local).");
  process.exit(1);
}

const APP = process.env.APP_URL ?? "http://localhost:3100";
const COINS = ["bitcoin", "ethereum"];
const FROM = "2017-01-01";
const TO = "2026-06-30";
const BATCH = 1000;

const sb = createClient(URL, KEY, { auth: { persistSession: false } });

for (const coin of COINS) {
  const res = await fetch(`${APP}/api/history?coin=${coin}&from=${FROM}&to=${TO}`);
  const data = await res.json();
  const prices = data.prices ?? [];
  if (prices.length === 0) {
    console.log(`• ${coin} : aucune donnée renvoyée par l'app — ignoré.`);
    continue;
  }
  const rows = prices.map((p) => ({ coin_id: coin, date: p.date, price: p.price, currency: "eur" }));

  let inserted = 0;
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH);
    const { error } = await sb
      .from("price_history")
      .upsert(batch, { onConflict: "coin_id,date,currency" });
    if (error) {
      console.error(`✗ ${coin} (lot ${i}) : ${error.message}`);
      process.exit(1);
    }
    inserted += batch.length;
  }
  console.log(`✓ ${coin} : ${inserted} lignes upsertées (origine: ${data.source}).`);
}

console.log("✓ Seed terminé.");
