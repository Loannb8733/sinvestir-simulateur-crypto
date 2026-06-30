---
title: "ADR-0003 — Modèle = backtest historique (pas intérêts composés)"
status: Accepted
date: 2026-06-30
tags: [sinvestir, test-technique, adr, metier, backtest, dca, coingecko]
deciders: [Loann, Claude]
---

# ADR-0003 — Modèle = backtest historique (pas intérêts composés)

## Contexte
Analyse du simulateur source (`sinvestir.fr/simulateur-crypto-monnaie/`) :
il calcule « à partir de **données de marché historiques** ». Ce n'est **pas** une
calculette à taux de rendement fixe, mais un **backtest rétroactif** :
> « Combien aurais-je réellement gagné en investissant X dans [crypto] entre
> [date A] et [date B] ? »

## Décision
Reproduire fidèlement ce modèle via un moteur **DCA + lump-sum** sur séries de
prix **réelles** :
- **Entrées** : crypto, montant par versement, fréquence
  (`once` / `daily` / `weekly` / `monthly`), date de début, date de fin.
- **Source de données** : API **CoinGecko** (prix journaliers EUR), **cache Supabase**.
- **Sorties** : courbe de valeur dans le temps, total investi, plus/moins-value (€ et %).
- **Cœur** : [`src/lib/math/dcaEngine.ts`](../../src/lib/math/dcaEngine.ts) — pur,
  déterministe, sans I/O (la donnée est injectée).

## Conséquences
- ✅ **Différenciateur clé** : la plupart des candidats coderont une calculette
  d'intérêts composés, à côté du modèle réel.
- ✅ Le moteur pur est **testable au cordeau** (séparation calcul / données).
- ⚠️ Dépendance à une source de prix historiques → cache pour fiabilité & quotas.

## Alternatives écartées
- **Calculette intérêts composés** (taux saisi) : infidèle au simulateur source.

Lié à : [[0001-stack-nextjs-pur]], [[0004-cone-monte-carlo]]
