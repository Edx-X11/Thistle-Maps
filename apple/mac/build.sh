#!/bin/sh
# Builds "Thistle Maps.app" for Apple silicon and Intel in one, and a .dmg. Needs Xcode's command line tools.   apple/mac/build.sh [output folder]
set -eu
cd "$(dirname "$0")/../.."; out="${1:-dist}"; v="$(cat VERSION)"; app="build/mac/Thistle Maps.app"; m="$app/Contents/MacOS"; r="$app/Contents/Resources"; min=14.0
rm -rf build/mac; mkdir -p "$m" "$r" "$out"
for t in arm64 x86_64; do swiftc -O -swift-version 5 -target $t-apple-macos$min apple/shared/Page.swift apple/mac/main.swift -o build/mac/$t; done
lipo -create build/mac/arm64 build/mac/x86_64 -output "$m/ThistleMaps"; lipo -info "$m/ThistleMaps"
sh packaging/web.sh "$r/web"; sed "s/VERSION/$v/g; s/MINIMUM/$min/" apple/mac/Info.plist > "$app/Contents/Info.plist"
i=build/mac/i.iconset; mkdir $i; for s in 16 32 128 256 512; do sips -z $s $s packaging/icons/1024.png --out $i/icon_${s}x$s.png >/dev/null; d=$((s * 2)); sips -z $d $d packaging/icons/1024.png --out $i/icon_${s}x$s@2x.png >/dev/null; done; iconutil -c icns $i -o "$r/thistle-maps.icns"
codesign --force --sign - "$app"; codesign --verify --deep --strict "$app"
mkdir build/mac/dmg; cp -R "$app" build/mac/dmg/; ln -s /Applications build/mac/dmg/Applications
for try in 1 2 3; do hdiutil create -volname "Thistle Maps" -srcfolder build/mac/dmg -ov -format UDZO "$out/thistle-maps-$v-macos.dmg" && break; [ $try = 3 ] && exit 1; sleep 5; done
