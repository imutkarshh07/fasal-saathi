#!/usr/bin/env bash
# Creates the public repo, pushes, enables GitHub Pages.
# Usage: GH_USER=<username> GH_TOKEN_FILE=<path-to-token-file> bash tools/deploy.sh [reponame]
set -euo pipefail
REPO="${1:-fasal-saathi}"
TOKEN="$(cat "$GH_TOKEN_FILE")"
AUTH="$GH_USER:$TOKEN"

echo "== create repo =="
curl -sf -X POST -u "$AUTH" -H "Accept: application/vnd.github+json" \
  https://api.github.com/user/repos \
  -d "{\"name\":\"$REPO\",\"description\":\"Flood-aware AI crop advisor for Bihar smallholders - PromptWars x Quad Patna\",\"public\":true}" \
  | jq -r '.html_url // .message'

echo "== push =="
git remote remove origin 2>/dev/null || true
git remote add origin "https://$GH_USER:$TOKEN@github.com/$GH_USER/$REPO.git"
git branch -M main
git push -uf origin main
git remote set-url origin "https://github.com/$GH_USER/$REPO.git"

echo "== enable pages =="
curl -sf -X POST -u "$AUTH" -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/$GH_USER/$REPO/pages" \
  -d '{"source":{"branch":"main","path":"/"}}' | jq -r '.html_url // .message' || \
curl -sf -X PUT -u "$AUTH" -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/$GH_USER/$REPO/pages" \
  -d '{"source":{"branch":"main","path":"/"}}' | jq -r '.html_url // .message'

echo "DONE: https://$GH_USER.github.io/$REPO/"
