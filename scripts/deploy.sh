#!/usr/bin/env bash
#
# deploy.sh — Déploiement Vercel clé-en-main (à lancer dans WSL).
#
# Prérequis : `npm i -g vercel` puis `vercel login` (une seule fois).
# Étapes : lie le projet → pousse les variables de .env.local vers Production
#          → déploie en production.
#
set -euo pipefail
cd "$(dirname "$0")/.."

command -v vercel >/dev/null 2>&1 || { echo "✗ CLI absente. Installe : npm i -g vercel"; exit 1; }
vercel whoami >/dev/null 2>&1 || { echo "✗ Non connecté. Lance : vercel login"; exit 1; }

echo "→ Liaison du projet (interactif la première fois)…"
vercel link

if [ -f .env.local ]; then
  echo "→ Envoi des variables d'environnement vers Production…"
  while IFS='=' read -r key val; do
    case "$key" in '' | \#*) continue ;; esac   # ignore lignes vides / commentaires
    [ -z "${val:-}" ] && continue               # ignore valeurs vides
    echo "   • $key"
    vercel env rm "$key" production -y >/dev/null 2>&1 || true   # remplace si existe
    printf '%s' "$val" | vercel env add "$key" production >/dev/null
  done < .env.local
fi

echo "→ Déploiement en production…"
vercel --prod

echo "✓ Déploiement terminé. Pense à renseigner l'URL dans le README."
