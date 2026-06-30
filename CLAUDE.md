# CLAUDE.md — Simulateur Crypto S'investir

Contexte projet pour Claude Code. Test technique freelance **Dev IA — S'investir**.

## 🎯 Objectif
Transposer le simulateur crypto de S'investir (un **backtest historique**) dans
l'identité visuelle de `simulateurs.sinvestir.fr`, et livrer une démo en ligne
fonctionnelle, autonome et intégrable. Analyse complète & décisions dans
[`docs/adr/`](docs/adr/0000-index.md).

## 🧱 Stack
- **Next.js 16** (App Router) + **React 19** + **TypeScript** (strict)
- **Tailwind CSS v4** (config CSS-first dans `src/app/globals.css`)
- **Framer Motion** (animations), **Recharts** (graphes), **lucide-react** (icônes)
- Cible déploiement : **Vercel**. Données historiques : **CoinGecko** (cache **Supabase** prévu)
- **Aucun runtime Python** — cf. [ADR-0002](docs/adr/0002-pas-de-runtime-python.md)

## 📁 Structure
```
src/
  app/                 # App Router (layout, page, routes API à venir)
  lib/
    math/
      dcaEngine.ts     # Moteur de backtest PUR (DCA + lump-sum) — sans I/O
docs/
  adr/                 # Architecture Decision Records (Obsidian-friendly)
```

## ⚙️ Commandes (⚠️ à lancer dans WSL / shell zsh — toolchain Linux)
```bash
npm run dev     # serveur de dev (http://localhost:3000)
npm run build   # build de production
npm run start   # sert le build de prod
npm run lint    # ESLint (flat config)
```
> ⚠️ **Environnement** : le projet vit dans WSL. Le tooling Node DOIT tourner
> côté Linux (zsh charge fnm/nvm). Ne jamais installer/exécuter via le Node
> Windows — les binaires natifs (`next-swc`, `esbuild`) seraient incompatibles.

## 🧭 Conventions
- Logique métier **pure** dans `src/lib/**` (testable, sans dépendance React/IO).
- Commentaires de domaine en **français**, identifiants en anglais.
- Montants en **EUR**, granularité de prix **journalière**, top 10–20 cryptos.

## 🧠 Modèle métier (essentiel)
Le simulateur est un **backtest rétroactif sur prix réels** — PAS une calculette
d'intérêts composés. Entrées : crypto, montant/versement, fréquence
(`once`/`daily`/`weekly`/`monthly`), période. Sorties : courbe de valeur, total
investi, plus/moins-value (€ et %). Détails : [ADR-0003](docs/adr/0003-modele-backtest-historique.md).

> ℹ️ `AGENTS.md` (généré par create-next-app) reste à la racine comme pointeur
> générique Next.js ; ce `CLAUDE.md` fait foi pour le contexte projet.
