#!/bin/sh
# Copies the app's pages to where a build wants them, without what only the website needs.   packaging/web.sh folder
set -eu
mkdir -p "$1"; cp -R "$(dirname "$0")/../web/." "$1/"; rm -f "$1/sw.js" "$1/icons/card.png" "$1/manifest.webmanifest" "$1"/lenses/*.rbis
