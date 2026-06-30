# Simulateur Crypto — S'investir

Backtest historique d'investissement crypto (DCA & lump-sum) habillé à l'identité
de [`simulateurs.sinvestir.fr`](https://simulateurs.sinvestir.fr), enrichi d'une
**projection probabiliste** et d'un **conseiller expert**. Test technique freelance
**Dev IA — S'investir**.

> **Démo en ligne :** _https://<à-compléter>.vercel.app_
> **Embed :** `…/embed?coin=bitcoin&amount=100&freq=monthly&from=2022-01-01&to=2026-06-01`

---

## ✨ Ce que fait l'outil

À partir d'une crypto, d'un montant, d'une fréquence (`once` / `daily` / `weekly` /
`monthly`) et d'une période, l'outil calcule sur **les vrais prix historiques** :

- la **courbe de valeur** du portefeuille dans le temps ;
- le **total investi**, la **plus/moins-value** (€ et %), le prix de revient moyen ;
- une **projection future P10 / P50 / P90** (cône de probabilité) ;
- une **analyse experte** dans la voix éditoriale S'investir (drawdown, volatilité,
  DCA vs lump-sum, posture comportementale), affichée en streaming ;
- un **partage** par URL et un **code d'intégration** (`<iframe>`).

## 🧠 Modèle métier (essentiel)

Ce n'est **pas** une calculette d'intérêts composés, mais un **backtest rétroactif
sur prix réels** — fidèle au simulateur source de S'investir. Cf.
[`docs/adr/0003`](docs/adr/0003-modele-backtest-historique.md).

## 🧱 Stack & partis pris

| Choix | Pourquoi (résumé — détail dans `docs/adr/`) |
|---|---|
| **Next.js 16 + React 19 + TS strict** | Intégrable nativement dans l'infra S'investir, déployable sur Vercel. [ADR-0001](docs/adr/0001-stack-nextjs-pur.md) |
| **Aucun runtime Python** | Le calcul est trivial en TS ; l'IA est démontrée *dans la stack*. [ADR-0002](docs/adr/0002-pas-de-runtime-python.md) |
| **Tailwind v4** | Tokens de marque extraits du bundle de prod S'investir (fidélité 1:1). [ADR-0005](docs/adr/0005-design-system-sinvestir.md) |
| **Supabase (cache) résilient** | Cascade Supabase → CoinGecko → fixtures : connecté mais indestructible. [ADR-0006](docs/adr/0006-cache-resilience-supabase.md) |
| **Monte Carlo (GBM)** | Modélise l'incertitude future au lieu de promettre une courbe. [ADR-0004](docs/adr/0004-cone-monte-carlo.md) |
| **Insight déterministe local** | Voix S'investir, zéro coût/clé, reproductible. |

> Toutes les décisions sont tracées en ADR Obsidian-friendly dans
> [`docs/adr/`](docs/adr/0000-index.md).

## 📁 Architecture

```
src/
  app/                 # App Router : page, /embed, /api/history
  components/          # UI (form, chart, insight, cartes, partage)
  lib/
    math/
      dcaEngine.ts     # Moteur de backtest PUR (DCA + lump-sum)
      monteCarlo.ts    # Projection probabiliste (GBM) PURE
    services/
      priceService.ts  # Cascade résiliente Supabase → CoinGecko → fixtures
      insightService.ts# Moteur d'insight expert déterministe
    data/fixtures/     # Filet de sécurité hors-ligne (BTC/ETH)
    simulation.ts      # Pipeline backtest + Monte Carlo + insight
docs/adr/              # Architecture Decision Records
scripts/seed-cache.mjs # Réchauffe le cache Supabase
```

## 🚀 Lancer en local

> ⚠️ Tooling Node **côté Linux/WSL** (binaires natifs `next-swc`/`esbuild`).

```bash
npm install
cp .env.example .env.local   # puis renseigner les variables (optionnelles)
npm run dev                  # http://localhost:3000
```

L'app fonctionne **sans aucune configuration** (fallback fixtures). Les variables
ci-dessous ne font qu'**améliorer** (cache persistant, quotas).

### Variables d'environnement

| Variable | Rôle |
|---|---|
| `SUPABASE_URL` | URL projet Supabase (cache de prix) |
| `SUPABASE_SERVICE_ROLE_KEY` | clé serveur — **jamais exposée client** |
| `COINGECKO_API_KEY` | *(optionnel)* clé démo CoinGecko (quotas) |

### Supabase (optionnel)

```bash
# 1. Exécuter le SQL de docs/adr/0006 dans le SQL Editor Supabase
# 2. Renseigner SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY dans .env.local
npm run seed   # peuple price_history (BTC/ETH)
```

## ✅ Qualité

```bash
npm run build   # build de production (Vercel-ready)
npm run lint    # ESLint
npm test        # 18 tests (moteur de backtest + Monte Carlo)
```

Le cœur métier (`dcaEngine`, `monteCarlo`) est **pur, typé strict et testé**.

## ☁️ Déploiement (Vercel)

1. Pousser le repo sur GitHub.
2. Importer le repo dans Vercel (framework auto-détecté : Next.js).
3. Renseigner les variables d'environnement (Supabase, CoinGecko).
4. Deploy → l'app sert les **vraies données CoinGecko** et remplit le cache Supabase.

## 💡 Pistes d'amélioration (regard de partenaire)

Le simulateur est le **haut d'un tunnel d'acquisition**. Idées IA/automation, mappées
sur la stack S'investir :

- **Lead scoring** : chaque simulation → HubSpot via n8n (montant, horizon, profil).
- **Agent d'analyse de patrimoine** : RAG sur situation prospect (Supabase).
- **Dashboards de pilotage** : agrégation des simulations → Sheets/Looker.
- **Conseiller LLM** (Claude in-stack) pour remplacer l'insight déterministe le jour venu.

---

_Outil éducatif — backtest sur données passées, ne constitue pas un conseil en
investissement. Les crypto-actifs sont très volatils._
