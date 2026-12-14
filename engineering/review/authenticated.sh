#!/usr/bin/env bash
set -Eeuo pipefail
# Explicit owner launch from a trusted, private Codespace on the reviewed PR.
# Required non-secret independent reference values: SKILLOR_REVIEW_CLIENT_ID,
# SKILLOR_REVIEW_DB_HOST. Credentials come from repository Codespaces secrets.
[[ "${CODESPACES:-}" == true ]] || { echo 'Requires a trusted private Codespace' >&2; exit 1; }
[[ -z "$(git status --porcelain)" ]] || { echo 'Clean reviewed worktree required' >&2; exit 1; }
export SKILLOR_REVIEW_AUTH=1
unset SKILLOR_REVIEW_PUBLIC_ONLY
bash engineering/review/build.sh
bash engineering/review/start.sh
echo 'Authenticated review started; complete live acceptance checklist before approval.'
