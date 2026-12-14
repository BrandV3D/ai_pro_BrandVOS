#!/usr/bin/env bash
# Builds native desktop packages into ./dist
#   ./build.sh mac   -> dist/AURA.app (+ .zip)
#   ./build.sh win   -> dist/AURA-win-x64.zip
set -euo pipefail
cd "$(dirname "$0")"
PROJ=VinylPlayer/VinylPlayer.csproj
APP="AURA"

mac() {
  rm -rf "dist/$APP.app" build/osx-x64
  dotnet publish "$PROJ" -c Release -r osx-x64 --self-contained -p:PublishReadyToRun=false -o build/osx-x64
  mkdir -p "dist/$APP.app/Contents/MacOS" "dist/$APP.app/Contents/Resources"
  cp VinylPlayer/Assets/aura.icns "dist/$APP.app/Contents/Resources/aura.icns"
  cp -R build/osx-x64/. "dist/$APP.app/Contents/MacOS/"
  cat > "dist/$APP.app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>AURA</string>
  <key>CFBundleDisplayName</key><string>AURA</string>
  <key>CFBundleIconFile</key><string>aura</string>
  <key>CFBundleIdentifier</key><string>com.aura.player</string>
  <key>CFBundleExecutable</key><string>AURA</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleVersion</key><string>2.1.0</string>
  <key>CFBundleShortVersionString</key><string>2.1.0</string>
  <key>LSMinimumSystemVersion</key><string>11.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>LSApplicationCategoryType</key><string>public.app-category.music</string>
</dict></plist>
PLIST
  codesign --force --deep -s - "dist/$APP.app" 2>/dev/null || true
  (cd dist && rm -f "$APP-mac.zip" && ditto -c -k --keepParent "$APP.app" "$APP-mac.zip")
}

win() {
  rm -rf build/win-x64
  dotnet publish "$PROJ" -c Release -r win-x64 --self-contained -p:PublishReadyToRun=false -o build/win-x64
  mkdir -p dist
  (cd build/win-x64 && rm -f ../../dist/AURA-win-x64.zip && zip -qr ../../dist/AURA-win-x64.zip .)
}

case "${1:-}" in
  mac) mac ;;
  win) win ;;
  all) mac; win ;;
  *) echo "usage: $0 mac|win|all"; exit 1 ;;
esac
