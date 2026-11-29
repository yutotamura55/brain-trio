#!/usr/bin/env bash
# Builds the debug APK into build/brain-trio-debug.apk.
# Needs Node, JDK 17, and the Android SDK; scripts/container.sh provides them.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
npm ci --no-audit --no-fund
# android/ is generated from app.json (Continuous Native Generation) and is not committed.
npx expo prebuild --platform android --clean --no-install
(cd android && ./gradlew --no-daemon assembleDebug)
mkdir -p build
cp android/app/build/outputs/apk/debug/app-debug.apk build/brain-trio-debug.apk
echo "build/brain-trio-debug.apk"
