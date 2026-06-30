/**
 * GET /api/history — prix historiques journaliers d'un actif (EUR).
 *
 * Query : ?coin=bitcoin&from=YYYY-MM-DD&to=YYYY-MM-DD
 * Réponse : { coinId, source, prices: [{ date, price }] }
 *
 * S'appuie sur le service résilient (Supabase → CoinGecko → fixtures, cf. ADR-0006).
 */
import { NextResponse } from "next/server";
import { getPriceHistory } from "@/lib/services/priceService";
import { getCoin } from "@/lib/data/coins";

// supabase-js + fetch → runtime Node.
export const runtime = "nodejs";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request: Request): Promise<NextResponse> {
  const { searchParams } = new URL(request.url);
  const coinId = (searchParams.get("coin") ?? "bitcoin").toLowerCase();
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  if (!from || !to || !ISO_DATE.test(from) || !ISO_DATE.test(to)) {
    return NextResponse.json(
      { error: "Paramètres requis : from & to au format YYYY-MM-DD." },
      { status: 400 },
    );
  }
  if (from > to) {
    return NextResponse.json(
      { error: "La date de début doit être antérieure ou égale à la date de fin." },
      { status: 400 },
    );
  }
  // Durcissement : on ne déclenche de requêtes externes / write-through que pour
  // les actifs supportés (whitelist), pas pour un `coin` arbitraire.
  if (!getCoin(coinId)) {
    return NextResponse.json({ error: "Cryptomonnaie non supportée." }, { status: 400 });
  }

  try {
    const series = await getPriceHistory({ coinId, from, to });
    return NextResponse.json(series, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch {
    // Le service ne lève normalement jamais ; ceinture + bretelles.
    return NextResponse.json(
      { error: "Impossible de récupérer l'historique des prix." },
      { status: 500 },
    );
  }
}
