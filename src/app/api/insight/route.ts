/**
 * POST /api/insight — commentaire éditorial génératif (cf. ADR-0007).
 *
 * Provider-agnostique (API compatible OpenAI), **Groq par défaut** (gratuit).
 * Le LLM REÇOIT les chiffres déjà calculés (`InsightFacts`) et se contente de les
 * RÉDIGER dans la voix S'investir → zéro hallucination sur les montants.
 *
 * Sans `AI_API_KEY` (ou en cas d'erreur) → 5xx : le client bascule sur l'insight
 * déterministe local. La démo reste indestructible.
 */
import type { InsightFacts } from "@/lib/services/insightService";

export const runtime = "nodejs";

const SYSTEM = `Tu es l'analyste de S'investir, plateforme française d'éducation financière.
Voix : cash, directe, pédagogue. TUTOIE le lecteur (tu, ton, ta) — ne dis JAMAIS « l'investisseur » ni « vous », parle-lui en face. Phrases courtes et percutantes.
Centré sur la psychologie : discipline, tenir face à la volatilité, horizon long, ne jamais décider sous le coup de l'émotion.
Règles STRICTES :
- Utilise UNIQUEMENT les chiffres fournis. N'invente JAMAIS un montant, un pourcentage ou une date.
- Français, 3 à 4 paragraphes courts séparés par une ligne vide. Pas de titres, pas de listes, pas de markdown.
- Couvre : le résultat brut, la baisse maximale subie et la volatilité (la psychologie), le DCA vs investissement unique si pertinent, puis la posture comportementale à adopter.
- Aucun conseil en investissement personnalisé, aucune promesse de performance.`;

function buildUserPrompt(f: InsightFacts): string {
  const lines = [
    `Actif : ${f.coinLabel}`,
    `Fréquence des versements : ${f.frequency}`,
    `Nombre de versements : ${f.contributionsCount}`,
    `Total investi : ${f.totalInvested} €`,
    `Valeur finale : ${f.finalValue} €`,
    `Plus/moins-value : ${f.absoluteReturn} € (${f.percentReturn} %)`,
    `Prix de revient moyen : ${f.averageEntryPrice} €`,
    `Baisse maximale subie : -${f.maxDrawdownPct} %`,
    `Volatilité annualisée : ${f.annualVolPct} %`,
  ];
  if (f.dcaVsLump) {
    lines.push(
      `DCA vs investissement unique : DCA ${f.dcaVsLump.dcaPct} % contre lump-sum ${f.dcaVsLump.lumpPct} % (${f.dcaVsLump.dcaWins ? "le DCA gagne" : "le lump-sum gagne"})`,
    );
  }
  return `Voici les résultats d'un backtest crypto à commenter dans la voix S'investir :\n${lines.join("\n")}\n\nRédige l'analyse.`;
}

interface ChatChunk {
  choices?: { delta?: { content?: string } }[];
}

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.AI_API_KEY;
  if (!apiKey) {
    return new Response(JSON.stringify({ fallback: true }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }

  let facts: InsightFacts;
  try {
    facts = (await request.json()) as InsightFacts;
  } catch {
    return new Response(JSON.stringify({ error: "Corps JSON invalide." }), { status: 400 });
  }
  if (!facts || typeof facts.finalValue !== "number") {
    return new Response(JSON.stringify({ error: "Faits manquants." }), { status: 400 });
  }

  // `||` (et pas `??`) pour rattraper aussi une variable présente mais vide.
  const baseUrl = process.env.AI_BASE_URL || "https://api.groq.com/openai/v1";
  const model = process.env.AI_MODEL || "llama-3.3-70b-versatile";

  let upstream: Response;
  try {
    upstream = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        stream: true,
        temperature: 0.7,
        max_tokens: 650,
        messages: [
          { role: "system", content: SYSTEM },
          { role: "user", content: buildUserPrompt(facts) },
        ],
      }),
      signal: AbortSignal.timeout(25000),
    });
  } catch {
    return new Response(JSON.stringify({ error: "Fournisseur IA injoignable." }), { status: 502 });
  }

  if (!upstream.ok || !upstream.body) {
    return new Response(JSON.stringify({ error: `IA: ${upstream.status}` }), { status: 502 });
  }

  // Transforme le flux SSE (OpenAI-compatible) en texte brut (deltas concaténés).
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const reader = upstream.body!.getReader();
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split("\n");
          buffer = parts.pop() ?? "";
          for (const raw of parts) {
            const line = raw.trim();
            if (!line.startsWith("data:")) continue;
            const data = line.slice(5).trim();
            if (data === "[DONE]") {
              controller.close();
              return;
            }
            try {
              const json = JSON.parse(data) as ChatChunk;
              const delta = json.choices?.[0]?.delta?.content;
              if (delta) controller.enqueue(encoder.encode(delta));
            } catch {
              /* fragment partiel : ignoré */
            }
          }
        }
        controller.close();
      } catch (e) {
        controller.error(e);
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
