#!/bin/sh
set -eu
cd "$(dirname "$0")"
mkdir -p ../build/coral-wing
cp style.css pickups.svg squad.webp aces.webp ocean.jpg flight.js game.js paint.js sound.js clips.js story.js patrol.mp3 ../build/coral-wing/
sed 's|<!-- portal -->|<script>window.GamePixConfig = { lifecycle: "manual" };</script><script src="https://integration.gamepix.com/sdk/v3/gamepix.sdk.js"></script>|' index.html > ../build/coral-wing/index.html
cd ../build/coral-wing
zip -q -FS ../coral-wing-gamepix.zip index.html style.css pickups.svg squad.webp aces.webp ocean.jpg flight.js paint.js sound.js clips.js story.js patrol.mp3 game.js
unzip -tq ../coral-wing-gamepix.zip
