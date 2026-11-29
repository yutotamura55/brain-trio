#!/usr/bin/env bash
# Builds the APK into build/brain-trio.apk.
# It is a release build, so the JavaScript bundle is inside the APK and the app
# runs without a Metro server. The Expo template signs release builds with the
# public debug key in android/app/debug.keystore, so the APK is for trying only.
# Needs Node, JDK 17, and the Android SDK; scripts/container.sh provides them.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
npm ci --no-audit --no-fund
# android/ is generated from app.json (Continuous Native Generation) and is not committed.
npx expo prebuild --platform android --clean --no-install
(cd android && ./gradlew --no-daemon assembleRelease)
mkdir -p build
cp android/app/build/outputs/apk/release/app-release.apk build/brain-trio.apk
echo "build/brain-trio.apk"
