# Coral Wing

A standalone vertical arcade shooter for touch and keyboard. Open index.html
in a browser. Korean and English are selected from the browser language.

Drag anywhere on the playfield or use arrows/WASD. Fire is automatic. Tap ⚡
or press Space to activate your aircraft’s bomb. Escape or P pauses. Destroy five flagships
to clear the patrol. Gold P badges upgrade firepower, a cyan B restores one charge
and a pink + repairs damage. Supplies require at least nine seconds
between drops. You fly three aircraft per run: at zero HP one is shot down and
a fresh one enters with full health. Damage carries over between sectors. Chain quick kills to raise the score multiplier to ×8.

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
Run `node test.cjs --balance` to compare complete runs at three vertical
positions and four input intervals, using bombs against bosses or incoming
bullets. Add an aircraft index (0 to 4) to test only that one, so five
processes can run side by side. Results describe automated play and depend on those tactics.

Each sector has three waves of increasing difficulty. Flagships enter
after 65, 75, 85, 95 and 105 seconds respectively. Watch the warning lines for
lasers and leave marked blast zones before bombs detonate.

Coral Strait features scouts, bombers and Titan's aimed volleys.
Glacier Run adds fast interceptors, radial drones and Spectre's rotating rings.
Cinder Rift brings pursuit jets, heavy spread fire and Inferno's mixed barrage.
The original sprite sheet and three environment panels ship inside the ZIP.

Armored fortresses fire large shells. Snipers mark laser lanes. Dodge
divers once they commit to a straight dive and leave the blast circle.
Flagships change patterns at 70% and 35% health. The final phase adds
vertical movement and alternating volleys.

Storm Eye follows Cinder Rift. Tempest brackets the pilot with twin
lasers. Neon Citadel ends with Eclipse launching mines and seekers
alongside alternating wing fire. Entering either late sector restores
up to three bomb charges within aircraft limits, earlier sectors up to two.

Gold P badges raise gun level to 5. Level 4 adds one support weapon,
level 5 adds its counterpart on the other wing. Kestrel launches escorts,
Viper fires homing missiles, Atlas fires rockets with splash damage,
Phantom projects piercing lasers and Manta deploys drones with guided shots.

## Credits and license

The aircraft, backgrounds, music and sound effects were made with AI generation tools.

MIT, see `LICENSE`.
