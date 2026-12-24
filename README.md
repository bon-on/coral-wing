# Coral Wing

A standalone vertical arcade shooter for touch and keyboard. Open index.html
in a browser. Korean and English are selected from the browser language.

Drag anywhere on the playfield or use arrows/WASD. Fire is automatic. Tap ⚡
or press Space to activate your aircraft’s bomb. Escape or P pauses. Destroy ten flagships
to clear the patrol, which takes about 20 minutes. Gold P badges upgrade firepower, a cyan B restores one charge
and a green HP repairs damage. Supplies drop only when you
need one, at least nine seconds apart except for those carried by captains. You fly three aircraft per run, four on Easy: at zero HP one is shot down and
a fresh one enters with full health and bombs. A hit leaves enemy fire in play while your
aircraft blinks, invulnerable, for three seconds. Damage carries over between sectors. Chain quick kills to raise the score multiplier to ×8.

Run `node test.cjs` for simulation checks. Run `./package.sh` to create
`../build/coral-wing-gamepix.zip`. The package includes the GamePix SDK
loader. The local version works offline. Music loops during flight. Press M or tap the speaker to toggle all audio.

## Hangar and sectors

Use the title arrows to choose an aircraft. All bombs clear incoming fire.

| Aircraft | Guns | Bomb |
| --- | --- | --- |
| Kestrel | Balanced twins | Expanding solar pulse |
| Viper | Rapid fire | Steerable ion beam |
| Atlas | Heavy cannon | Carpet bombardment |
| Phantom | Piercing rounds | Gravity vortex |
| Manta | Spread fire | Chain lightning |

The hangar displays level-one damage per second assuming both main shots hit,
keyboard speed in world units per tick, and maximum HP × aircraft per run.
Touch drags move four times faster to stay under the finger. Piercing and spread
can damage multiple targets. Viper and Phantom have smaller collision cores.
Run `node test.cjs --balance` to count wins by a simulated touch player on
each difficulty, with and without bombs. Add an aircraft index (0 to 4) and a
difficulty (0 to 2) to test only those, so processes can run side by side. Results describe automated play and depend on its tactics.

Each sector has three waves of increasing difficulty. A captain with its own
attack pattern guards the middle of every sector. Destroy it for supplies
before it retreats after 30 seconds. Captains cycle through four attacks and
move faster below half health. Flagships enter
after 60 seconds in the first sector, and five seconds later in each one after. Watch the warning lines for
lasers and leave marked blast zones before bombs detonate.

| | Sector | Captain | Flagship |
| --- | --- | --- | --- |
| 1 | Coral Strait | Razor | Titan |
| 2 | Sunset Shoals | Corsair | Mirage |
| 3 | Glacier Run | Frost | Spectre |
| 4 | Aurora Shelf | Wisp | Boreas |
| 5 | Cinder Rift | Ember | Inferno |
| 6 | Ash Veil | Slag | Cerberus |
| 7 | Storm Eye | Gale | Tempest |
| 8 | Midnight Reef | Abyss | Leviathan |
| 9 | Neon Citadel | Vector | Eclipse |
| 10 | Crimson Throne | Warden | Sovereign |

Enemy fire, health and variety rise with every sector. `depth` in `flight.js`
spreads one difficulty curve over all ten. Mission text lives in `story.js`: a
briefing before the first flight on a device, a few lines between sectors and
an ending.

The sprite sheets and three environment panels ship inside the ZIP.

Armored fortresses fire large shells. Snipers mark laser lanes. Dodge
divers once they commit to a straight dive and leave the blast circle.
Flagships change patterns at 70% and 35% health, and regularly charge a dense
barrage. A bomb used while they charge or fire breaks it, stuns them for 2.5
seconds and raises damage by 25%. Bombs also remove a share of their health. The final phase adds
vertical movement and alternating volleys.

Tempest and Leviathan bracket the pilot with twin lasers. Eclipse launches
mines and seekers alongside alternating wing fire, and Sovereign does both.
Entering sectors 8 to 10 restores up to three bomb charges within aircraft
limits, earlier sectors up to two.

Gold P badges raise gun level to 8. The cap rises from 5 in the
first sector to 8 in the eighth. Level 4 adds one support weapon,
level 5 adds its counterpart on the other wing. Kestrel launches escorts,
Viper fires homing missiles, Atlas fires rockets with splash damage,
Phantom projects piercing lasers and Manta deploys drones with guided shots.

Level 6 adds outer guns, level 7 speeds up support weapons and level 8 makes
main shots hit 30% harder. Enemies toughen in later sectors to match.

## Difficulty, grades and records

| | Spare aircraft | Bullet speed | Reload time | Wave gap | Enemy health |
| --- | --- | --- | --- | --- | --- |
| Easy | 3 | 85% | 250% → 130% | 120% | 85% |
| Normal | 2 | 108% | 210% → 90% | 92% | 100% |
| Hard | 2 | 120% | 115% → 70% | 86% | 115% |

Reload time falls from the first sector to the last. Easy and Normal also arm
fewer escorts, and quiet most of them while a captain attacks.
Edit `modes` in `flight.js` to tune these. Finishing the last sector pays
200,000 points plus 50,000 per spare aircraft.

Each sector ends with a grade from S to C for kills, hits taken and the
captain, and with a choice of upgrade: faster fire, a barrier that blocks one
hit per sector, or an extra bomb. Upgrades stack for the rest of the run.
Clearing a sector saves the flight. Continue on the title screen returns to that
upgrade choice until the flight is lost or won.
The five best flights per difficulty are stored in the browser on this device.

`squad.webp` and `aces.webp` are the shipped sprites, exported from the PNG
originals beside them.

## Credits and license

The aircraft, backgrounds, music and sound effects were made with AI generation tools.

MIT, see `LICENSE`.
