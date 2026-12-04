#!/usr/bin/env bash
set -euo pipefail

root=$(cd -- "$(dirname -- "$0")/.." && pwd)
cd "$root"
: "${ANDROID_JAR:?Informe o caminho para platforms/android-35/android.jar}"
: "${ANDROID_BUILD_TOOLS:?Informe a pasta dos Android Build Tools 35}"
: "${ECJ_JAR:?Informe o caminho para ecj-3.40.0.jar}"
: "${NANOHTTPD_JAR:?Informe o caminho para nanohttpd-2.3.1.jar}"
: "${CAOS_APK_KEYSTORE:?Informe o caminho da chave de teste do CAOS}"
: "${CAOS_APK_STOREPASS:?Informe a senha da chave de teste}"
export CAOS_APK_STOREPASS

output=${1:-"$root/dist/CAOS-WiFi.apk"}
work=$(mktemp -d)
trap 'rm -rf -- "$work"' EXIT
mkdir -p "$work"/{classes,dex,assets/lan,res/drawable}
cp android-lan/web/* "$work/assets/lan/"
cp android-lan/NanoHTTPD-LICENSE.txt "$work/assets/"
cp android-lan/QRCode-LICENSE.txt "$work/assets/"
cp native-assets/icon.png "$work/res/drawable/caos_icon.png"
./node_modules/.bin/esbuild android-lan/room.ts --bundle --format=iife --platform=browser \
  --target=chrome87,safari15 --minify "--outfile=$work/assets/lan/server.js"

java -jar "$ECJ_JAR" -nowarn -source 8 -target 8 -bootclasspath "$ANDROID_JAR:$ANDROID_BUILD_TOOLS/core-lambda-stubs.jar" \
  -classpath "$NANOHTTPD_JAR" -d "$work/classes" android-lan/src/app/caos/lan/MainActivity.java
mapfile -t classes < <(find "$work/classes" -name '*.class' -type f | sort)
"$ANDROID_BUILD_TOOLS/d8" --release --min-api 26 --lib "$ANDROID_JAR" \
  --output "$work/dex" "$NANOHTTPD_JAR" "${classes[@]}"

"$ANDROID_BUILD_TOOLS/aapt2" compile --dir "$work/res" -o "$work/resources.zip"
"$ANDROID_BUILD_TOOLS/aapt2" link -I "$ANDROID_JAR" --manifest android-lan/AndroidManifest.xml \
  -A "$work/assets" "$work/resources.zip" -o "$work/unsigned.apk"
zip -q -j "$work/unsigned.apk" "$work/dex/classes.dex"
"$ANDROID_BUILD_TOOLS/zipalign" -f 4 "$work/unsigned.apk" "$work/aligned.apk"
mkdir -p "$(dirname -- "$output")"
"$ANDROID_BUILD_TOOLS/apksigner" sign --ks "$CAOS_APK_KEYSTORE" --ks-key-alias caos-lan \
  --ks-pass env:CAOS_APK_STOREPASS --out "$output" "$work/aligned.apk"
"$ANDROID_BUILD_TOOLS/apksigner" verify --verbose "$output"
rm -f -- "$output.idsig"
