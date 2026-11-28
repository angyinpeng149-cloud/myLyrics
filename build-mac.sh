#!/usr/bin/env bash
set -euo pipefail

APP_NAME="SpotifySongLogo"
APP_BUNDLE="${APP_NAME}.app"
CONTENTS="${APP_BUNDLE}/Contents"
MACOS="${CONTENTS}/MacOS"

rm -rf "${APP_BUNDLE}"
mkdir -p "${MACOS}"

swiftc -O -framework Cocoa -framework WebKit SpotifySongLogoMac.swift -o "${MACOS}/${APP_NAME}"

cat > "${CONTENTS}/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key>
  <string>SpotifySongLogo</string>
  <key>CFBundleIdentifier</key>
  <string>com.mylyrics.spotifysonglogo</string>
  <key>CFBundleName</key>
  <string>Spotify Song Logo</string>
  <key>CFBundleVersion</key>
  <string>1.0</string>
  <key>CFBundleShortVersionString</key>
  <string>1.0</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
PLIST

echo "Built ${APP_BUNDLE} successfully! Move it to /Applications or double-click to launch."
