/**
 * seed-cache.mjs — Réchauffe le cache Supabase `price_history` avec des données RÉELLES.
 *
 * 1. Purge les anciennes lignes BTC/ETH (fixtures approximatives).
 * 2. Appelle l'API de l'app (Supabase vide → Binance → write-through réel) pour
 *    repeupler `price_history` avec les vrais prix EUR.
 * 3. Vérifie la relecture depuis Supabase.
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
const FROM = "2020-01-03"; // début des paires BTCEUR/ETHEUR sur Binance
const TO = "2026-06-30";

const sb = createClient(URL, KEY, { auth: { persistSession: false } });

// 1. Purge (on repart sur du réel).
for (const coin of COINS) {
  const { error } = await sb.from("price_history").delete().eq("coin_id", coin).eq("currency", "eur");
  console.log(`• purge ${coin} : ${error ? "✗ " + error.message : "ok"}`);
}

// 2. Repeuplement via l'app (Supabase vide → Binance → write-through).
for (const coin of COINS) {
  const res = await fetch(`${APP}/api/history?coin=${coin}&from=${FROM}&to=${TO}`);
  const data = await res.json();
  console.log(`✓ ${coin} : source=${data.source}, points=${data.prices?.length ?? 0}`);
}

// 3. Laisse le write-through (asynchrone) se terminer, puis vérifie la relecture.
await new Promise((r) => setTimeout(r, 3500));
for (const coin of COINS) {
  const res = await fetch(`${APP}/api/history?coin=${coin}&from=2022-02-01&to=2024-02-01`);
  const data = await res.json();
  const sample = data.prices?.[0];
  console.log(
    `vérif ${coin} (plage cachée) : source=${data.source}, points=${data.prices?.length ?? 0}` +
      (sample ? `, ex. ${sample.date}=${sample.price}€` : ""),
  );
}

console.log("✓ Seed réel terminé.");
