#!/usr/bin/env bash
set -Eeuo pipefail
# Compatibility entry point for operators only. Owner review uses the controller.
cd /workspaces/skillor
state=/workspaces/.skillor-review
[[ -s "$state/desired" && -s "$state/runtime.sh" ]] || { echo 'No verified controller activation';exit 1; }
IFS=: read -r expected mode < "$state/desired"
[[ "$mode" == auth && "$(git rev-parse HEAD)" == "$expected" && -z "$(git status --porcelain)" ]] || { echo 'No approved authenticated revision';exit 1; }
exec bash "$state/runtime.sh" "$expected" "$mode"
