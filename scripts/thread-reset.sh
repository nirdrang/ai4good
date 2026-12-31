#!/usr/bin/env bash
{
set -uo pipefail
stop() { printf 'STOP: %s\n' "$*"; exit 1; }

root="$(git rev-parse --show-toplevel)" || stop "this folder is not in a git checkout; run it from the project's main checkout"
cd "$root" || stop "cannot open $root"
[ "$(git rev-parse --path-format=absolute --git-dir)" = "$(git rev-parse --path-format=absolute --git-common-dir)" ] ||
  stop "$root is a linked worktree; run this from the main checkout"
branch="$(git symbolic-ref --short -q HEAD)" || stop "no branch is checked out; check out the thread's claude/ branch"
case "$branch" in claude/*) ;; *) stop "branch $branch does not start with claude/; check out the thread's branch" ;; esac

dirty="$(git status --porcelain --untracked-files=normal -- . ':!supabase/functions/.ca-bundle.crt')" || stop "git status failed; see its message above"
[ -z "$dirty" ] || stop "there is uncommitted work; commit it or move it away:"$'\n'"$dirty"

echo "reset: reading $branch and main from GitHub"
shallow=()
[ "$(git rev-parse --is-shallow-repository)" = false ] || shallow=(--unshallow)
git fetch --quiet "${shallow[@]}" origin +refs/heads/main:refs/remotes/origin/main || stop "could not fetch main from origin; see git's message above"
main="$(git rev-parse refs/remotes/origin/main)"
tips=("$(git rev-parse HEAD)")
remote_tip=""
git ls-remote --exit-code origin "refs/heads/$branch" > /dev/null
case $? in
  0)
    git fetch --quiet origin "+refs/heads/$branch:refs/remotes/origin/$branch" || stop "could not fetch $branch from origin; see git's message above"
    remote_tip="$(git rev-parse "refs/remotes/origin/$branch")"
    tips+=("$remote_tip") ;;
  2) ;;
  *) stop "could not look up $branch on origin; see git's message above" ;;
esac

repo="$(git remote get-url origin | sed -E 's#/*$##; s#\.git$##; s#^.*[/:]([^/]+/[^/]+)$#\1#')"
pulls="$(gh api "repos/$repo/pulls?state=all&head=${repo%/*}:$branch&per_page=100" \
  --jq '.[] | "\(.number) \(if .merged_at and .base.ref == "main" then "merged" else .state end)"')" ||
  stop "could not read the pull requests of $branch from GitHub; check that gh works here"
landed=("$main")
while read -r number state; do
  case "$state" in
    open) stop "pull request $number of $branch is still open; merge or close it first" ;;
    merged)
      git fetch --quiet origin "refs/pull/$number/head" || stop "could not fetch the commits of merged pull request $number; see git's message above"
      landed+=("$(git rev-parse FETCH_HEAD)") ;;
  esac
done <<< "$pulls"
unlanded="$(git log --oneline "${tips[@]}" --not "${landed[@]}")" || stop "could not compare $branch with main; see git's message above"
[ -z "$unlanded" ] || stop "these commits of $branch are not in main or in a merged pull request:"$'\n'"$unlanded"

echo "reset: moving $branch to main"
kept_prefix="kept/${branch//\//-}-"
for old in "${tips[@]}"; do
  git merge-base --is-ancestor "$old" "$main" && continue
  kept="$kept_prefix$(git rev-parse --short "$old")"
  [ "$(git rev-parse -q --verify "refs/heads/$kept")" = "$old" ] || git branch "$kept" "$old" || stop "could not keep the old commits as $kept; see git's message above"
done
refused="$(git checkout --quiet --no-overwrite-ignore -B "$branch" "$main" 2>&1)" ||
  stop "git could not move $branch to main; move away any local files it names:"$'\n'"$refused"

echo "reset: updating pstack"
claude plugin marketplace update open-pstack || stop "could not refresh the open-pstack marketplace; see claude's message above"
claude plugin update pstack@open-pstack --scope user || stop "could not update pstack; see claude's message above"
plugins="$HOME/.claude/plugins"
installed="$(jq -er '.plugins["pstack@open-pstack"][] | select(.scope == "user").version' "$plugins/installed_plugins.json")" || stop "could not read the installed pstack version from $plugins/installed_plugins.json"
loaded=""
pid=$$
while [ -z "$loaded" ] && [ "${pid:-0}" -gt 0 ]; do
  read -ra stat <<< "$(sed 's/^.*) //' "/proc/$pid/stat")"
  loaded="$(grep -ls "\"procStart\":\"${stat[19]}\"" "$plugins"/cache/open-pstack/pstack/*/.in_use/"$pid" | sed -E 's#^.*/([^/]+)/\.in_use/[0-9]+$#\1#')"
  pid="${stat[1]}"
done
if [ "$loaded" != "$installed" ]; then
  [[ "$loaded" != *$'\n'* ]] || loaded="an unknown version: its process is listed under ${loaded//$'\n'/ and }"
  echo "RESTART NEEDED: pstack $installed is installed, but this session loaded ${loaded:-unknown}"
  exit 3
fi

bun install --frozen-lockfile || stop "bun install failed; see its message above"

docker info > /dev/null 2>&1 || setsid -f nohup sudo -n dockerd > /tmp/dockerd.log 2>&1 < /dev/null
for _ in $(seq 1 30); do docker info > /dev/null 2>&1 && break; sleep 2; done
docker info > /dev/null 2>&1 || stop "docker did not start; look at /tmp/dockerd.log"

echo "reset: rebuilding the database"
old_server='supabase functions serve'
pkill -f "$old_server"
for _ in $(seq 1 20); do pgrep -f "$old_server" > /dev/null || break; sleep 1; done
! pgrep -f "$old_server" > /dev/null || stop "an old functions server is still running and would remove the new one: $(pgrep -f "$old_server" | tr '\n' ' ')"
bunx supabase stop --no-backup || stop "the old database did not stop; see the message above"

env_file=supabase/functions/.env
new_env="$HOME/.ai4good-new-functions.env"
previous_env="$HOME/.ai4good-previous-functions.env"
ca_copy="$root/supabase/functions/.ca-bundle.crt"
if [ -f "$HOME/.ccr/ca-bundle.crt" ]; then
  cp "$HOME/.ccr/ca-bundle.crt" "$ca_copy" || stop "could not copy the CA bundle to $ca_copy"
fi
(
  umask 077
  {
    bash scripts/functions-env.sh &&
      printf '%s\n' LINEAR_WEBHOOK_SECRET=local-reset GITHUB_API_URL=http://host.docker.internal:44331 &&
      if [ -f "$HOME/.ccr/ca-bundle.crt" ]; then
        printf '%s\n' "DENO_CERT=$ca_copy" "SSL_CERT_FILE=$ca_copy" DENO_TLS_CA_STORE=mozilla,system
      fi
  } > "$new_env"
) || stop "could not write the functions settings to $new_env"
if [ -f "$env_file" ] && ! cmp -s "$new_env" "$env_file"; then
  chmod 600 "$env_file" && mv --backup=numbered "$env_file" "$previous_env" || stop "could not move $env_file to $previous_env"
fi
previous_local="$HOME/.ai4good-previous.env.local"
if [ -f .env.local ]; then
  chmod 600 .env.local && mv --backup=numbered .env.local "$previous_local" || stop "could not move .env.local to $previous_local"
fi
mv "$new_env" "$env_file" || stop "could not write $env_file"

bun run db:start > /tmp/thread-reset-db.log 2>&1 ||
  stop "the database did not start; the end of /tmp/thread-reset-db.log:"$'\n'"$(tail -n 20 /tmp/thread-reset-db.log)"

project="$(sed -n 's/^project_id = "\(.*\)"$/\1/p' supabase/config.toml)"
expected="$(basename -a supabase/migrations/*.sql | cut -d_ -f1 | LC_ALL=C sort)"
applied="$(docker exec "supabase_db_$project" psql -U postgres -At -c 'select version from supabase_migrations.schema_migrations' | LC_ALL=C sort)" ||
  stop "could not read the applied migrations; look at /tmp/thread-reset-db.log"
[ "$applied" = "$expected" ] ||
  stop "the database does not hold exactly the migrations in supabase/migrations (< missing, > extra):"$'\n'"$(diff <(echo "$expected") <(echo "$applied"))"

for _ in $(seq 1 15); do
  answer="$(curl -s --noproxy 127.0.0.1 --max-time 20 -o /dev/null -w '%{http_code}' -X POST \
    -H 'content-type: application/json' -d '{}' http://127.0.0.1:44321/functions/v1/coordinator-linear-hook)"
  case "$answer" in [1-4]??) break ;; esac
  sleep 2
done
case "$answer" in [1-4]??) ;; *) stop "the edge functions do not answer (HTTP $answer); look at docker logs supabase_edge_runtime_$project" ;; esac

signed_in() { if timeout 30 "$@" > /dev/null 2>&1 < /dev/null; then echo stored; else echo "NOT signed in"; fi; }
echo
echo "Branch: $branch is at main, $(git log -1 --format='%h %s')"
git for-each-ref --format='Old commits kept on: %(refname:short)' "refs/heads/$kept_prefix*"
if [ -n "$remote_tip" ] && ! git merge-base --is-ancestor "$remote_tip" "$main"; then
  echo "First push: needs git push --force-with-lease, because origin still has the old commits"
fi
echo "pstack: $installed"
echo "Database: $(wc -l <<< "$expected") migrations applied, edge functions answer"
[ ! -f "$previous_env" ] || echo "Previous functions settings: $previous_env"
[ ! -f "$previous_local" ] || echo "Previous .env.local: $previous_local"
echo "Codex sign-in: $(signed_in codex login status)"
echo "Gemini sign-in: $(signed_in agy login --status)"
git worktree list --porcelain | sed -n 's/^worktree //p' | tail -n +2 | while read -r tree; do
  [ -d "$tree" ] || { echo "Worktree: $tree, folder is missing"; continue; }
  echo "Worktree: $tree, branch $(git -C "$tree" symbolic-ref --short -q HEAD || echo none), $(git -C "$tree" status --porcelain --untracked-files=normal | wc -l) uncommitted files, $(git -C "$tree" rev-list HEAD --not --remotes=origin "${landed[@]}" | wc -l) commits not on GitHub"
done
echo "Stashes: $(git stash list | wc -l)"
echo "Free disk: $(df -h --output=avail . | tail -n 1 | tr -d ' ')"
[ ! -d .claude/worktrees ] || echo "Size of .claude/worktrees: $(du -sh .claude/worktrees | cut -f1)"
echo "CLEAN SLATE READY"
exit
}
