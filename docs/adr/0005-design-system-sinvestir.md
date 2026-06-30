---
title: "ADR-0005 — Design system S'investir (tokens extraits du bundle de prod)"
status: Accepted
date: 2026-06-30
tags: [sinvestir, test-technique, adr, design, tokens, tailwind, lexend]
deciders: [Loann, Claude]
---

# ADR-0005 — Design system S'investir

## Contexte
La **fidélité au design** de `simulateurs.sinvestir.fr` est un critère d'évaluation
explicite. Leur site est en **Nuxt + Tailwind v4 + Nuxt UI** (client-rendered).
Les tokens de marque ont été **extraits directement du bundle CSS de production**
(`/_nuxt/entry.BMo71JC0.css`) → fidélité garantie, pas d'approximation à l'œil.

## Décision
Reproduire l'identité via le bloc **`@theme` de Tailwind v4** dans
[`src/app/globals.css`](../../src/app/globals.css), et charger **Lexend** via
`next/font/google`. Comme leur stack est aussi Tailwind v4, les tokens se
mappent **1:1**.

### Palette (tokens custom de marque)
| Rôle | Hex |
|---|---|
| Fond base | `#080c16` |
| Surface (glass) | `#0f172a` @ 92% + `backdrop-blur(12px)` |
| Surface élevée | `#00173f` |
| **Primaire (azur)** | `#1098f7` |
| Primaire profond | `#0049c6` |
| **Or (dégradé)** | `#d6aa00 → #f8d047 → #ffea8f` |
| Texte / muté | `#ffffff` / `#9ca3af` |
| Gain | `#11d05a` |
| Perte | `#ff0500` |
| Alerte | `#ff7300` |

### Typographie
**Lexend** (300–700) — humaniste géométrique pensée pour la lisibilité.

### Signature visuelle
**Dark navy glassmorphique** + accents **azur** + **or** : titres en
`golden-gradient`, CTA doré, focus rings azur, cartes glass.

## Conséquences
- ✅ Fidélité visuelle élevée ; nos 4 différenciateurs héritent de l'identité.
- ✅ `dark`-first (`color-scheme: dark`).
- ⚠️ Tokens figés à la date d'extraction (2026-06-30) ; revérifier si le site évolue.

## Sources
- `https://simulateurs.sinvestir.fr/_nuxt/entry.BMo71JC0.css`

Lié à : [[0001-stack-nextjs-pur]], [[0004-cone-monte-carlo]]
