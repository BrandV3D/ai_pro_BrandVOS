#!/usr/bin/env bash
# Builds the 6 installers into ./releases
#   AURA-2.2.0-mac-arm64.dmg   Apple Silicon (native)
#   AURA-2.2.0-mac-intel.dmg   Intel (native)
#   AURA-2.2.0-mac-universal.dmg  both architectures in one app
#   AURA-2.2.0-win-x64-setup.exe / -x86-setup.exe / -arm64-setup.exe
set -euo pipefail
cd "$(dirname "$0")"
V=2.2.0
PROJ=VinylPlayer/VinylPlayer.csproj
OUT=releases
VLC_VER=3.0.21
mkdir -p "$OUT" build/vlc

vlc_dmg() { # arch(arm64|intel64) -> prints path to extracted VLC.app
  local a=$1 dmg="build/vlc/$1.dmg" mp="build/vlc/m-$1"
  [ -f "$dmg" ] || curl -sL -o "$dmg" "https://get.videolan.org/vlc/$VLC_VER/macosx/vlc-$VLC_VER-$a.dmg"
  if [ ! -d "build/vlc/$a/VLC.app" ]; then
    mkdir -p "$mp" "build/vlc/$a"
    hdiutil attach -nobrowse -readonly -mountpoint "$mp" "$dmg" >/dev/null
    ditto "$mp/VLC.app/Contents/MacOS/lib" "build/vlc/$a/lib"
    ditto "$mp/VLC.app/Contents/MacOS/plugins" "build/vlc/$a/plugins"
    hdiutil detach "$mp" >/dev/null
    mkdir -p "build/vlc/$a/VLC.app"
  fi
}

publish_mac() { # rid(osx-arm64|osx-x64) vlcarch -> build/<rid>
  rm -rf "build/$1"
  dotnet publish "$PROJ" -c Release -r "$1" --self-contained -p:PublishReadyToRun=false -o "build/$1" >/dev/null
  vlc_dmg "$2"
  mkdir -p "build/$1/vlc"
  ditto "build/vlc/$2/lib" "build/$1/vlc/lib"
  ditto "build/vlc/$2/plugins" "build/$1/vlc/plugins"
  install_name_tool -add_rpath @executable_path/vlc/lib "build/$1/AURA" 2>/dev/null || true
}

plist() {
cat > "$1/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>AURA</string>
  <key>CFBundleDisplayName</key><string>AURA</string>
  <key>CFBundleIconFile</key><string>aura</string>
  <key>CFBundleIdentifier</key><string>com.aura.player</string>
  <key>CFBundleExecutable</key><string>AURA</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleVersion</key><string>$V</string>
  <key>CFBundleShortVersionString</key><string>$V</string>
  <key>LSMinimumSystemVersion</key><string>11.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>LSApplicationCategoryType</key><string>public.app-category.music</string>
</dict></plist>
PLIST
}

make_dmg() { # app dir, dmg name
  local stage="build/dmg-stage"
  rm -rf "$stage"; mkdir -p "$stage"
  mv "$1" "$stage/AURA.app"
  ln -s /Applications "$stage/Applications"
  rm -f "$OUT/$2"
  hdiutil create -quiet -volname "AURA $V" -srcfolder "$stage" -ov -format UDZO "$OUT/$2"
  rm -rf "$stage"
}

mac_single() { # rid label vlcarch
  publish_mac "$1" "$3"
  local app="build/AURA-$2.app"
  rm -rf "$app"; mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
  cp VinylPlayer/Assets/aura.icns "$app/Contents/Resources/"
  cp -R "build/$1/." "$app/Contents/MacOS/"
  plist "$app"
  codesign --force --deep -s - "$app" 2>/dev/null || true
  make_dmg "$app" "AURA-$V-mac-$2.dmg"
}

mac_universal() {
  publish_mac osx-arm64 arm64
  publish_mac osx-x64 intel64
  local app="build/AURA-universal.app"
  rm -rf "$app"; mkdir -p "$app/Contents/MacOS/arm64" "$app/Contents/MacOS/x64" "$app/Contents/Resources"
  cp VinylPlayer/Assets/aura.icns "$app/Contents/Resources/"
  cp -R build/osx-arm64/. "$app/Contents/MacOS/arm64/"
  cp -R build/osx-x64/. "$app/Contents/MacOS/x64/"
  cat > "$app/Contents/MacOS/AURA" <<'SH'
#!/bin/sh
D="$(cd "$(dirname "$0")" && pwd)"
if [ "$(uname -m)" = "arm64" ]; then exec "$D/arm64/AURA" "$@"; else exec "$D/x64/AURA" "$@"; fi
SH
  chmod +x "$app/Contents/MacOS/AURA"
  plist "$app"
  codesign --force --deep -s - "$app" 2>/dev/null || true
  make_dmg "$app" "AURA-$V-mac-universal.dmg"
}

win_installer() { # app-rid installer-rid label
  local zip="$PWD/build/payload-$1.zip"
  if [ ! -f "$zip" ]; then
    dotnet publish "$PROJ" -c Release -r "win-$1" --self-contained -p:PublishReadyToRun=false -o "build/win-$1" >/dev/null
    (cd "build/win-$1" && zip -qr "$zip" .)
    rm -rf "build/win-$1" VinylPlayer/bin VinylPlayer/obj
  fi
  dotnet publish Installer/Installer.csproj -c Release -r "win-$2" -o "build/setup-$3" >/dev/null
  local exe="$OUT/AURA-$V-win-$3-setup.exe"
  cp "build/setup-$3/AURA-Setup.exe" "$exe"
  # Append payload + 8-byte little-endian length (read back by the installer)
  python3 -c "import sys,struct,shutil;e,z=sys.argv[1:3];f=open(e,'ab');n=open(z,'rb');shutil.copyfileobj(n,f);f.write(struct.pack('<q',n.tell()));f.close()" "$exe" "$zip"
  rm -rf "build/setup-$3" Installer/obj Installer/bin
}

case "${1:-all}" in
  mac-arm64) mac_single osx-arm64 arm64 arm64 ;;
  mac-intel) mac_single osx-x64 intel intel64 ;;
  mac-universal) mac_universal ;;
  mac)  "$0" mac-arm64; "$0" mac-intel; "$0" mac-universal ;;
  win-x64)   rm -f build/payload-x64.zip; win_installer x64 x64 x64 ;;
  win-x86)   rm -f build/payload-x86.zip; win_installer x86 x86 x86 ;;
  win-arm64) rm -f build/payload-x64.zip; win_installer x64 arm64 arm64 ;;
  win)  rm -f build/payload-*.zip; win_installer x64 x64 x64; win_installer x86 x86 x86; win_installer x64 arm64 arm64 ;;
  all)  "$0" mac; "$0" win ;;
  *) echo "usage: $0 [mac|mac-arm64|mac-intel|mac-universal|win|win-x64|win-x86|win-arm64|all]"; exit 1 ;;
esac
ls -lh "$OUT"
