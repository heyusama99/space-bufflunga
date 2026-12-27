#!/bin/bash
# Builds the Android app from the game files.
#   SpaceBufflunga.apk  a test build signed with this computer's debug key, to install straight onto a phone. Always shows test ads.
#   SpaceBufflunga.aab  the bundle for Google Play, not yet signed: sign it with sign-release.sh before uploading. Uses the IDs in ads.properties.
# ./build.sh online  lets Gradle download missing libraries (needed the first time on another computer)
set -euo pipefail
cd "$(dirname "$0")"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}" JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
GRADLE="${GRADLE:-$(ls -d "$HOME"/.gradle/wrapper/dists/gradle-9.6*-bin/*/gradle-*/bin/gradle 2>/dev/null | tail -1)}"; [ -n "$GRADLE" ] || GRADLE=gradle
A=build/www-assets/www; rm -rf build/www-assets; mkdir -p $A/{js,models,audio,fonts,splash}
cp ../index.html $A/; cp ../js/*.js $A/js/; cp ../models/pack1.json ../models/pack2.json $A/models/; cp ../audio/* $A/audio/; cp ../fonts/* $A/fonts/; cp ../splash/* $A/splash/
OFF=--offline; [ "${1:-}" = online ] && OFF=
"$GRADLE" -q $OFF --console=plain assembleDebug bundleRelease
cp build/outputs/apk/debug/*-debug.apk SpaceBufflunga.apk; cp build/outputs/bundle/release/*-release.aab SpaceBufflunga.aab
grep -q 3940256099942544 ads.properties && echo "NOTE: ads.properties still has Google's test IDs, so this bundle shows test ads and earns nothing."
ls -lh SpaceBufflunga.apk SpaceBufflunga.aab
