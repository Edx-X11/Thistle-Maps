#!/bin/sh
# Installs Thistle Maps from this folder, for you alone or (as root) for everyone.
#   ./install.sh            into ~/.local, or /usr/local when you're root
#   ./install.sh --remove   takes it away again. Your places stay.
set -eu
cd "$(dirname "$0")"
if [ "$(id -u)" = 0 ]; then to="${PREFIX:-/usr/local}"; else to="${PREFIX:-$HOME/.local}"; fi
rm -rf "$to/share/thistle-maps"; rm -f "$to/bin/thistle-maps" "$to/share/applications/thistle-maps.desktop" "$to/share/icons/hicolor/scalable/apps/thistle-maps.svg"
if [ "${1:-}" = --remove ]; then echo "Removed."; exit 0; fi
mkdir -p "$to/bin" "$to/share/thistle-maps" "$to/share/applications" "$to/share/icons/hicolor/scalable/apps"
cp thistle-maps "$to/bin/"; chmod 755 "$to/bin/thistle-maps"; cp -R web "$to/share/thistle-maps/"; cp thistle-maps.svg "$to/share/icons/hicolor/scalable/apps/"
sed "s|^Exec=thistle-maps|Exec=$to/bin/thistle-maps|" thistle-maps.desktop > "$to/share/applications/thistle-maps.desktop"
if command -v update-desktop-database >/dev/null 2>&1; then update-desktop-database "$to/share/applications" 2>/dev/null || true; fi
echo "Installed. Look for Thistle Maps in your menu, or run $to/bin/thistle-maps"
