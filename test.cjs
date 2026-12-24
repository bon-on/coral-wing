const assert = require("node:assert/strict");
const evaluate = Function(
  require("node:fs").readFileSync(__dirname + "/flight.js", "utf8") +
    ";return Flight",
);
// Simulated pilots rotate through the upgrades offered between sectors.
function loadFlight() {
  const flight = evaluate();
  return {
    ...flight,
    step(s, target) {
      if (s.offer) flight.choose(s, s.offer[s.stage % 3]);
      flight.step(s, target);
    },
  };
}
const F = loadFlight();
for (const [model, hp] of [2, 2, 3, 2, 2].entries()) {
  const pilot = F.start(model);
  assert.equal(pilot.life, hp);
  assert.equal(pilot.spares, 2);
  pilot.spares = 0;
  for (let hit = 1; hit <= hp; hit++) {
    pilot.shield = 0;
    pilot.fire.push({ x: pilot.x, y: pilot.y, dx: 0, dy: 0 });
    F.step(pilot, pilot);
    assert.equal(pilot.life, hp - hit);
    assert.equal(pilot.outcome, hit === hp ? "lost" : "");
  }
}
const s = F.start();
for (let i = 0; i < 15000 && !s.outcome; i++) F.step(s, { x: 200, y: 565 });
assert.equal(s.outcome, "lost");
const finished = s.score;
F.step(s, { x: 0, y: 0 });
F.burst(s);
assert.equal(s.score, finished);
const b = F.start();
b.fire.push({ x: 50, y: 50 });
F.burst(b);
F.burst(b);
assert.equal(b.fire.length, 0);
assert.equal(b.bombs, 2);
for (let i = 0; i < 100; i++) F.step(b, { x: -100, y: 999 });
assert.equal(b.x, 18);
assert.equal(b.y, 594);
// A competent touch player. It replans every few ticks, scoring short paths by
// clearance from predicted threats, then moves at thumb speed with some error.
const thumb = 14;
function pilot(p, random) {
  const boss = p.foes.find((e) => e.boss || e.role === "captain");
  const core = F.craft[p.model].radius,
    loot = p.loot[0];
  let goalX = 200;
  const goalY = loot ? Math.max(330, Math.min(585, loot.y)) : 540;
  if (loot) goalX = loot.x;
  else if (boss) goalX = boss.x;
  else {
    let nearest = Infinity;
    for (const e of p.foes) {
      const d = Math.abs(e.x - p.x) + (430 - e.y) * 0.3;
      if (e.y > 0 && e.y < 430 && d < nearest) {
        nearest = d;
        goalX = e.x;
      }
    }
  }
  const bullets = p.fire.filter(
    (b) => Math.abs(b.x - p.x) < 260 && Math.abs(b.y - p.y) < 330,
  );
  let best = -Infinity,
    choice = p;
  for (const x of [goalX, ...[0, -22, 22, -48, 48, -90, 90, -150, 150].map((d) => p.x + d)])
    for (const y of [...[0, -32, 32, -75, 75].map((d) => p.y + d), goalY]) {
      if (x < 18 || x > 382 || y < 300 || y > 594) continue;
      let score = -Math.abs(x - goalX) * 0.06 - Math.abs(y - goalY) * 0.03;
      const distance = Math.hypot(x - p.x, y - p.y) || 1;
      for (const t of [2, 5, 9, 14, 20, 28]) {
        if (p.shield > t + 4) continue;
        const k = Math.min(1, (thumb * t) / distance),
          px = p.x + (x - p.x) * k,
          py = p.y + (y - p.y) * k;
        const avoid = (dx, dy, r) => {
          const gap = Math.hypot(dx, dy) - r;
          if (gap < 16) score -= ((16 - gap) * (gap < 3 ? 12 : 1)) / Math.sqrt(t);
        };
        for (const b of bullets) avoid(px - b.x - b.dx * t, py - b.y - b.dy * t, core + 7);
        for (const h of p.hazards)
          if (h.age + t >= h.warm - 6 && h.age + t < h.warm + h.life + 2)
            avoid(px - h.x, h.kind === "laser" ? 0 : py - h.y, (h.kind === "laser" ? 13 : 50) + core);
        for (const e of p.foes) {
          if (e.boss) continue;
          const dive = e.role === "diver",
            speed = 7 + F.depth(p);
          if (dive && e.age <= 48) continue;
          avoid(
            px - e.x + (dive ? Math.sin(e.bank) * t * speed : 0),
            py - e.y - t * (dive ? Math.cos(e.bank) * speed : e.role === "captain" ? 0 : 2.7),
            dive ? 55 : e.r + core + 4,
          );
        }
      }
      if (score > best) {
        best = score;
        choice = { x, y };
      }
    }
  return { x: choice.x + (random() - 0.5) * 8, y: choice.y + (random() - 0.5) * 8 };
}
// Plays a whole game. With bombs, it saves them for flagship barrages.
function play(model, difficulty, { seed = 3, delay = 6, bombs = true, watch } = {}) {
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const p = F.start(model, difficulty);
  let goal = p;
  for (let i = 0; i < 90000 && !p.outcome; i++) {
    if (i % delay === 0) goal = pilot(p, random);
    const boss = p.foes.find((e) => e.boss);
    if (bombs && boss?.stream && !p.shield) F.burst(p);
    const dx = goal.x - p.x,
      dy = goal.y - p.y,
      k = Math.min(1, thumb / (Math.hypot(dx, dy) || 1));
    F.step(p, { x: p.x + dx * k, y: p.y + dy * k, drag: true });
    watch?.(p, boss);
  }
  return p;
}
// Optional win counts. Indexes of an aircraft and a difficulty after
// --balance limit the run to them.
const balance = process.argv.indexOf("--balance");
if (balance > 0) {
  const [only, level] = process.argv.slice(balance + 1);
  for (const [model, craft] of F.craft.entries()) {
    if (only !== undefined && model !== Number(only)) continue;
    for (const [difficulty, { name }] of F.modes.entries()) {
      if (level !== undefined && difficulty !== Number(level)) continue;
      const wins = [false, true].map((bombs) => {
        let count = 0;
        for (const seed of [3, 71, 905, 4242])
          for (const delay of [4, 6, 8])
            count += play(model, difficulty, { seed, delay, bombs }).outcome === "win";
        return count;
      });
      console.log(craft.name, name, "wins of 12 without / with bombs", wins);
    }
  }
  process.exit();
}
// Every aircraft must finish on Easy and get well into the game on Normal.
for (const difficulty of [1, 0])
  for (const [model, craft] of F.craft.entries()) {
    const phases = new Set();
    const p = play(model, difficulty, {
      watch(p, boss) {
        if (boss) phases.add(p.stage + "-" + F.bossPhase(boss));
        assert.ok(p.fire.length < 500 && p.foes.length < 50);
      },
    });
    console.log(F.modes[difficulty].name, craft.name, p.outcome, "sector", p.stage, p.score);
    assert.ok(p.stage >= 5);
    if (difficulty) continue;
    assert.equal(p.outcome, "win");
    assert.equal(phases.size, 3 * F.zones.length);
  }
const high = F.start();
high.t = F.bossAt(1) - 1;
for (let i = 0; i < 126; i++) F.step(high, { x: 20, y: 80 });
assert.ok(
  high.fire.length > 0,
  "boss fires even when the pilot flies above it",
);
for (let stage = 1; stage <= F.zones.length; stage++) {
  const wave = F.start(0, 2);
  wave.stage = stage;
  const seen = new Set(),
    seekers = new Set();
  for (let i = 0; i < F.bossAt(stage) - 1; i++) {
    wave.shield = 100;
    F.step(wave, { x: 30, y: 540 });
    wave.foes.forEach((e) => seen.add(e));
    wave.fire.forEach((b) => b.seeker && seekers.add(b));
  }
  const types = new Set([...seen].filter((e) => !e.role).map((e) => e.type));
  assert.deepEqual(
    new Set([...seen].map((e) => e.role).filter(Boolean)),
    new Set(["fortress", "sniper", "diver", "captain"]),
  );
  assert.ok(seen.size > 200 + 20 * stage);
  assert.ok(seekers.size >= stage);
  assert.deepEqual(types, new Set(F.zones[stage - 1].types));
  assert.ok(wave.drops <= Math.ceil(F.bossAt(stage) / 540));
  F.step(wave, wave);
  assert.ok(wave.foes.some((e) => e.boss));
  console.log("Zone", stage, seen.size, "enemies", seekers.size, "seekers", wave.drops, "drops");
}
for (let model = 0; model < F.craft.length; model++) {
  const s = F.start(model);
  for (let i = 1; i <= 8; i++) {
    assert.equal(F.mounts(s).length, Math.min(2, Math.max(0, i - 3)));
    s.t = 0;
    s.shots = [];
    s.loot = [{ type: "power", x: s.x, y: s.y }];
    F.step(s, s);
    assert.equal(s.shots.filter((b) => !b.kind).length, [0, 2, 3, 5, 5, 5, 7, 7, 7][i]);
    assert.equal(s.level, Math.min(i + 1, 8));
  }
}
for (const kind of ["laser", "mine"]) {
  const s = F.start();
  s.shield = 0;
  s.hazards.push({ kind, x: s.x, y: s.y, age: 0, warm: 45, life: 18 });
  for (let i = 0; i < 44; i++) F.step(s, s);
  assert.equal(s.life, 2);
  F.step(s, s);
  assert.equal(s.life, 1);
}
for (let i = 0; i < F.craft.length; i++) {
  const s = F.start(i);
  s.foes.push({
    x: 200,
    y: 146,
    age: 10,
    next: 500,
    hp: 500,
    max: 500,
    boss: true,
    r: 48,
  });
  s.hazards.push({ kind: "mine" });
  F.burst(s);
  assert.equal(s.hazards.length, 0);
  for (let t = 0; t < 72; t++) {
    s.shots = [];
    F.step(s, s);
  }
  assert.equal(s.special, null);
  assert.ok(s.foes[0].hp < 500);
}
for (let model = 0; model < 5; model++) {
  for (const level of [4, 5]) {
    const p = F.start(model);
    p.level = level;
    p.foes = [
      {
        x: 200,
        y: 300,
        age: 0,
        boss: true,
        hp: 100,
        max: 100,
        next: 500,
        r: 48,
      },
    ];
    F.step(p, p);
    const extra = model === 3 ? p.beams : p.shots.filter((b) => b.kind);
    assert.equal(extra.length, level - 3);
    if (model === 3) assert.equal(p.foes[0].hp, 100 - 4 * (level - 3));
    if (model === 1 || model === 4)
      assert.ok(extra.every((b) => b.dx * b.side < 0));
  }
}

// Check combat cues and ensure a rejected second bomb stays silent.
{
  const flight = F.start(), cues = [];
  flight.sound = (cue) => cues.push(cue);
  flight.loot.push({ type: "power", x: flight.x, y: flight.y });
  F.step(flight, { x: flight.x, y: flight.y });
  F.burst(flight);
  F.burst(flight);
  assert.deepEqual(cues, ["fire", "bonus", "bomb"]);
  for (let i = 0; i < 15000 && !flight.outcome; i++)
    F.step(flight, { x: 200, y: 565 });
  assert.ok(cues.includes("blast"));
  assert.ok(cues.includes("hurt"));
}

{
  const p = F.start();
  p.nextWave = Infinity;
  p.foes.push({
    role: "fortress", type: 8, base: 200, y: 100, age: 89,
    hp: 32, r: 34, gun: true, next: 90,
  });
  F.step(p, p);
  const shells = p.fire.filter(b => b.shape === "shell");
  assert.equal(shells.length, 5);
  const angles = shells.map(b => Math.atan2(b.dy, b.dx));
  for (let i = 1; i < angles.length; i++)
    assert.ok(angles[i] - angles[i - 1] > 0.37);
  p.shield = 0;
  p.fire = [{ shape: "shell", x: p.x + 17, y: p.y, dx: 0, dy: 0 }];
  F.step(p, p);
  assert.equal(p.life, 2);
  p.fire[0].x -= 2;
  F.step(p, p);
  assert.equal(p.life, 1);
  assert.equal(p.shield, 180);
}

{
  const p = F.start(1);
  p.life = 1;
  p.t = F.bossAt(1) + 120;
  p.foes.push({ boss: true, hp: 0.4, max: 100, x: p.x, y: 146, r: 48 });
  F.burst(p);
  assert.ok(p.transfer);
  const bombs = p.bombs;
  for (let i = 1; i <= 120; i++) {
    F.step(p, { x: 18, y: 80 });
    if (i === 70) F.burst(p);
    if (i === 90) assert.ok(p.y < 0);
    if (i < 96) assert.equal(p.bombs, bombs);
    assert.equal(p.stage, i < 96 ? 1 : 2);
    assert.equal(p.fire.length + p.foes.length + p.shots.length, 0);
  }
  assert.equal(p.transfer, null);
  assert.deepEqual([p.x, p.y, p.life, p.shield, p.t], [200, 565, 1, 140, 0]);
  F.step(p, { x: 18, y: 80 });
  assert.ok(p.x < 200 && p.shots.length);
}

// Full-health pilots must still receive upgrades at any maximum HP.
for (const [model, life, reward] of [[1, 2, "power"], [2, 3, "power"], [0, 2, "power"], [0, 1, "heart"]]) {
  const p = F.start(model);
  p.life = life;
  p.kills = p.nextDrop - 1;
  p.foes.push({ type: 3, base: 200, side: 0, age: 0, y: 200, hp: 1, r: 18 });
  p.shots.push({ x: 200, y: 212, dx: 0 });
  F.step(p, p);
  assert.equal(p.loot[0]?.type, reward);
}

// Each aircraft has its own collision core inside the sprite.
for (const [model, craft] of F.craft.entries()) {
  for (const [shape, radius] of [["shell", 7], ["orb", 5], ["dart", 4]]) {
    const p = F.start(model);
    p.shield = 0;
    p.spares = 0;
    p.fire.push({ shape, x: p.x + craft.radius + radius, y: p.y, dx: 0, dy: 0 });
    F.step(p, p);
    assert.equal(p.life, craft.life);
    p.fire[0].x--;
    F.step(p, p);
    assert.equal(p.life, craft.life - 1);
  }
}

// Fractional cannon damage must kill at exactly zero HP.
{
  const p = F.start(2);
  p.nextWave = Infinity;
  p.foes.push({ type: 4, base: 200, side: 0, age: 0, y: 200, hp: 9, r: 18 });
  for (let i = 0; i < 5; i++) p.shots.push({ x: 200, y: 212, dx: 0 });
  F.step(p, p);
  assert.equal(p.kills, 1);
}

// Clearing a sector must not repair damage.
for (let stage = 1; stage < F.zones.length; stage++) {
  const p = F.start(2);
  p.stage = stage;
  p.life = 1;
  p.spares = 1;
  p.transfer = { age: 0, x: p.x, y: p.y };
  for (let i = 0; i < 120; i++) F.step(p, p);
  assert.deepEqual([p.stage, p.life, p.spares], [stage + 1, 1, 1]);
}

// Each aircraft is shot down at zero HP and replaced twice.
for (const [model, craft] of F.craft.entries()) {
  const p = F.start(model);
  const target = { x: 60, y: 200 };
  for (let plane = 0; plane < 3; plane++) {
    assert.equal(p.spares, 2 - plane);
    p.nextWave = Infinity;
    p.life = 1;
    p.bombs = 0;
    p.perks.bomb = plane;
    p.shield = 0;
    p.fire = [p.x, 380].map((x) => ({ x, y: p.y, dx: 0, dy: 0 }));
    p.hazards = [{ kind: "laser", x: 390, y: 0, age: 0, warm: 900, life: 18 }];
    F.step(p, p);
    assert.deepEqual([p.fire.length, p.hazards.length], [1, 1]);
    if (plane === 2) break;
    assert.equal(p.hurt, 260);
    assert.equal(p.outcome, "");
    assert.equal(p.life, craft.life);
    // The replacement brings a full load of bombs, unusable until it arrives.
    const bombs = craft.bombs + plane;
    F.burst(p);
    assert.equal(p.bombs, bombs);
    p.shots = [];
    while (p.respawn) {
      F.step(p, target);
      if (p.respawn) assert.equal(p.shots.length, 0);
    }
    assert.deepEqual([p.x, p.y, p.life, p.shield], [200, 565, craft.life, 180]);
  }
  assert.equal(p.outcome, "lost");
}

// A boss destroyed during a replacement's entry still ends the sector.
{
  const p = F.start();
  p.respawn = 60;
  p.hurt = p.shield = 240;
  p.y = 770;
  p.foes.push({ boss: true, hp: 1, max: 100, x: 200, y: 146, age: 200, next: 999, r: 48 });
  p.shots.push({ x: 200, y: 160, dx: 0 });
  F.step(p, p);
  assert.ok(p.transfer);
  for (let i = 0; i < 120; i++) F.step(p, p);
  assert.deepEqual([p.stage, p.respawn, p.hurt, p.x, p.y], [2, 0, 0, 200, 565]);
}

// Drags outrun keyboard movement so the aircraft stays under the finger.
for (const [model, craft] of F.craft.entries())
  for (const [drag, reach] of [[false, craft.speed], [true, craft.speed * 4]]) {
    const p = F.start(model);
    F.step(p, { x: 380, y: p.y, drag });
    assert.ok(Math.abs(p.x - 200 - reach) < 1e-9);
  }

// Damage removes only the bullet that hit and grants three seconds of safety.
{
  const p = F.start();
  p.nextWave = Infinity;
  p.shield = 0;
  p.fire = [0, 0, 150].map((x) => ({ x: p.x - x, y: p.y, dx: 0, dy: 0 }));
  p.hazards.push({ kind: "laser", x: 40, y: 0, age: 0, warm: 500, life: 18 });
  F.step(p, p);
  assert.deepEqual([p.life, p.fire.length, p.hazards.length, p.hurt], [1, 2, 1, 180]);
  for (let i = 0; i < 179; i++) F.step(p, p);
  assert.deepEqual([p.life, p.spares], [1, 2]);
  F.step(p, p);
  assert.deepEqual([p.life, p.spares], [2, 1]);
}

// One captain per sector: it attacks, retreats before the boss, and pays out.
for (let stage = 1; stage <= F.zones.length; stage++) {
  const p = F.start();
  p.stage = stage;
  p.nextWave = Infinity;
  const captains = new Set();
  let attacks = 0;
  for (let i = 0; i < F.bossAt(stage) - 1; i++) {
    p.shield = 100;
    p.shots = [];
    F.step(p, p);
    for (const e of p.foes) captains.add(e);
    attacks = Math.max(attacks, p.fire.length);
  }
  assert.equal(captains.size, 1);
  assert.ok(attacks >= 5);
  assert.equal(p.foes.length, 0);
  const [captain] = captains;
  Object.assign(captain, { hp: 1, age: 50, y: 135, orbit: 0 });
  p.foes = [captain];
  p.loot = [];
  p.t = 1;
  p.dropCooldown = 500;
  p.shots = [{ x: 200, y: 145, dx: 0 }];
  F.step(p, p);
  assert.equal(p.foes.length, 0);
  assert.equal(p.loot.length, 1);
}

// Captains also attack a pilot hiding at the top of the screen.
for (let stage = 1; stage <= F.zones.length; stage++) {
  const p = F.start();
  p.stage = stage;
  p.t = F.captainAt(stage) - 1;
  p.nextWave = Infinity;
  p.x = 30;
  p.y = 80;
  let threats = 0;
  for (let i = 0; i < 300; i++) {
    F.step(p, { x: 30, y: 80 });
    threats = Math.max(threats, p.fire.length);
  }
  assert.ok(threats > 0);
}

// A cleared sector is graded, then waits for one valid upgrade.
{
  const raw = evaluate();
  const clear = (stats) => {
    const p = raw.start();
    Object.assign(p.stats, stats);
    p.foes.push({ boss: true, hp: 1, max: 100, x: 200, y: 146, age: 200, next: 999, r: 48 });
    p.shots.push({ x: 200, y: 160, dx: 0 });
    raw.step(p, p);
    return p;
  };
  assert.equal(clear({ spawned: 100, kills: 95, captain: true }).report.grade, "S");
  assert.equal(clear({ spawned: 100, kills: 80, hits: 1, captain: true }).report.grade, "A");
  assert.equal(clear({ spawned: 100, kills: 50, hits: 5 }).report.grade, "C");
  for (const perk of ["rapid", "barrier", "bomb"]) {
    const p = clear({ spawned: 10, kills: 10, captain: true });
    for (let i = 0; i < 300; i++) raw.step(p, p);
    assert.deepEqual([p.stage, p.transfer.age], [1, 95]);
    raw.choose(p, "nonsense");
    assert.ok(p.offer);
    raw.choose(p, perk);
    raw.choose(p, perk);
    assert.equal(p.perks[perk], 1);
    while (p.transfer) raw.step(p, p);
    assert.deepEqual([p.stage, p.stats.kills, p.barrier], [2, 0, perk === "barrier" ? 1 : 0]);
    assert.equal(p.bombs, perk === "bomb" ? 4 : 3);
  }
}

// A barrier absorbs one hit without costing health or gun level.
{
  const p = F.start();
  p.nextWave = Infinity;
  p.barrier = 1;
  p.level = 6;
  p.shield = 0;
  p.fire = [{ x: p.x, y: p.y, dx: 0, dy: 0 }];
  F.step(p, p);
  assert.deepEqual([p.life, p.level, p.barrier, p.hurt, p.stats.hits], [2, 6, 0, 180, 0]);
}

// Rapid fire shortens the interval; difficulty scales spares, health and speed.
{
  const volleys = (rapid) => {
    const p = F.start();
    p.nextWave = Infinity;
    p.perks.rapid = rapid;
    let count = 0;
    p.sound = (cue) => (count += cue === "fire");
    for (let i = 0; i < 600; i++) F.step(p, p);
    return count;
  };
  assert.deepEqual([volleys(0), volleys(1), volleys(4)], [100, 110, 140]);
  const modes = [0, 1, 2].map((difficulty) => {
    const p = F.start(0, difficulty);
    p.stage = 10;
    p.t = F.captainAt(10) - 1;
    p.nextWave = Infinity;
    let fastest = 0;
    for (let i = 0; i < 400 && !fastest; i++) {
      p.shield = 9;
      p.shots = [];
      F.step(p, { x: 200, y: 565 });
      for (const b of p.fire) fastest = Math.hypot(b.dx, b.dy);
    }
    return [p.spares, p.foes[0].max, fastest];
  });
  assert.deepEqual(modes.map((m) => m[0]), [3, 2, 2]);
  assert.ok(modes[0][1] < modes[1][1] && modes[1][1] < modes[2][1]);
  assert.ok(modes[0][2] < modes[1][2] && modes[1][2] < modes[2][2]);
}

// Every sector fires more than the one before it, and every mode more than the
// easier one.
{
  const volume = [0, 1, 2].map((difficulty) =>
    F.zones.map((_, i) => {
      const stage = i + 1;
      const p = F.start(0, difficulty);
      p.stage = stage;
      const seen = new Set();
      for (let i = 0; i < F.bossAt(stage) - 1; i++) {
        p.shield = 100;
        F.step(p, { x: 30, y: 540 });
        p.fire.forEach((b) => seen.add(b));
      }
      return Math.round((seen.size * 3600) / F.bossAt(stage));
    }),
  );
  console.log("Enemy shots per minute", volume);
  for (const [difficulty, sectors] of volume.entries())
    for (const [i, count] of sectors.entries()) {
      if (i) assert.ok(count > sectors[i - 1]);
      if (difficulty) assert.ok(count > volume[difficulty - 1][i]);
    }
}

// A fast drag cannot jump over a threat: both ends of the step are clear of it.
for (const threat of ["dart", "laser", "foe"]) {
  const p = F.start(1);
  p.nextWave = Infinity;
  p.shield = 0;
  p.x = 182;
  if (threat === "dart") p.fire.push({ shape: "dart", x: 200, y: p.y, dx: 0, dy: 0 });
  if (threat === "laser")
    p.hazards.push({ kind: "laser", x: 200, y: 0, age: 60, warm: 45, life: 90 });
  if (threat === "foe")
    p.foes.push({ role: "sniper", type: 5, base: 200, x: 199, y: p.y - 4, age: 300, hp: 50, r: 5 });
  F.step(p, { x: 218, y: p.y, drag: true });
  assert.deepEqual([p.x, p.life], [218, 1], threat);
}

// Captains use every attack, including rows that span the screen.
for (let stage = 1; stage <= F.zones.length; stage++) {
  const p = F.start();
  p.stage = stage;
  p.t = F.captainAt(stage) - 1;
  p.nextWave = Infinity;
  let streamed = false,
    row = 0;
  const tick = () => {
    p.shield = 9;
    p.shots = [];
    F.step(p, { x: 200, y: 565 });
  };
  for (let i = 0; i < 1200; i++) {
    tick();
    streamed ||= p.foes[0].stream > 0;
    row = Math.max(row, p.fire.filter((b) => b.dx === 0 && b.shape === "orb").length);
  }
  assert.ok(streamed);
  if (stage !== 3) assert.ok(row >= 8);
  const [captain] = p.foes;
  captain.stream = 50;
  F.burst(p);
  assert.equal(captain.stream, 0);
}

// A new flagship phase opens with a barrage, unless a bomb has just stunned it.
for (const stun of [0, 100]) {
  const p = F.start();
  p.nextWave = Infinity;
  const boss = {
    boss: true, type: 4, hp: 71, max: 100, x: 200, y: 146, r: 48,
    age: 300, next: 9999, round: 0, lull: 500, stun,
  };
  p.foes.push(boss);
  p.shots.push({ x: 200, y: 160, dx: 0, damage: 2 });
  F.step(p, p);
  F.step(p, p);
  assert.equal(F.bossPhase(boss), 2);
  assert.equal(boss.charge > 0, !stun);
}

// Unbroken barrages play out; a bomb cuts one short and stuns the flagship.
for (let stage = 1; stage <= F.zones.length; stage++) {
  for (const bomb of [false, true]) {
    const p = F.start();
    p.stage = stage;
    p.t = F.bossAt(stage) - 1;
    const tick = () => {
      p.shield = 9;
      p.shots = [];
      F.step(p, { x: 200, y: 565 });
    };
    tick();
    const boss = p.foes.find((e) => e.boss);
    for (let i = 0; i < 900 && !boss.stream; i++) tick();
    assert.ok(boss.stream > 0);
    for (let i = 0; i < 60; i++) tick();
    assert.ok(p.fire.length > 40);
    if (bomb) {
      const hp = boss.hp;
      F.burst(p);
      assert.deepEqual([boss.stream, boss.stun, p.fire.length], [0, 150, 0]);
      for (let i = 0; i < 149; i++) tick();
      assert.equal(p.fire.length, 0);
      assert.ok(boss.hp < hp - boss.max * 0.06 && boss.hp > hp - boss.max * 0.12);
      for (let i = 0; i < 60; i++) tick();
      assert.ok(p.fire.length > 0);
    } else {
      for (let i = 0; i < 180; i++) tick();
      assert.equal(boss.stream, 0);
    }
  }
}
