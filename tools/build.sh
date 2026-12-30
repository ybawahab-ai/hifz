#!/bin/bash
# copies app/ to site/ and stamps the version
V=${1:-$(date -u +%Y%m%d-%H%M)}; cd /root/quran; mkdir -p site; rsync -a --delete --exclude .git --exclude README.md --exclude .nojekyll --exclude tools app/ site/ 2>/dev/null || { cp -r app/. site/; }
sed -i "s/__V__/$V/g" site/index.html site/app.js site/sw.js; echo $V
