#!/bin/bash
# Packs deploy/ (node build.mjs web) into an Android app. The key in key.jks signs it: keep it, an update must be signed with the same one.
set -e; cd "$(dirname "$0")"; W=app/assets/www; rm -rf $W out; mkdir -p $W out
cp -r "${1:-../game/deploy}"/. $W/; rm -f $W/sw.js $W/server.js; find $W -name '*.gz' -exec gunzip -f {} +
sed -i 's#__ORIGIN__#https://rolling-spjb.onrender.com#g' $W/index.html
python3 - <<'P'
from PIL import Image
m=Image.open('app/assets/www/icon-mask.png').convert('RGB');i=Image.open('app/assets/www/icon-512.png').convert('RGB')
import os
f=Image.new('RGB',(432,432),m.getpixel((3,3)));f.paste(m.resize((432,432),Image.LANCZOS),(0,0));f.save('app/res/mipmap-xxxhdpi/ic_fore.png');i.resize((192,192),Image.LANCZOS).save('app/res/mipmap-xxxhdpi/ic_launcher.png')
P
java -jar apktool.jar b app -o out/un.apk
[ -f key.jks ] || keytool -genkeypair -keystore key.jks -alias roll -keyalg RSA -keysize 2048 -validity 10000 -storepass "$(cat key.txt)" -keypass "$(cat key.txt)" -dname "CN=Jane Coulson"
java -jar signer.jar -a out/un.apk --ks key.jks --ksAlias roll --ksPass "$(cat key.txt)" --ksKeyPass "$(cat key.txt)" -o out/s
mv out/s/*.apk out/Chongqing-Roll.apk; ls -l out/*.apk
