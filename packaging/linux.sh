#!/bin/sh
# Builds everything for Linux on this machine's processor: .deb, .rpm, Arch, AppImage and a .tar.gz. Needs a C compiler and WebKitGTK 4.1's headers.
set -eu
cd "$(dirname "$0")/.."; export VERSION="$(cat VERSION)"; out="$PWD/dist"; mkdir -p "$out" build/linux
case "$(uname -m)" in x86_64) a=amd64; m=x86_64 ;; aarch64|arm64) a=arm64; m=aarch64 ;; esac; export ARCH=$a
make -B BUILD=build/linux; rm -rf build/linux/web; sh packaging/web.sh build/linux/web
need=$(objdump -T build/linux/thistle-maps | grep -o 'GLIBC_[0-9.]*' | sort -Vu | tail -1); echo "Needs $need"; [ "$(printf '%s\nGLIBC_2.35\n' "$need" | sort -V | tail -1)" = GLIBC_2.35 ] || { echo "That's too new for Ubuntu 22.04"; exit 1; }
command -v nfpm >/dev/null || go install github.com/goreleaser/nfpm/v2/cmd/nfpm@v2.43.0; PATH="$PATH:$(go env GOPATH)/bin"
for p in deb rpm archlinux; do nfpm package -f packaging/nfpm.yaml -p $p -t "$out/"; done
n="thistle-maps-$VERSION-linux-$a"; t="build/tar/$n"; rm -rf "$t"; mkdir -p "$t"; cp -R build/linux/thistle-maps build/linux/web packaging/thistle-maps.desktop packaging/thistle-maps.svg packaging/install.sh LICENSE "$t/"; tar -C build/tar -czf "$out/$n.tar.gz" "$n"
# AppImage. It uses the system's own WebKit, as the packages do
d=build/linux/AppDir; rm -rf $d; mkdir -p $d/usr/bin $d/usr/share/metainfo $d/usr/share/applications $d/usr/share/thistle-maps
cp build/linux/thistle-maps $d/usr/bin/; cp -R build/linux/web $d/usr/share/thistle-maps/; cp packaging/thistle-maps.desktop packaging/thistle-maps.svg $d/; cp packaging/thistle-maps.desktop $d/usr/share/applications/; cp packaging/icons/256.png $d/.DirIcon; cp packaging/xyz.etworks.thistle.maps.metainfo.xml $d/usr/share/metainfo/thistle-maps.appdata.xml
printf '#!/bin/sh\nexec "$(dirname "$(readlink -f "$0")")/usr/bin/thistle-maps" "$@"\n' > $d/AppRun; chmod +x $d/AppRun
k=build/appimagetool; [ -x $k ] || { curl -fsSL --retry 3 -o $k "https://github.com/AppImage/appimagetool/releases/download/continuous/appimagetool-$m.AppImage"; chmod +x $k; }
ARCH=$m $k --appimage-extract-and-run -n $d "$out/thistle-maps-$VERSION-$m.AppImage"; ls -l "$out"
