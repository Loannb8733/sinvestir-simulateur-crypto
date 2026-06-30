---
title: "ADR-0007 — Insight génératif optionnel (provider-agnostique, Groq par défaut)"
status: Accepted
date: 2026-06-30
tags: [sinvestir, test-technique, adr, ia, llm, groq, resilience]
deciders: [Loann, Claude]
---

# ADR-0007 — Insight génératif optionnel

## Contexte
Le moteur d'insight **déterministe** (`insightService`) couvre 100 % des cas. Mais
pour un poste « Dev IA », on veut démontrer une **intégration LLM réelle** — sans
sacrifier la correctitude des chiffres ni la résilience de la démo.

## Décision
Route serverless **`POST /api/insight`**, **provider-agnostique** (API compatible
OpenAI), **Groq par défaut** (gratuit, streaming rapide).

Principe clé : le LLM **reçoit les chiffres déjà calculés** (`InsightFacts`) et se
contente de les **rédiger** dans la voix S'investir (system prompt). Il ne calcule
**jamais** → **zéro hallucination** sur les montants. Réponse en **streaming**
(flux SSE → texte brut ré-émis au client).

Configurable par variables d'environnement :
- `AI_API_KEY` — clé du fournisseur
- `AI_BASE_URL` — défaut `https://api.groq.com/openai/v1`
- `AI_MODEL` — défaut `llama-3.3-70b-versatile`

→ Switchable **Groq ↔ Gemini ↔ Claude** sans toucher au code.

## Résilience
Si `AI_API_KEY` est absente ou l'API échoue (quota, réseau), la route renvoie un
5xx et le client **bascule automatiquement** sur l'insight déterministe local
(faux streaming). La démo reste **indestructible**.

## Conséquences
- ✅ Vraie IA générative (répond au « où est le LLM ? ») **+** chiffres garantis exacts.
- ✅ Coût nul en démo (Groq gratuit) ; dégradation propre si quota dépassé.
- ✅ Voix de marque pilotée par le system prompt ; badge « IA en direct » côté UI.

## Alternatives
- **xAI Grok** : payant. **Ollama local** : gratuit mais injoignable depuis Vercel.
- **Claude** : meilleur alignement stack (S'investir utilise Claude Code) — branchable
  via les mêmes variables d'env le jour voulu.

Lié à : [[0002-pas-de-runtime-python]], [[0006-cache-resilience-supabase]]
