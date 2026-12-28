#!/usr/bin/env bash
set -eu
# Run with npm start in another terminal. Use a disposable output directory.
output=${1:-_site/audits}
mkdir -p "$output"
export CHROME_PATH="${CHROME_PATH:-/usr/bin/chromium}"
for route in "" portfolio/ projects/coast/ studio/ contacts/; do
  name=$(basename "${route:-home}")
  for mode in mobile desktop; do
    flags=()
    if [ "$mode" = desktop ]; then flags+=(--preset=desktop); fi
    echo "$name $mode"
    "${LIGHTHOUSE:-lighthouse}" "http://127.0.0.1:4173/monolith/$route" \
      --quiet --only-categories=performance,accessibility,best-practices,seo \
      --chrome-flags="--headless --no-sandbox --disable-dev-shm-usage" \
      "${flags[@]}" --output=json --output-path="$output/$name-$mode.json"
  done
done
