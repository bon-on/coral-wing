# Coral Wing

A standalone vertical arcade shooter for touch and keyboard. Open index.html
in a browser. Korean and English are selected from the browser language.

Drag anywhere on the playfield or use arrows/WASD. Fire is automatic. Tap ⚡
or press Space to activate your aircraft’s bomb. Escape or P pauses. Destroy five flagships
to clear the patrol. Gold P badges upgrade firepower, a cyan B restores one charge
and a pink + repairs damage. Supplies drop only when you
need one, at least nine seconds apart except for those carried by captains. You fly three aircraft per run, four on Easy: at zero HP one is shot down and
a fresh one enters with full health. A hit leaves enemy fire in play while your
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
each difficulty, with and without bombs. Add an aircraft index (0 to 4) to test only that one, so five
processes can run side by side. Results describe automated play and depend on its tactics.

Each sector has three waves of increasing difficulty. A captain with its own
attack pattern guards the middle of every sector. Destroy it for supplies
before it retreats after 30 seconds. Captains cycle through four attacks and
move faster below half health. Flagships enter
after 65, 75, 85, 95 and 105 seconds respectively. Watch the warning lines for
lasers and leave marked blast zones before bombs detonate.

Coral Strait features scouts, bombers and Titan's aimed volleys.
Glacier Run adds fast interceptors, radial drones and Spectre's rotating rings.
Cinder Rift brings pursuit jets, heavy spread fire and Inferno's mixed barrage.
The sprite sheets and three environment panels ship inside the ZIP.

Armored fortresses fire large shells. Snipers mark laser lanes. Dodge
divers once they commit to a straight dive and leave the blast circle.
Flagships change patterns at 70% and 35% health, and regularly charge a dense
barrage. A bomb used while they charge or fire breaks it, stuns them for 2.5
seconds and raises damage by 25%. Bombs also remove a share of their health. The final phase adds
vertical movement and alternating volleys.

Storm Eye follows Cinder Rift. Tempest brackets the pilot with twin
lasers. Neon Citadel ends with Eclipse launching mines and seekers
alongside alternating wing fire. Entering either late sector restores
up to three bomb charges within aircraft limits, earlier sectors up to two.

Gold P badges raise gun level to 8. Each sector unlocks one more level, from
5 in the first to 8 in the fourth. Level 4 adds one support weapon,
level 5 adds its counterpart on the other wing. Kestrel launches escorts,
Viper fires homing missiles, Atlas fires rockets with splash damage,
Phantom projects piercing lasers and Manta deploys drones with guided shots.

Level 6 adds outer guns, level 7 speeds up support weapons and level 8 makes
main shots hit 30% harder. Enemies toughen in later sectors to match.

## Difficulty, grades and records

| | Spare aircraft | Bullet speed | Reload time | Wave gap | Enemy health |
| --- | --- | --- | --- | --- | --- |
| Easy | 3 | 85% | 135% | 120% | 85% |
| Normal | 2 | 108% | 88% | 92% | 100% |
| Hard | 2 | 120% | 75% | 86% | 115% |

Edit `modes` in `flight.js` to tune these. Finishing the last sector pays
200,000 points plus 50,000 per spare aircraft.

Each sector ends with a grade from S to C for kills, hits taken and the
captain, and with a choice of upgrade: faster fire, a barrier that blocks one
hit per sector, or an extra bomb. Upgrades stack for the rest of the run.
The five best flights per difficulty are stored in the browser on this device.

`squad.webp` and `aces.webp` are the shipped sprites, exported from the PNG
originals beside them.

## Credits and license

The aircraft, backgrounds, music and sound effects were made with AI generation tools.

MIT, see `LICENSE`.
