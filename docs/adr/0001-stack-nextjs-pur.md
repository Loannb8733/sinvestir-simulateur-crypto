---
title: "ADR-0001 — Stack Next.js pur (composant autonome)"
status: Accepted
date: 2026-06-30
tags: [sinvestir, test-technique, adr, architecture, nextjs, vercel]
deciders: [Loann, Claude]
---

# ADR-0001 — Stack Next.js pur (composant autonome)

## Contexte
Le brief S'investir impose un livrable **intégrable dans leur infra**
(Next.js / Vercel / Supabase), **embarquable proprement** et avec **peu de
dépendances**. Leur suite d'outils (`simulateurs.sinvestir.fr`) est l'environnement
cible.

## Décision
Le livrable est un **composant Next.js (App Router) + TypeScript + Tailwind**,
autonome, **sans backend séparé**. La logique de calcul vit dans `src/lib/**`
(TypeScript pur), découplée de l'UI. Déploiement **Vercel** direct.

## Conséquences
- ✅ Intégration native chez S'investir (même stack, zéro friction).
- ✅ Embeddable via iframe / route dédiée → répond à l'exigence d'embedding.
- ✅ Surface de dépendances minimale (`framer-motion`, `recharts`, `lucide-react`).
- ⚠️ Toute logique serveur (IA, cache) passera par des **routes serverless Next**,
  pas par un service externe.

## Alternatives écartées
- **SPA Vite/React** : hors stack S'investir, perd l'intégration native.
- **Backend séparé (Node/Python)** : corps étranger dans une infra serverless,
  contredit « peu de dépendances ». Voir [[0002-pas-de-runtime-python]].

Lié à : [[0002-pas-de-runtime-python]], [[0003-modele-backtest-historique]]
