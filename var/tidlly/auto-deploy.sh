#!/usr/bin/env bash
# Tidlly production auto-deploy. tidlly-auto-deploy.timer runs it every
# 3 minutes on the server (installed at /opt/tidlly/auto-deploy.sh; see
# docs/tidlly/deploy.md).
#
# "Build Tidlly images" tags the app, landing and docs images `production`
# on every merge into main. For each of the three services this pulls that tag
# and, when it points at an image not deployed yet:
#   1. tags the running image `rollback`,
#   2. recreates only that service (--no-deps: postgres, temporal, redis and
#      elasticsearch are never touched),
#   3. waits until it runs the new image and answers (app:
#      /api/instance/settings, the frontend, and every pm2 process online
#      with no restarts over 20 seconds; landing and docs: the home page),
#   4. on success removes older images of that service, keeping `production`
#      and `rollback`; on failure puts `rollback` back and reports to Sentry.
# A build is tried once: one that failed is not deployed again until a newer
# build replaces it. Only ghcr.io/tidlly/tidlly-* tags and untagged images are
# ever removed; volumes never are, and other images (the backup job's
# amazon/aws-cli) stay. Pulls failing for 30 minutes are reported too.
#
# Pause:     touch /opt/tidlly/auto-deploy.paused   (rm it to resume)
# Logs:      journalctl -u tidlly-auto-deploy
# Rehearse:  ONLY=landing REHEARSE_FAILURE=1 ./auto-deploy.sh (the new image
#            counts as unhealthy, so it rolls back and alerts)
# Run it as ubuntu (sudo -u ubuntu), never as root: root-owned state files
# would stop the timer's runs.
set -uo pipefail

DIR=/opt/tidlly
REGISTRY=ghcr.io/tidlly
STATE="$DIR/.auto-deploy"
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-300}"
APP_URL="${APP_URL:-http://127.0.0.1:5100}"
LANDING_URL="${LANDING_URL:-http://127.0.0.1:4300/}"
DOCS_URL="${DOCS_URL:-http://127.0.0.1:4400/}"
ONLY="${ONLY:-}"
REHEARSE_FAILURE="${REHEARSE_FAILURE:-}"

log() { echo "$*"; }

# One error event in the backend's Sentry project (its DSN is in app.env);
# without a DSN the journal is the only record.
alert() {
  local dsn key host project body
  dsn=$(grep -E '^SENTRY_DSN=' "$DIR/app.env" 2>/dev/null | head -1 | cut -d= -f2- | tr -d '"'"'"'')
  log "ALERT: $1"
  [[ "$dsn" =~ ^https://([^@]+)@([^/]+)/([0-9]+)$ ]] || return 0
  key=${BASH_REMATCH[1]} host=${BASH_REMATCH[2]} project=${BASH_REMATCH[3]}
  body=$(python3 -c 'import json,sys; print(json.dumps({"message": sys.argv[1], "level": "error", "logger": "auto-deploy", "platform": "other", "environment": "production", "server_name": "tidlly-prod", "tags": {"service": "auto-deploy"}}))' "$1")
  curl -fsS --max-time 10 -o /dev/null "https://$host/api/$project/store/" \
    -H 'Content-Type: application/json' \
    -H "X-Sentry-Auth: Sentry sentry_version=7, sentry_key=$key, sentry_client=tidlly-auto-deploy/1.0" \
    --data "$body" || log "could not reach Sentry"
}

cd "$DIR" || exit 1
if ! mkdir -p "$STATE" || ! exec 9>"$STATE/lock"; then
  alert "auto-deploy can't write $STATE (owned by root after a sudo run?): deploys are stopped"
  exit 1
fi
flock -n 9
case $? in
  0) ;;
  1) exit 0 ;; # a run is still going
  *) alert "auto-deploy can't lock $STATE/lock: deploys are stopped"; exit 1 ;;
esac
if [ -f "$DIR/auto-deploy.paused" ]; then
  exit 0
fi

# Recreates one service from a tag (production or rollback)
up() { # service tag
  TIDLLY_TAG="$2" TIDLLY_LANDING_TAG="$2" TIDLLY_DOCS_TAG="$2" docker compose up -d --no-deps "$1"
}

# "<restarts>" when every pm2 process is online, else nothing
pm2_restarts() {
  docker exec tidlly-app-1 pm2 jlist 2>/dev/null | python3 -c '
import json, sys
procs = json.load(sys.stdin)
if procs and all(p["pm2_env"]["status"] == "online" for p in procs):
    print(sum(p["pm2_env"]["restart_time"] for p in procs))
' 2>/dev/null
}

healthy() { # service container image-id
  local deadline=$((SECONDS + HEALTH_TIMEOUT)) before after
  while [ "$SECONDS" -lt "$deadline" ]; do
    sleep 10
    [ "$(docker inspect -f '{{.Image}}' "$2" 2>/dev/null)" = "$3" ] || continue
    [ "$(docker inspect -f '{{.State.Running}}' "$2" 2>/dev/null)" = true ] || continue
    if [ "$1" = app ]; then
      curl -fsS -o /dev/null --max-time 5 "$APP_URL/api/instance/settings" || continue
      curl -fsS -o /dev/null --max-time 5 "$APP_URL/" || continue
      # a worker that crashes a few seconds after starting still reads
      # "online" once: it must stay up without restarting
      before=$(pm2_restarts)
      [ -n "$before" ] || continue
      sleep 20
      after=$(pm2_restarts)
      [ "$before" = "$after" ] || continue
    elif [ "$1" = docs ]; then
      curl -fsS -o /dev/null --max-time 5 "$DOCS_URL" || continue
    else
      curl -fsS -o /dev/null --max-time 5 "$LANDING_URL" || continue
    fi
    return 0
  done
  return 1
}

# Older images of one service: every tag but production and rollback (a tag
# a container still runs only loses the tag), then untagged layers.
prune() { # image
  docker images "$1" --format '{{.Repository}}:{{.Tag}}' \
    | grep -vE ':(production|rollback|<none>)$' \
    | while read -r ref; do docker rmi "$ref" >/dev/null 2>&1 || true; done
  docker image prune -f >/dev/null 2>&1 || true
}

# Pull failures: "not found" (no production build yet) is expected; anything
# else (GHCR down, disk full, a stale ghcr.io login) is logged every run and
# reported once it has lasted 30 minutes.
pull() { # image service
  local out since
  if out=$(docker pull -q "$1:production" 2>&1); then
    rm -f "$STATE/$2.pull-failing"
    return 0
  fi
  if grep -qiE 'not found|manifest unknown' <<<"$out"; then
    return 1
  fi
  log "$2: pull failed: $out"
  [ -f "$STATE/$2.pull-failing" ] || date +%s >"$STATE/$2.pull-failing"
  since=$(cat "$STATE/$2.pull-failing")
  if [ $(($(date +%s) - since)) -ge 1800 ] && [ ! -f "$STATE/$2.pull-reported" ]; then
    alert "$2: pulling $1:production has failed for 30 minutes: $out"
    touch "$STATE/$2.pull-reported"
  fi
  return 1
}

deploy() { # service container image
  local service=$1 container=$2 image="$REGISTRY/$3" new running tried
  # untagged leftovers of earlier deploys (also after failed ones)
  docker image prune -f >/dev/null 2>&1 || true
  pull "$image" "$service" || return 0
  rm -f "$STATE/$service.pull-reported"
  new=$(docker image inspect -f '{{.Id}}' "$image:production") || return 0
  running=$(docker inspect -f '{{.Image}}' "$container" 2>/dev/null || true)
  tried=$(cat "$STATE/$service" 2>/dev/null || true)
  if [ "$new" = "$running" ] || [ "$new" = "$tried" ]; then
    echo "$new" >"$STATE/$service"
    return 0
  fi
  local version
  version=$(docker image inspect -f '{{index .Config.Labels "tidlly.version"}}' "$new" 2>/dev/null || true)
  log "$service: deploying ${version:-$new}"
  echo "$new" >"$STATE/$service" # tried once, whatever happens next
  if [ -n "$running" ] && ! docker tag "$running" "$image:rollback"; then
    alert "$service: could not keep the running image as rollback, ${version:-$new} not deployed"
    return 1
  fi
  if [ -n "$REHEARSE_FAILURE" ]; then
    log "$service: REHEARSE_FAILURE set, treating ${version:-$new} as unhealthy"
  fi
  if up "$service" production && [ -z "$REHEARSE_FAILURE" ] && healthy "$service" "$container" "$new"; then
    log "$service: ${version:-$new} is live"
    prune "$image"
    return 0
  fi
  if [ -z "$running" ]; then
    alert "$service: ${version:-$new} did not come up and there is nothing to roll back to"
    return 1
  fi
  log "$service: ${version:-$new} did not come up in ${HEALTH_TIMEOUT}s, rolling back"
  if up "$service" rollback && healthy "$service" "$container" "$running"; then
    alert "$service: ${version:-$new} did not come up, rolled back to the previous image (production is NOT on the latest merge)"
  else
    alert "$service: ${version:-$new} did not come up and the rollback did not either: $service is DOWN"
  fi
  docker image prune -f >/dev/null 2>&1 || true
  return 1
}

status=0
if [ -z "$ONLY" ] || [ "$ONLY" = app ]; then
  deploy app tidlly-app-1 tidlly-app || status=1
fi
if [ -z "$ONLY" ] || [ "$ONLY" = landing ]; then
  deploy landing tidlly-landing-1 tidlly-landing || status=1
fi
if [ -z "$ONLY" ] || [ "$ONLY" = docs ]; then
  deploy docs tidlly-docs-1 tidlly-docs || status=1
fi
exit "$status"
