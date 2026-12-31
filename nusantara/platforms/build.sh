#!/usr/bin/env bash
# From nusantara, run npm run build before this script.
set -euo pipefail
: "${BUILD_TOOLS:?Set BUILD_TOOLS to Android build-tools 35.0.0}"
: "${ANDROID_JAR:?Set ANDROID_JAR to platform android-35/android.jar}"
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work"/{res/drawable-nodpi,classes,dex} dist/ports
cp platforms/launcher.png "$work/res/drawable-nodpi/"
"$BUILD_TOOLS/aapt2" compile --dir "$work/res" -o "$work/images.zip"
"$BUILD_TOOLS/aapt2" link -o "$work/raw.apk" -I "$ANDROID_JAR" --manifest platforms/android/AndroidManifest.xml "$work/images.zip"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -Xlint:-options -bootclasspath "$ANDROID_JAR" -d "$work/classes" platforms/android/Game.java
"$BUILD_TOOLS/d8" --lib "$ANDROID_JAR" --min-api 26 --output "$work/dex" "$work"/classes/id/lintasjawa/game/*.class
python3 tools/ports.py "$work"
"$BUILD_TOOLS/zipalign" -f 4 "$work/raw.apk" "$work/app.apk"
# A persistent local test key, never shipped in the package or repository.
keydir="${XDG_DATA_HOME:-$HOME/.local/share}/lintas-jawa"
mkdir -p "$keydir"
if [ ! -f "$keydir/test.p12" ]; then
  (umask 077; keytool -genkeypair -keystore "$keydir/test.p12" -storepass android -keypass android -alias lintas -keyalg RSA -keysize 2048 -validity 3650 -dname "CN=Lintas Jawa Local Test")
fi
"$BUILD_TOOLS/apksigner" sign --ks "$keydir/test.p12" --ks-pass pass:android --out dist/ports/Lintas-Jawa-Android.apk "$work/app.apk"
"$BUILD_TOOLS/apksigner" verify --verbose dist/ports/Lintas-Jawa-Android.apk
cp platforms/pc/launcher.go "$work"
(
 cd "$work"
 CGO_ENABLED=0 GOOS=windows GOARCH=amd64 go build -trimpath -ldflags="-s -w" -o Lintas-Jawa.exe launcher.go
 cp "$OLDPWD/platforms/pc/MULAI.txt" .
 zip -q -1 Lintas-Jawa-PC.zip Lintas-Jawa.exe MULAI.txt
 if [[ "${CHECK_LINUX:-}" == "1" ]]; then
   CGO_ENABLED=0 go build -trimpath -o launcher-test launcher.go
 fi
)
cp "$work/Lintas-Jawa-PC.zip" dist/ports
if [[ "${CHECK_LINUX:-}" == "1" ]]; then cp "$work/launcher-test" dist/ports/; fi
