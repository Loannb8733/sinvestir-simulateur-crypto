---
title: "🗺️ ADR — Index (MOC)"
type: moc
status: living
date: 2026-06-30
tags: [sinvestir, test-technique, adr, architecture, moc]
---

# 🗺️ Architecture Decision Records — Simulateur Crypto S'investir

Carte des décisions d'architecture (Map of Content). Chaque ADR est une note
atomique, datée et liée. Format Obsidian-friendly (frontmatter + `[[wikilinks]]`).

## Contexte
- **Mission** : transposer le simulateur crypto de `sinvestir.fr/simulateur-crypto-monnaie/`
  (un backtest historique) à l'identité de `simulateurs.sinvestir.fr`.
- **Livrable** : démo Vercel fonctionnelle, composant autonome & intégrable, code propre.
- **Deadline** : 2026-07-01, 23h59.

## Décisions
- [[0001-stack-nextjs-pur]] — Stack Next.js pur, composant autonome
- [[0002-pas-de-runtime-python]] — Aucun runtime Python dans le livrable
- [[0003-modele-backtest-historique]] — Modèle = backtest historique (pas intérêts composés)
- [[0004-cone-monte-carlo]] — Différenciateur : projection probabiliste (Monte Carlo)
- [[0005-design-system-sinvestir]] — Design system (tokens extraits du bundle de prod)
- [[0006-cache-resilience-supabase]] — Cache hybride résilient (Supabase + CoinGecko + fixtures)
- [[0007-insight-generatif-groq]] — Insight génératif optionnel (Groq par défaut, fallback déterministe)

## Principe directeur
> Un candidat livre un *calcul*. Nous livrons un **outil de décision** : honnête
> (Monte Carlo), intelligent (IA in-stack), vivant (Framer Motion) et partageable.
