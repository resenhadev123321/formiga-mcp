#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
SDK="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-$HOME/Android/Sdk}}"
TOOLS="$SDK/build-tools/35.0.0"
PLATFORM="$SDK/platforms/android-35/android.jar"
export JAVA_HOME="${JAVA_HOME:-$HOME/.local/share/jdk/jdk-17}"
export PATH="$JAVA_HOME/bin:$PATH"
OUT=$(mktemp -d)
trap 'rm -rf "$OUT"' EXIT
mkdir -p "$OUT"/{res/drawable-nodpi,classes,dex} build dist
if [ ! -e build/icon.png ]; then node prepare.mjs; fi
cp build/icon.png "$OUT/res/drawable-nodpi/icon.png"
if [ ! -f build/zxing.jar ]; then
 curl -fsSL https://repo.maven.apache.org/maven2/com/google/zxing/core/3.5.3/core-3.5.3.jar -o build/zxing.jar
fi
echo '8d8064c1636fdaef7189dd9055c7d59950a8940a12f2293956446ec3c109fd82  build/zxing.jar' | sha256sum -c -
"$TOOLS/aapt2" compile --dir "$OUT/res" -o "$OUT/res.zip"
"$TOOLS/aapt2" link -o "$OUT/app.apk" -I "$PLATFORM" --manifest android/AndroidManifest.xml -A public "$OUT/res.zip"
javac -encoding UTF-8 -source 8 -target 8 -classpath "$PLATFORM:build/zxing.jar" -d "$OUT/classes" android/*.java
jar cf "$OUT/app.jar" -C "$OUT/classes" .
"$TOOLS/d8" --min-api 26 --lib "$PLATFORM" --output "$OUT/dex" "$OUT/app.jar" build/zxing.jar
(cd "$OUT/dex" && zip -q -0 ../app.apk classes*.dex)
"$TOOLS/zipalign" -f 4 "$OUT/app.apk" "$OUT/aligned.apk"
KEYDIR="${FORMIGA_KEYDIR:-$HOME/.local/share/formiga-mcp/signing}"
mkdir -p -m 700 "$KEYDIR"
if [ ! -f "$KEYDIR/android.jks" ]; then
 (umask 077; set -C; openssl rand -hex 32 > "$KEYDIR/pass")
 keytool -genkeypair -keystore "$KEYDIR/android.jks" -storepass:file "$KEYDIR/pass" -keypass:file "$KEYDIR/pass" -alias formiga -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Formiga MCP"
 chmod 600 "$KEYDIR/android.jks"
fi
VERSION="$(node -p 'require("./package.json").version')"
APK="dist/Formiga-MCP-$VERSION.apk"
"$TOOLS/apksigner" sign --ks "$KEYDIR/android.jks" --ks-pass "file:$KEYDIR/pass" --ks-key-alias formiga --v4-signing-enabled false --out "$APK" "$OUT/aligned.apk"
"$TOOLS/apksigner" verify --verbose "$APK"
"$TOOLS/aapt" dump badging "$APK" | head -15 || true
