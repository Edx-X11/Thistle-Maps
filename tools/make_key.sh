#!/bin/bash
# Puts Thistle's Android signing key on GitHub for Thistle Maps too, or makes one if you don't have it yet. Runs on a Mac as it comes, and on Linux.
#
# The key stays in a folder on this computer. Nothing is sent anywhere: you paste the values into GitHub yourself.
set -euo pipefail
dir="${1:-$HOME/Documents/Thistle key}"; key="$dir/thistle.p12"; page="https://github.com/Edx-X11/Thistle-Maps/settings/secrets/actions/new"
copy() { if command -v pbcopy >/dev/null; then pbcopy; elif command -v wl-copy >/dev/null; then wl-copy; elif command -v xclip >/dev/null; then xclip -selection clipboard; else echo "No clipboard here. Copy this by hand:" >&2; cat >&2; echo >&2; fi; }
pause() { read -r -p "$1" _ < "${TTY:-/dev/tty}"; }
umask 077; mkdir -p "$dir"
if [ -e "$key" ]; then echo "You already have a key in \"$dir\", so I'm using that one. Making another would lock people out of updates."
else
  password="$(openssl rand -hex 24)"; tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
  printf '[req]\ndistinguished_name=dn\nprompt=no\n[dn]\nCN=Thistle\nO=RBIndustries\n' > "$tmp/c.cnf"
  openssl req -x509 -newkey rsa:4096 -sha256 -days 10950 -nodes -config "$tmp/c.cnf" -keyout "$tmp/k.pem" -out "$tmp/c.pem" 2>/dev/null
  printf '%s' "$password" > "$tmp/pw"
  openssl pkcs12 -export -name thistle -inkey "$tmp/k.pem" -in "$tmp/c.pem" -passout "file:$tmp/pw" -out "$tmp/thistle.p12"
  openssl pkcs12 -in "$tmp/thistle.p12" -passin "file:$tmp/pw" -nokeys >/dev/null 2>&1 || { echo "Something went wrong making the key. Nothing was saved."; exit 1; }
  mv "$tmp/pw" "$dir/password.txt"; mv "$tmp/thistle.p12" "$key"
  echo "Your key is in \"$dir\"."
fi
cat <<T

BACK UP THAT FOLDER, on a USB stick for example. Without it nobody can ever update Thistle or Thistle Maps on a phone again.
Don't send it to anyone, and don't put it in the project.

Now three secrets go on GitHub. For each: paste the name, paste the value, press Add secret.
T
go() { if command -v open >/dev/null; then open "$page"; else echo "   Open $page"; fi; }
go
give() { echo; printf '%s' "$1" | copy; pause "$2. NAME copied ($1). Paste it under Name, then press Enter here. "; printf '%s' "$3" | copy; pause "   VALUE copied. Paste it under Secret, press Add secret, then press Enter here. "; [ "$2" = 3 ] || go; }
give ANDROID_KEYSTORE_BASE64 1 "$(base64 < "$key" | tr -d '\n')"
give ANDROID_KEYSTORE_PASSWORD 2 "$(cat "$dir/password.txt")"
give ANDROID_KEY_ALIAS 3 thistle
printf '' | copy 2>/dev/null
echo; echo "Done, and the clipboard is empty again. Check it: open https://github.com/Edx-X11/Thistle-Maps/actions/workflows/key.yml and press Run workflow."
