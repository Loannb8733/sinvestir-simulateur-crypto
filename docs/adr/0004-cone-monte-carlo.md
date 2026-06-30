---
title: "ADR-0004 — Différenciateur : projection probabiliste (Monte Carlo)"
status: Accepted
date: 2026-06-30
tags: [sinvestir, test-technique, adr, ia, data, monte-carlo, differenciateur]
deciders: [Loann, Claude]
---

# ADR-0004 — Différenciateur : projection probabiliste (Monte Carlo)

## Contexte
Le simulateur source est **uniquement rétrospectif**. Pour faire ressortir un
profil **Data / IA Engineer**, on prolonge le backtest par une **projection
forward probabiliste**, là où les autres afficheront une simple courbe
déterministe qui monte.

## Décision
Ajouter une **simulation Monte Carlo** du futur, **calibrée sur la volatilité et
la dérive historiques réelles** de l'actif (estimées sur la série déjà récupérée
pour le backtest). Affichage d'un **cône P10 / P50 / P90** (« dans 80 % des cas,
le capital se situe dans cette fourchette »).

Principe d'honnêteté intellectuelle :
> On **ne prédit pas** le prix du crypto, on **modélise l'incertitude**.

## Conséquences
- ✅ Signal **Data Scientist** fort et difficile à bluffer.
- ✅ **Responsable** : montre le risque au lieu d'une fausse promesse → couvre
  S'investir et colle à leur ADN pédagogique.
- ✅ Réutilise la série de prix déjà fetchée (coût marginal faible).
- 🔜 Couche **optionnelle** au-dessus du backtest (implémentation en phase ultérieure).

## Alternatives écartées
- **Courbe déterministe unique** : banale et malhonnête pour un actif aussi volatil.

Lié à : [[0003-modele-backtest-historique]], [[0002-pas-de-runtime-python]]
