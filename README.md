# Simulateur Crypto — S'investir

> **Backtest historique d'investissement crypto**, habillé à l'identité de
> [`simulateurs.sinvestir.fr`](https://simulateurs.sinvestir.fr), enrichi d'une
> **projection probabiliste** et d'un **conseiller éditorial**.
> Réalisé dans le cadre du test technique freelance **Dev IA — S'investir**.

- 🔗 **Démo en ligne : https://sinvestir-orcin.vercel.app**
- 🧩 **Version intégrable :** `https://sinvestir-orcin.vercel.app/embed?coin=bitcoin&amount=100&freq=monthly&from=2022-01-01&to=2026-06-01`

---

## 🎯 Vision produit : un *backtester*, pas une calculette

La première décision a été d'**analyser le simulateur source** plutôt que de
présumer. Constat : `sinvestir.fr/simulateur-crypto-monnaie/` n'est **pas** une
calculette d'intérêts composés (courbe linéaire à taux fixe), mais un **backtest
rétroactif sur les prix de marché réels** :

> « Combien aurais-je **réellement** gagné en investissant X dans [crypto] entre
> [date A] et [date B] ? »

Reproduire fidèlement ce modèle — DCA *et* lump-sum, sur séries historiques — est
le premier facteur de différenciation : là où beaucoup livreront une calculette
à côté de la plaque, ce simulateur calcule la **vérité du marché**.

### Le simulateur est un *haut de tunnel d'acquisition*

Au-delà de l'exécution, une lecture de partenaire : ce simulateur n'est pas un
gadget isolé, c'est **le sommet de l'entonnoir d'acquisition** de S'investir.
Chaque simulation est un **signal d'intention** (montant, horizon, profil de
risque) et un **moment pédagogique**. Tout l'outil est donc pensé pour *éduquer*
le prospect et *alimenter* la conversion — voir la section
[Notre regard de partenaire](#-notre-regard-de-partenaire).

---

## ✨ Les 4 coups de génie (et leur justification)

### 1. Le cône de Monte Carlo — *modéliser l'incertitude, pas la promettre*

Tous les simulateurs affichent **une** courbe qui monte. Celui-ci ajoute une
**projection probabiliste future** : à partir de la série réelle, on estime le
**drift** (moyenne des log-rendements) et la **volatilité** (écart-type), puis on
simule des centaines de trajectoires via un **mouvement brownien géométrique
(GBM)**, d'où l'on extrait les bandes **P10 / P50 / P90**.

- **Scientifiquement honnête** : un actif aussi volatil ne se *prédit* pas. On
  affiche une **fourchette de scénarios**, pas une fausse promesse.
- **Responsable** : montrer l'incertitude **couvre S'investir** (aucune promesse
  de performance) et colle à leur **ADN pédagogique**.
- **Signal Data Science** : la simulation stochastique est un réflexe d'ingénieur
  ML, difficile à bluffer. Code pur et **testé** (`monteCarlo.ts`).

### 2. Le moteur d'insights éditoriaux — *déterministe par choix*

Un encart d'**analyse experte** lit le résultat (baisse maximale subie,
volatilité, **DCA vs lump-sum**, posture comportementale) dans la **voix de
S'investir** (cash, pédagogue), affiché en **streaming** caractère par caractère.

Pourquoi **déterministe et local** plutôt qu'un appel LLM ?

| Critère | Insight déterministe (notre choix) | Appel LLM brut |
|---|---|---|
| **Coût** | 0 € / 0 clé API | facturé par requête |
| **Hallucination** | **impossible** (chiffres calculés) | risque réel sur des chiffres |
| **Voix de marque** | **maîtrisée**, cohérente | générique, à recadrer |
| **Latence** | instantanée | dépend du réseau |
| **Reproductibilité** | totale (testée) | variable |

C'est un **arbitrage d'ingénieur** : l'IA n'apporte de la valeur que là où elle
en crée. Et l'architecture est **prête à brancher un LLM** (route serverless
in-stack) le jour où une génération libre est souhaitée.

### 3. Les animations — *la couche produit*

`Framer Motion` + `Recharts` orchestrent la **narration du résultat** : tracé de
la courbe, déploiement du cône, apparition en cascade des cartes. C'est ce qui
fait passer d'« un test technique » à « un produit conçu ».

### 4. La boucle de viralité — *l'embedding comme moteur de croissance*

Le brief demande un composant *intégrable*. On le retourne en **feature de
croissance** :

- **État encodé dans l'URL** → chaque simulation est **partageable** d'un clic.
- **Code d'intégration** (`<iframe>`) généré → embarquable sur n'importe quel site.
- **Image Open Graph brandée** → les liens partagés ont un aperçu pro.

*« J'aurais transformé 100 €/mois en X € avec le BTC »* est intrinsèquement
viral — et chaque partage **réinjecte du trafic** dans le tunnel d'acquisition.

---

## 🛡️ Architecture de résilience — *une démo indestructible*

Le moteur a besoin de prix réels. Plutôt qu'une dépendance fragile, une **cascade
à 4 niveaux** : chaque étage est encapsulé, une erreur fait **dégrader**, jamais
planter.

```
┌─ 1. Cache mémoire (TTL 1 h) ──────────── réponse instantanée
│        ↓ miss
├─ 2. Supabase (price_history) ─────────── cache persistant réel (paginé)
│        ↓ absent / erreur
├─ 3. Binance (BTCEUR / ETHEUR) ────────── VRAIE source EUR, gratuite, depuis 2020 + write-through
│        ↓ pair absente / indisponible
├─ 4. CoinGecko API ────────────────────── autres actifs (gratuit : 365 j max)
│        ↓ indisponible / quota
└─ 5. Fixtures locales (BTC/ETH) ───────── filet de sécurité hors-ligne (approximatif)
```

> **Données réelles** : BTC/ETH proviennent de **Binance** (prix EUR réels, historique
> depuis 2020), mis en cache dans Supabase. Les fixtures ne servent qu'en ultime secours.

> **Prouvé en conditions réelles** : CoinGecko rate-limité (HTTP 429) en local →
> l'application a basculé sur les fixtures **sans un seul crash**. *Connecté, mais
> indestructible.* Le badge de source affiché (`mémoire` / `supabase` /
> `coingecko` / `fixtures`) rend cette résilience **transparente** pour l'utilisateur.

Détail & schéma SQL : [ADR-0006](docs/adr/0006-cache-resilience-supabase.md).

---

## 🧱 Stack technique & partis pris

| Choix | Justification |
|---|---|
| **Next.js 16 (App Router) pur, serverless, sur Vercel** | Alignement **1:1** avec l'infra S'investir (Next.js · Supabase · Vercel · n8n). Composant **intégrable nativement**, **embeddable**, **peu de dépendances** — exactement ce que le brief exige. |
| **Aucun runtime Python** | Le calcul d'un backtest est **trivial** en TypeScript (microsecondes). Y coller un service Python serait du **sur-engineering** et un corps étranger dans une infra serverless. La dimension IA se démontre **dans la stack**. [ADR-0002](docs/adr/0002-pas-de-runtime-python.md) |
| **Tailwind v4** | Tokens de marque **extraits du bundle CSS de production** de `simulateurs.sinvestir.fr` (navy glass, azur `#1098f7`, or `#f8d047`, police **Lexend**) → fidélité **1:1**, pas une approximation. [ADR-0005](docs/adr/0005-design-system-sinvestir.md) |
| **Supabase (cache)** | Persiste les prix historiques, préserve les quotas CoinGecko. Branché **réellement** mais facultatif (cf. résilience). |
| **Logique métier pure** (`src/lib`) | Sans dépendance React/IO → **testable au cordeau** (24 tests). |

Toutes les décisions sont tracées en **ADR** (Obsidian-friendly) dans
[`docs/adr/`](docs/adr/0000-index.md).

---

## 🏗️ Architecture du code

```
src/
  app/                   # App Router : page, /embed, /api/history, opengraph-image
  components/            # UI cliente (form, chart+cône, insight streamé, cartes, partage)
  lib/
    math/
      dcaEngine.ts       # Moteur de backtest PUR (DCA + lump-sum)
      monteCarlo.ts      # Projection probabiliste PURE (GBM → P10/P50/P90)
    services/
      priceService.ts    # Cascade résiliente Mémoire→Supabase→CoinGecko→Fixtures
      insightService.ts  # Moteur d'insight éditorial déterministe
    data/fixtures/       # Filet de sécurité hors-ligne (BTC/ETH)
    simulation.ts        # Pipeline : backtest + Monte Carlo + insight
    share.ts, format.ts  # URL partageable / embed ; formatage FR
docs/adr/                # Architecture Decision Records
scripts/                 # seed-cache.mjs (réchauffe Supabase), deploy.sh (Vercel)
```

---

## 🚀 Lancer le projet en local

> ⚠️ **Environnement WSL** : le tooling Node doit tourner **côté Linux** (binaires
> natifs `next-swc` / `esbuild`). Lancer les commandes dans un shell WSL.

```bash
npm install
cp .env.example .env.local     # variables OPTIONNELLES (l'app marche sans)
npm run dev                    # http://localhost:3000
```

L'application est **fonctionnelle sans aucune configuration** (fallback fixtures).
Les variables ci-dessous ne font qu'**améliorer** (cache persistant, quotas API).

### Variables d'environnement

| Variable | Rôle |
|---|---|
| `SUPABASE_URL` | URL du projet Supabase (cache de prix) |
| `SUPABASE_SERVICE_ROLE_KEY` | clé serveur — **jamais exposée au client** |
| `COINGECKO_API_KEY` | *(optionnel)* clé démo CoinGecko (quotas) |
| `AI_API_KEY` | *(optionnel)* insight génératif — défaut **Groq** (gratuit). Absent → fallback déterministe |
| `AI_BASE_URL` / `AI_MODEL` | *(optionnel)* fournisseur compatible OpenAI (Groq/Gemini/OpenAI) |
| `NEXT_PUBLIC_SITE_URL` | *(optionnel)* URL publique (résolution des images OG) |

### Supabase (optionnel)

```bash
# 1. Exécuter le SQL de docs/adr/0006 dans le SQL Editor Supabase
# 2. Renseigner SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY dans .env.local
npm run seed                   # peuple le cache price_history (BTC/ETH)
```

### Qualité

```bash
npm run build   # build de production (Vercel-ready)
npm run lint    # ESLint
npm test        # 24 tests (backtest · Monte Carlo · insight · pipeline)
```

---

## ☁️ Déploiement (Vercel)

Région cible **`fra1` (Francfort)** — proche de l'audience FR *et* d'un Supabase
EU (cf. [`vercel.json`](vercel.json)).

**Option A — Dashboard (recommandé)**
1. Importer le repo sur [vercel.com](https://vercel.com) (framework **Next.js** auto-détecté).
2. Renseigner les variables d'environnement (Supabase, CoinGecko).
3. **Deploy**.

**Option B — CLI (scriptée)**
```bash
vercel login            # une seule fois
bash scripts/deploy.sh  # lie le projet, pousse les env de .env.local, déploie en prod
```

En production, l'app sert les **vraies données CoinGecko** et **remplit le cache
Supabase** automatiquement (write-through).

---

## 💡 Notre regard de partenaire

Le simulateur étant le **haut du tunnel d'acquisition**, voici des pistes
IA/automation mappées sur la stack S'investir :

- **Lead scoring** — chaque simulation (montant, horizon, profil) → **HubSpot via n8n** → séquences de nurturing.
- **Agent d'analyse de patrimoine** — RAG sur la situation prospect (Supabase) → recommandation d'allocation.
- **Dashboards de pilotage** — agrégation des simulations → **Google Sheets / Looker**.
- **Conseiller LLM in-stack** — brancher **un LLM premium** sur la route serverless pour une analyse générée (le moteur déterministe sert déjà de garde-fou et de fallback).

---

## ⚖️ Avertissement

Outil **éducatif**. Backtest sur données passées — **le passé ne préjuge pas du
futur**. Ne constitue pas un conseil en investissement. Les crypto-actifs
présentent une volatilité particulièrement élevée.
