#!/bin/bash
# Signs GiantLeap.aab with your upload key so Google Play will accept it.
#   ./sign-release.sh /path/to/upload-key.jks [alias]
# It asks for the key's password. The result is GiantLeap-signed.aab: upload that file to Google Play.
set -euo pipefail
cd "$(dirname "$0")"
KS="${1:?Give the path to your upload keystore, for example ./sign-release.sh ~/upload-key.jks}"; ALIAS="${2:-upload}"
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"; export PATH="$JAVA_HOME/bin:$PATH"
cp GiantLeap.aab GiantLeap-signed.aab
jarsigner -sigalg SHA256withRSA -digestalg SHA-256 -keystore "$KS" GiantLeap-signed.aab "$ALIAS"
jarsigner -verify GiantLeap-signed.aab | tail -1
