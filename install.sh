#!/bin/bash
set -euxo pipefail

rm -rf node_modules package-lock.json
npm install
npm run build
[ $? -eq 0 ] || exit
mkdir -p ~/Documents/jil-notes/.obsidian/plugins/rotate-checkbox
cp manifest.json ~/Documents/jil-notes/.obsidian/plugins/rotate-checkbox/
cp main.js ~/Documents/jil-notes/.obsidian/plugins/rotate-checkbox/
cp styles.css ~/Documents/jil-notes/.obsidian/plugins/rotate-checkbox/
