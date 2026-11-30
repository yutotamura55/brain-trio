#!/usr/bin/env bash
# Runs a command in the build container. Without a command, runs `npm run check`.
# Usage: scripts/container.sh [command...]
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
image="brain-trio-build:local"

# Rootless Docker and userns-remap translate container UIDs, so --user would not
# keep generated files owned by the host user.
if docker info --format '{{.SecurityOptions}}' | grep -Eq 'rootless|userns'; then
  echo "Docker with rootless mode or userns-remap is not supported; use a daemon without UID remapping." >&2
  exit 1
fi

# The Dockerfile copies nothing, so it is built without a context.
docker build --quiet --tag "$image" - < "$repo_root/Dockerfile" >/dev/null

uid="$(id -u)"
gid="$(id -g)"
cache_volume="brain-trio-build-cache-$uid"
# node_modules lives in its own volume, so the container's Linux packages never
# mix with the host's.
modules_volume="brain-trio-node-modules-$uid"
docker run --rm --user 0 --volume "$cache_volume:/cache" --volume "$modules_volume:/modules" "$image" \
  sh -c "install -d -o $uid -g $gid -m 700 /cache /cache/gradle /cache/home /cache/npm && chown $uid:$gid /modules"

if [ "$#" -eq 0 ]; then
  set -- npm run check
fi

tty_flags=()
if [ -t 0 ] && [ -t 1 ]; then
  tty_flags=(--interactive --tty)
fi

exec docker run --rm "${tty_flags[@]}" \
  --user "$uid:$gid" \
  --volume "$repo_root:/work" \
  --volume "$cache_volume:/cache" \
  --volume "$modules_volume:/work/node_modules" \
  "$image" "$@"
