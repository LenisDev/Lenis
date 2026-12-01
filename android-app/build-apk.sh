#!/bin/bash
# 지금 켜져 있는 서버 주소(배포_주소.txt)를 앱에 넣고 APK를 만든다. 결과: android-app/편한길로.apk
set -e
cd "$(dirname "$0")"
URL=$(cat ../배포_주소.txt 2>/dev/null || true)
if [ -z "$URL" ]; then echo "먼저 lenis(또는 bash deploy.sh)로 서버를 켜 주세요."; exit 1; fi
sed -i '' -E "s#const DEFAULT_SERVER = \".*\";#const DEFAULT_SERVER = \"$URL\";#" www/index.html
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
npx cap sync android >/dev/null
(cd android && ./gradlew assembleDebug -q)
cp android/app/build/outputs/apk/debug/app-debug.apk 편한길로.apk
echo "완료: android-app/편한길로.apk (서버 $URL)"
