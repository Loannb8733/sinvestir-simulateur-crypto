---
title: "ADR-0002 — Aucun runtime Python dans le livrable"
status: Accepted
date: 2026-06-30
tags: [sinvestir, test-technique, adr, architecture, python, ia]
deciders: [Loann, Claude]
---

# ADR-0002 — Aucun runtime Python dans le livrable

## Contexte
Le poste visé est « Dev IA ». Tentation naturelle : ajouter une brique Python
(FastAPI, script ML) pour « appuyer le profil IA ». Or le calcul d'un backtest
d'investissement est **trivial** (quelques opérations) et s'exécute en
TypeScript en microsecondes.

## Décision
**Zéro Python dans le runtime.** Le calcul reste en TS pur. La dimension IA est
démontrée **dans la stack S'investir** : une **route serverless Next.js** appelant
**Claude** (lecture pédagogique du résultat). Un éventuel artefact Python
(Monte Carlo de recherche, notebook) resterait **découplé** dans `/research`,
hors runtime.

## Conséquences
- ✅ Cohérence totale avec l'infra serverless (Vercel) et « peu de dépendances ».
- ✅ Signal de **jugement senior** : on ajoute de la complexité là où elle crée de
  la valeur (IA, automation), pas pour décorer.
- ✅ L'intégration LLM se fait « comme eux la feraient » (Claude Code côté S'investir).

## Alternatives écartées
- **FastAPI pour le calcul** : surcoût d'hébergement, latence réseau, rupture de
  stack — un mauvais signal d'architecture pour un calcul trivial.

Lié à : [[0001-stack-nextjs-pur]], [[0004-cone-monte-carlo]]
