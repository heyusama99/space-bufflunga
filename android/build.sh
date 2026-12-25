#!/bin/bash
# Builds the Android app from the game files, with the Android SDK and no Gradle.
#   GiantLeap.apk  a test build signed with this computer's debug key, to install straight onto a phone
#   GiantLeap.aab  the bundle for Google Play, not yet signed: sign it with sign-release.sh before uploading
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:-$HOME/Library/Android/sdk}"; BT="$SDK/build-tools/36.0.0"; JAR="$SDK/platforms/android-36/android.jar"
# bundletool: a downloaded bundletool-all.jar (set BUNDLETOOL=...), or the copy Android Studio's Gradle keeps, with its libraries
bundletool() {
  if [ -n "${BUNDLETOOL:-}" ]; then java -jar "$BUNDLETOOL" "$@"; return; fi
  local args=("$@") C="$HOME/.gradle/caches/modules-2/files-2.1" CP="" j
  for g in "com.android.tools.build bundletool" "com.android.tools.build aapt2-proto" "com.google.protobuf protobuf-java" "com.google.protobuf protobuf-java-util" "com.google.guava guava" "com.google.guava failureaccess" "com.google.dagger dagger" "javax.inject javax.inject" "org.bitbucket.b_c jose4j" "com.google.code.gson gson" "com.google.auto.value auto-value-annotations" "com.google.errorprone error_prone_annotations" "org.slf4j slf4j-api"; do
    set -- $g; j=$(ls "$C/$1/$2"/*/*/"$2"-*.jar 2>/dev/null | grep -v -- -sources | sort -V | tail -1); [ -n "$j" ] || { echo "bundletool not found: download bundletool-all.jar from github.com/google/bundletool/releases and set BUNDLETOOL=/path/to/it" >&2; return 1; }; CP="$CP:$j"
  done
  java -cp "${CP#:}" com.android.tools.build.bundletool.BundleToolMain "${args[@]}"
}
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"; export PATH="$JAVA_HOME/bin:$PATH"
rm -rf build; mkdir -p build/classes build/assets/www/js build/assets/www/models build/assets/www/audio build/assets/www/fonts build/assets/www/splash
cp ../index.html build/assets/www/; cp ../js/*.js build/assets/www/js/; cp ../models/pack1.json ../models/pack2.json build/assets/www/models/; cp ../audio/* build/assets/www/audio/; cp ../fonts/* build/assets/www/fonts/; cp ../splash/* build/assets/www/splash/
"$BT/aapt2" compile --dir res -o build/res.zip
javac -nowarn -source 11 -target 11 -classpath "$JAR" -d build/classes $(find src -name '*.java') 2>&1 | grep -v "^warning\|^Note\|^[0-9]* warning" || true
"$BT/d8" --release --min-api 26 --lib "$JAR" --output build $(find build/classes -name '*.class')
# test APK
"$BT/aapt2" link -o build/base.apk -I "$JAR" --manifest AndroidManifest.xml -A build/assets build/res.zip --debug-mode
(cd build && zip -qj base.apk classes.dex)
"$BT/zipalign" -f 4 build/base.apk build/aligned.apk
"$BT/apksigner" sign --ks "$HOME/.android/debug.keystore" --ks-pass pass:android --out GiantLeap.apk build/aligned.apk
# Play Store bundle
if true; then
  "$BT/aapt2" link --proto-format -o build/proto.apk -I "$JAR" --manifest AndroidManifest.xml -A build/assets build/res.zip
  mkdir -p build/base/manifest build/base/dex && (cd build/base && unzip -q ../proto.apk && mv AndroidManifest.xml manifest/) && cp build/classes.dex build/base/dex/
  (cd build/base && zip -qr ../base.zip .)
  rm -f GiantLeap.aab; bundletool build-bundle --modules=build/base.zip --output=GiantLeap.aab
fi
rm -rf build GiantLeap.apk.idsig; ls -lh GiantLeap.apk GiantLeap.aab 2>/dev/null
