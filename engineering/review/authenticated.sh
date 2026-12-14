#!/usr/bin/env bash
set -Eeuo pipefail
# Explicit owner launch from a trusted, private Codespace on the reviewed PR.
# Uses the six existing repository Codespaces secrets. No duplicate values.
# Managed preview launches use a controller-approved target; manual enrollment is fallback only.
[[ "${CODESPACES:-}" == true ]] || { echo 'Requires a trusted private Codespace' >&2; exit 1; }
[[ -z "$(git status --porcelain)" ]] || { echo 'Clean reviewed worktree required' >&2; exit 1; }
export SKILLOR_REVIEW_AUTH=1
unset SKILLOR_REVIEW_PUBLIC_ONLY
bash engineering/review/build.sh
bash engineering/review/start.sh
echo 'Authenticated review started; complete live acceptance checklist before approval.'
