#!/usr/bin/env bash
# Unpack the installed Steam client into E:\unpackedExedra\<version> (replaces the manual Senbei run + move).
# Cowork VM: bash scripts/ai/unpack_version.sh   (needs the Steam folder connected: $HOME/mnt/MadokaExedra)
#
# - version = the "x.y.z" string in MadokaExedra_Data/globalgamemanagers (Unity bundleVersion; 3.19.1 confirmed)
# - Senbei: E:\unpackedExedra\tools\senbei-linux, a Linux build of E:\Senbei-1.0.1 (cargo build --release in the
#   cloud container, glibc <= 2.34; output byte-identical to the Windows senbei.exe). It is run per file, ~6 s total.
# - also copies global-metadata.dat into the version folder, so the next version can diff metadata directly.
# Prints NEW <ver>, SAME <ver> (folder already holds identical files), BUSY (Steam still writing) or exits 1.
set -euo pipefail
# Temp files go to /tmp, not $HOME: the VM's /sessions disk is a fixed ~10 GB shared by every past session and runs full
# ("No space left on device" -> Senbei writes nothing); /tmp is on / and is wiped when the VM restarts (2026-12-01).
export TMPDIR=/tmp
STEAM=${STEAM:-$HOME/mnt/MadokaExedra}
UNP=${UNP:-$HOME/mnt/unpackedExedra}
[ -d "$STEAM/MadokaExedra_Data" ] || { echo "Steam folder not connected: $STEAM (E:\\SteamLibrary\\steamapps\\common\\MadokaExedra)"; exit 1; }
# Steam may still be writing the update: wait until GameAssembly.dll and globalgamemanagers are 15+ min old.
for f in GameAssembly.dll MadokaExedra_Data/globalgamemanagers; do
  age=$(( $(date +%s) - $(date -r "$STEAM/$f" +%s) ))
  [ "$age" -ge 900 ] || { echo "BUSY $f was written ${age}s ago (Steam still updating?) - try again later"; exit 0; }
done
VER=$(python3 -c "import re,sys; d=open(sys.argv[1],'rb').read(); m=[x.decode() for x in re.findall(rb'(?<![0-9.])([0-9]{1,2}\.[0-9]{1,3}\.[0-9]{1,3})(?![0-9.])', d) if not x.startswith(b'20')]; print(m[0] if m else '')" "$STEAM/MadokaExedra_Data/globalgamemanagers")
[ -n "$VER" ] || { echo "could not read the version from globalgamemanagers"; exit 1; }
TMP=$(mktemp -d /tmp/exedra_unpack.XXXXXX)
trap 'rm -rf "$TMP"' EXIT   # ~140 MB of unpacked dlls per run; the VM session disk is small and shared
BIN="$TMP/senbei-linux"   # not a fixed /tmp name: a copy left by another session's user can't be overwritten (3.27.1)
cp "$UNP/tools/senbei-linux" "$BIN" && chmod +x "$BIN"
LOG="$TMP/senbei-$(date +%Y%m%d-%H%M%S).log"
for f in GameAssembly.dll baselib.dll MadokaExedra.exe; do
  "$BIN" "$STEAM/$f" --out "$TMP" --no-log --no-pause -q >> "$LOG" 2>&1 || true
  # 3.25.0: baselib.dll ships without Crackproof ("not a Crackproof-protected file", exit 1): keep the plain file
  # under the .unpack name so verdiff bin still compares it. GameAssembly must always unpack.
  u="$TMP/${f%.*}.unpack.${f##*.}"
  if [ ! -f "$u" ] && [ "$f" != GameAssembly.dll ]; then
    cp "$STEAM/$f" "$u"; echo "$f: no Senbei output (not protected?), copied as is" >> "$LOG"
  fi
done
ls "$TMP"/GameAssembly.unpack.dll "$TMP"/baselib.unpack.dll "$TMP"/MadokaExedra.unpack.exe > /dev/null
DEST="$UNP/$VER"
if [ -f "$DEST/GameAssembly.unpack.dll" ] && cmp -s "$TMP/GameAssembly.unpack.dll" "$DEST/GameAssembly.unpack.dll"; then
  [ -f "$DEST/global-metadata.dat" ] || cp "$STEAM/MadokaExedra_Data/il2cpp_data/Metadata/global-metadata.dat" "$DEST/"
  # Unpacked but never finished (no version_report/DONE): an earlier run stopped half-way, so carry on with it.
  [ -f "$DEST/version_report/DONE" ] || { echo "NEW $VER (already unpacked, not DONE yet)"; exit 0; }
  echo "SAME $VER"; exit 0
fi
if [ -f "$DEST/GameAssembly.unpack.dll" ]; then
  echo "WARNING: $DEST exists with a different GameAssembly (hotfix without a version bump?) - writing to $DEST-b"; DEST="$DEST-b"
fi
mkdir -p "$DEST"
cp "$TMP"/*.unpack.* "$DEST/"
cp "$STEAM/MadokaExedra_Data/il2cpp_data/Metadata/global-metadata.dat" "$DEST/"
{ echo "Senbei 1.0.1 (senbei-linux, scripts/ai/unpack_version.sh)"; echo "input $STEAM"; echo "steam GameAssembly.dll mtime $(date -u -r "$STEAM/GameAssembly.dll" +%FT%TZ)"; cat "$LOG"; } > "$DEST/$(basename "$LOG")"
echo "NEW $(basename "$DEST")"
