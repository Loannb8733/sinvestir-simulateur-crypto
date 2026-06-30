---
title: "ADR-0006 — Cache hybride résilient (Supabase + CoinGecko + fixtures)"
status: Accepted
date: 2026-06-30
tags: [sinvestir, test-technique, adr, data, supabase, coingecko, resilience]
deciders: [Loann, Claude]
---

# ADR-0006 — Cache hybride résilient

## Contexte
Le moteur de backtest a besoin de **prix journaliers réels**. Source primaire :
**CoinGecko**. Cache : **Supabase** (instance réelle disponible). Mais la démo doit
être **indestructible** le jour de l'évaluation — même si Supabase n'est pas
configuré ou si CoinGecko est en panne / quota dépassé.

## Décision — Graceful Degradation à 4 niveaux
Le service [`priceService.ts`](../../src/lib/services/priceService.ts) tente, dans l'ordre :

1. **Cache in-memory** (module-level, TTL 1 h) — réponse instantanée.
2. **Supabase** (`price_history`) — *si* les variables d'env sont présentes et la
   requête réussit, sinon on passe au niveau suivant **sans planter** (lecture paginée).
3. **Binance API** (`/api/v3/klines`, paires `BTCEUR`/`ETHEUR`) — **vraie source EUR,
   gratuite, sans clé, historique profond** (depuis 2020) ; puis **write-through**
   best-effort vers Supabase + in-memory.
4. **CoinGecko API** — pour d'autres actifs (⚠️ le tier gratuit limite l'historique
   à 365 j) ; write-through également.
5. **Fixtures locales** (BTC/ETH, cf. `src/lib/data/fixtures/`) — filet de sécurité
   hors-ligne, toujours disponible (données *approximatives*, jamais en première ligne).

> Principe : **connecté mais indestructible**. Chaque niveau est encapsulé dans un
> `try/catch` ; une erreur fait *dégrader*, jamais échouer.

Le client Supabase ([`supabase.ts`](../../src/lib/supabase.ts)) renvoie `null` si
les variables d'env manquent → le service saute proprement le niveau 2.

## Schéma SQL à créer sur Supabase
```sql
create table if not exists public.price_history (
  coin_id     text        not null,
  date        date        not null,
  price       numeric     not null,
  currency    text        not null default 'eur',
  inserted_at timestamptz not null default now(),
  primary key (coin_id, date, currency)
);

create index if not exists price_history_coin_date_idx
  on public.price_history (coin_id, date);

-- RLS : lecture publique du cache, écriture réservée au service role (route serveur).
alter table public.price_history enable row level security;

create policy "price_history read" on public.price_history
  for select using (true);
```

## Variables d'environnement
| Variable | Rôle |
|---|---|
| `SUPABASE_URL` | URL du projet Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | clé serveur (write-through cache) — **jamais exposée client** |
| `COINGECKO_API_KEY` | *(optionnel)* clé démo CoinGecko (quotas) |

Absence de ces variables ⇒ dégradation automatique (niveaux 1, 3, 4).

## Conséquences
- ✅ Démo fiable quoi qu'il arrive (signal d'ingénierie senior).
- ✅ Supabase réellement branché quand configuré → cache persistant + quotas CoinGecko préservés.
- ⚠️ Fixtures = données **approximatives** (clôtures mensuelles indicatives, étendues
  en journalier) — explicitement marquées, pour le mode dégradé uniquement.

Lié à : [[0001-stack-nextjs-pur]], [[0003-modele-backtest-historique]]
