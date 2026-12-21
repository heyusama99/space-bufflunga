#!/bin/bash
# Builds GiantLeap.apk from the game files. Needs the Android SDK and Android Studio, no Gradle.
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:-$HOME/Library/Android/sdk}"; BT="$SDK/build-tools/36.0.0"; JAR="$SDK/platforms/android-36/android.jar"
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"; export PATH="$JAVA_HOME/bin:$PATH"
rm -rf build; mkdir -p build/classes build/assets/www/js build/assets/www/models
cp ../index.html build/assets/www/; cp ../js/*.js build/assets/www/js/; cp ../models/pack1.json ../models/pack2.json build/assets/www/models/; mkdir -p build/assets/www/audio; cp ../audio/* build/assets/www/audio/
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$JAR" --manifest AndroidManifest.xml -A build/assets build/res.zip
javac -nowarn -source 11 -target 11 -classpath "$JAR" -d build/classes $(find src -name '*.java') 2>&1 | grep -v "^warning\|^Note\|^[0-9]* warning" || true
"$BT/d8" --release --min-api 26 --lib "$JAR" --output build $(find build/classes -name '*.class')
(cd build && zip -qj base.apk classes.dex)
"$BT/zipalign" -f 4 build/base.apk build/aligned.apk
"$BT/apksigner" sign --ks "$HOME/.android/debug.keystore" --ks-pass pass:android --out GiantLeap.apk build/aligned.apk
rm -rf build GiantLeap.apk.idsig; ls -lh GiantLeap.apk
