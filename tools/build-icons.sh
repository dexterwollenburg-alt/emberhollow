#!/bin/sh
# Rebuilds js/icons24.js from the icon sources in mock/icons (base.js + part1-12.js) plus the item hook at its end.
# Usage, from the game folder: sh tools/build-icons.sh
cd "$(dirname "$0")/.." || exit 1
tail=$(awk '/^\/\/ Point every item \(and every skill\) at its new icon/{f=1} f' js/icons24.js)
{ echo "// Emberhollow - the 24x24 item, tab and skill icons. Built from mock/icons (base.js + part1-12.js) by tools/build-icons.sh: edit the parts there and rebuild."
  sed "s/^'use strict';//" mock/icons/base.js
  for n in 1 2 3 4 5 6 7 8 9 10 11 12; do echo; cat mock/icons/part$n.js; done
  echo; echo "$tail"; } > js/icons24.new.js && node --check js/icons24.new.js && mv js/icons24.new.js js/icons24.js && echo "js/icons24.js rebuilt"
