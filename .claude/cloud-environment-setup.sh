#!/usr/bin/env bash
# ai4good - cloud environment SETUP SCRIPT
#
# The cloud-runner environment's stored setup script only runs this file from the clone
# (founder 2026-12-09), so a change here reaches the next fresh container with no paste:
#
#   script=ai4good/.claude/cloud-environment-setup.sh
#   if [ ! -f "$script" ]; then
#     echo "$script not found: the ai4good clone is missing or the file moved" >&2
#     exit 1
#   fi
#   bash "$script"
#
# It runs in every freshly built container, after the clone and before Claude Code launches,
# from the folder that holds the checkouts. A resumed container skips it.
#
# ---------------------------------------------------------------------------------------
# TWO CONFIGURATION SURFACES, AND THEY DO NOT OVERLAP.
#
# A setup script runs BEFORE Claude Code launches. The environment's variables are copied
# into the SESSION - "into ordinary environment variables that any command Claude runs can
# read" - and this script is not one of those commands. It cannot see them, and its own
# exports die with it, because the snapshot keeps the filesystem and not the environment.
# So each surface carries exactly what reads it, and nothing else:
#
#   THIS SCRIPT defines:         no values (nothing needs to be here)
#   THE VARIABLES BOX carries:   CLAUDE_CODE_PROMPT_CACHE_TTL=1h (founder 2026-09-05), so the
#                                lead runs on the one-hour prompt cache. Subagents keep the
#                                five-minute default: the one-hour write price costs them
#                                more than the rare long pause saves (measured 2026-09-05).
#
# Neither surface is a secrets store - the documentation is explicit that both "live in
# the environment configuration, where anyone who uses the environment can read them".
#
# ---------------------------------------------------------------------------------------
#
# WHAT THE SNAPSHOT KEEPS (so later sessions get it free):
#   - the codex and agy CLIs, and PowerShell
#   - the pstack plugin and its marketplace clone, in the home folder
#   - the docker ulimit shim at /usr/local/bin/docker
#   - all 12 Supabase images, about 8.4 GB
#
# WHAT IT CANNOT KEEP - a snapshot holds files, never running processes:
#   - the docker daemon. The SessionStart hook starts it every session.
#   - any container. The session starts the one stack with `bun run db:start`; the harness
#     starts nothing and refuses when the stack is absent.
#   - the codex ChatGPT login. That is OAuth, it can rotate, and the snapshot is readable
#     by anyone using this environment. Run `codex login --device-auth` per fresh VM; the
#     SessionStart banner says when it is needed.
#   - anything derived from the REPOSITORY - node_modules. Cloud sessions start from a
#     fresh clone, so project setup belongs to the SessionStart hook, which runs inside
#     the session with the tree present. The hook already installs node_modules when they
#     are missing. The one database is started inside a session with `bun run db:start`.

set -euo pipefail

# --- 1. the agent CLIs -------------------------------------------------------------
npm install -g @openai/codex

# The Antigravity CLI (`agy`). The installer puts the binary in ~/.local/bin, which is not on
# a session's PATH; the symlink puts it there without touching shell profiles, and agy's own
# updater keeps replacing the file the link points at. The installer takes no flag but --dir:
# the --skip-path the vendor's page documents is refused as an unknown parameter (read in the
# script 2026-11-21). The SessionStart hook updates both CLIs every session, since this
# snapshot goes stale.
curl -fsSL https://antigravity.google/cli/install.sh | bash
test -x "$HOME/.local/bin/agy"
ln -sf "$HOME/.local/bin/agy" /usr/local/bin/agy
agy --version

# The pstack plugin, from the open-pstack marketplace the tracked .claude/settings.json
# names. Claude Code is meant to install it at session start from that source. On
# 2026-09-05 a whole day of sessions and VM restarts never produced the clone, so every
# pstack skill was absent and the banner said so each time. The claude CLI installs it
# here, into the home folder the snapshot keeps, so every session has it from its first
# start. Both commands run unattended; measured on 2026-09-05. The test fails loudly here
# if the install did not register, instead of every pstack skill being missing later.
claude plugin marketplace add ericlitman/open-pstack
claude plugin install pstack@open-pstack
claude plugin list | grep -q pstack@open-pstack

# The start-of-session hook. Cloud sessions start in /home/user, the folder above the clone,
# and Claude Code reads .claude/settings.json only from the folder a session starts in, so a
# hook in the repository's settings never runs (seen 2026-11-21). Settings in the home folder
# are read wherever a session starts, and the snapshot keeps them.
user_settings="$HOME/.claude/settings.json"
[ -f "$user_settings" ] || echo '{}' > "$user_settings"
jq '.hooks.SessionStart = ([.hooks.SessionStart[]? | select(tostring | contains("session-start-banner") | not)]
  + [{hooks: [{type: "command", command: "cd /home/user/ai4good && CLAUDE_PROJECT_DIR=/home/user/ai4good .claude/hooks/session-start-banner.sh"}]}])' \
  "$user_settings" > "$user_settings.new"
mv "$user_settings.new" "$user_settings"

jq '.extraKnownMarketplaces["ai4good-local"].source = {source: "directory", path: "/home/user/ai4good/loop/work"}
  | .enabledPlugins["self-compact-gate@ai4good-local"] = true' \
  "$user_settings" > "$user_settings.new"
mv "$user_settings.new" "$user_settings"
# The settings only switch the plugin on. Like pstack, it must also be registered and installed,
# or no session loads it (seen 2026-11-28). The check keeps a missing clone from failing setup.
if [ -d /home/user/ai4good/loop/work/self-compact-gate ]; then
  claude plugin marketplace add /home/user/ai4good/loop/work
  claude plugin install self-compact-gate@ai4good-local
fi

# --- 2. PowerShell -----------------------------------------------------------------
# The /controller, /doc-sync and /ui-design skills run PowerShell scripts under loop/, and
# PowerShell 7 runs them on Linux. The binary here is `pwsh`, not `powershell`.
curl -sS -o /tmp/packages-microsoft-prod.deb \
  https://packages.microsoft.com/config/ubuntu/24.04/packages-microsoft-prod.deb
dpkg -i /tmp/packages-microsoft-prod.deb
apt-get update -qq
apt-get install -y -qq powershell

# --- 3. the docker ulimit shim -----------------------------------------------------
# `supabase start` launches edge-runtime with an explicit --ulimit nofile=65536:65536.
# This VM's nofile hard limit is 20000 and CAP_SYS_RESOURCE is masked, so runc refuses:
# "error setting rlimit type 7: operation not permitted". No daemon setting overrides an
# explicit per-container --ulimit, so the fix sits between the caller and the daemon.
#
# /usr/local/bin resolves ahead of /usr/bin on PATH, so this shim is found first. It
# reads the real hard limit at call time rather than hardcoding one. Being a file, it is
# in the snapshot and works in every later session with no session-time setup.
cat > /usr/local/bin/docker <<'SHIM'
#!/bin/bash
hard=$(ulimit -Hn)
args=()
for a in "$@"; do
  case "$a" in
    nofile=*)
      req_soft="${a#nofile=}"; req_soft="${req_soft%%:*}"
      req_hard="${a##*:}"
      soft=$(( req_soft < hard ? req_soft : hard ))
      hrd=$(( req_hard < hard ? req_hard : hard ))
      a="nofile=${soft}:${hrd}"
      ;;
  esac
  args+=("$a")
done
exec /usr/bin/docker "${args[@]}"
SHIM
chmod +x /usr/local/bin/docker

# --- 4. the docker daemon ----------------------------------------------------------
# setsid, nohup and disown are all required: dockerd does not daemonize itself in this
# image, so a plain background job dies with the shell that started it. That was
# measured - the daemon answered for a few seconds, then went away with its parent.
setsid nohup sudo -n dockerd >/var/log/dockerd-setup.log 2>&1 </dev/null &
disown
until docker info >/dev/null 2>&1; do sleep 1; done

# --- 5. the dependency cache, and the project's EXACT Supabase CLI -----------------
# THE LOCKFILE IS THE SINGLE SOURCE OF TRUTH, AND IT IS FETCHED, NOT COPIED.
#
# An earlier draft hardcoded twelve image tags here. That was a second source of truth
# with nothing to check it, and it was already wrong: `npm install -g supabase` resolves
# the CARET in package.json ("^2.110.0") to whatever is newest - 2.115.0 today - while the
# project runs what bun.lock pins, which is 2.110.0. Measured across those five minor
# versions, NINE of the twelve image tags changed. A version-mismatched cache is not
# slightly stale, it is about five percent useful by size, and it still occupies the
# snapshot.
#
# So take the versions from the lockfile itself. The repository is public and
# raw.githubusercontent.com is on the default Trusted allowlist, so two files are enough -
# no clone, no checkout, no repository in this script's working directory. Nothing here
# names a version, so nothing here can drift: bump the lockfile and the next snapshot
# rebuild follows it.
#
# THIS ALSO WARMS BUN'S GLOBAL CACHE at ~/.bun/install/cache, which is ordinary files and
# therefore lands in the snapshot. Every session's own `bun install` then resolves from
# disk instead of the network, for the whole dependency tree and not only Supabase.
REPO_RAW='https://raw.githubusercontent.com/nirdrang/ai4good/main'
PIN_DIR=/tmp/ai4good-pin
rm -rf "$PIN_DIR"
mkdir -p "$PIN_DIR"
cd "$PIN_DIR"

# -f so a 404 is an ERROR, not an error page written to disk. If this repository ever
# stops being public these fetches fail, and failing loudly here is right: the alternative
# is an environment that silently caches nothing and is discovered weeks later.
curl -fsS -O "$REPO_RAW/package.json"
curl -fsS -O "$REPO_RAW/bun.lock"

bun install --frozen-lockfile

# --- 6. the Supabase images, chosen by that exact CLI ------------------------------
# `supabase init` writes a throwaway default project; the CLI then pulls its own images.
# Which images those are is the CLI's business, not ours - that is the entire point.
#
# `start` is expected to FAIL. A default project's analytics and storage containers do not
# reach a healthy state here, and the CLI rolls its containers back. That is fine: the
# images are pulled before the health stage, and images are all this step wants.
bunx supabase init --force
bunx supabase start || true
bunx supabase stop --no-backup || true

# --- 7. leave the snapshot with images and no containers ---------------------------
# Containers do not survive the snapshot, but their DEFINITIONS do, and every Supabase
# container carries `restart: unless-stopped`. Left in place they turn each session's
# first `docker info` into a stampede: 34 containers across three stacks were measured
# restarting on one daemon start, which looked exactly like a hung daemon.
#
# Images are NOT touched. They are what this script exists to cache.
docker rm -f $(docker ps -aq) 2>/dev/null || true
docker network prune -f >/dev/null 2>&1 || true
docker volume rm $(docker volume ls -q) 2>/dev/null || true
cd /
rm -rf "$PIN_DIR"

echo "setup complete"
echo "  supabase images cached: $(docker images --format '{{.Repository}}' | grep -c supabase)"
echo "  bun package cache:      $(du -sh ~/.bun/install/cache 2>/dev/null | cut -f1)"
echo ""
echo "the database is not started here - inside a session, run once: bun run db:start"
