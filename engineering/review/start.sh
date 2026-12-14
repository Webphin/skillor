#!/usr/bin/env bash
# Native Codespaces hook: never blocks provider startup, never launches an
# unapproved revision, never reads secrets from disk, never keeps compute awake.
set -Eeuo pipefail
umask 077
cd /workspaces/skillor
state=/workspaces/.skillor-review
mkdir -p "$state"
stamp(){ printf '%s %s\n' "$(date -u +%FT%TZ)" "$*" >> "$state/native-resume.log"; }
if [[ ! -s "$state/desired" || ! -s "$state/runtime.sh" ]]; then
 stamp 'awaiting first verified controller activation'
 exit 0
fi
IFS=: read -r expected mode < "$state/desired"
if [[ ! "$expected" =~ ^[0-9a-f]{40}$ || ! "$mode" =~ ^(auth|public-only)$ || "$(git rev-parse HEAD)" != "$expected" || -n "$(git status --porcelain)" ]]; then
 stamp 'refusing unapproved or dirty revision'
 exit 0
fi
if [[ "$mode" == auth ]]; then
 if [[ ! -s "$state/approved-target.json" ]]; then stamp 'approved target absent';exit 0;fi
 mkdir -p "$HOME/.config/skillor-review"
 cp "$state/approved-target.json" "$HOME/.config/skillor-review/approved-target.json"
 chmod 600 "$HOME/.config/skillor-review/approved-target.json"
fi
# The runtime validates credentials and target again before any database write.
# No network polling, interactive prompt or build in the lifecycle hook.
nohup setsid bash "$state/runtime.sh" "$expected" "$mode" >> "$state/native-resume.log" 2>&1 </dev/null &
stamp 'activation delegated'
