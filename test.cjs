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
// Score short horizontal paths by clearance from predicted threats.
function steer(p, boss, altitude = 565) {
  const goal = p.loot[0]?.x ?? boss?.x ??
    p.foes.find((e) => e.role === "captain")?.x ?? 200;
  let best = -Infinity,
    x = goal;
  for (const dest of [
    goal,
    p.x,
    p.x - 35,
    p.x + 35,
    p.x - 85,
    p.x + 85,
    30,
    370,
  ]) {
    if (dest < 18 || dest > 382) continue;
    let score = -Math.abs(dest - goal) * 0.05;
    for (const t of [4, 9, 15, 22, 30]) {
      if (p.shield > t) continue;
      const move = F.craft[p.model].speed * t;
      const px = p.x + Math.max(-move, Math.min(move, dest - p.x));
      function avoid(dx, dy, r) {
        const gap = Math.sqrt(dx * dx + dy * dy) - r;
        if (gap < 25) score -= ((25 - gap) * (gap < 4 ? 10 : 1)) / t;
      }
      for (const b of p.fire)
        avoid(
          px - b.x - b.dx * t,
          altitude - b.y - b.dy * t,
          b.shape === "shell" ? 16 : 12,
        );
      for (const h of p.hazards)
        if (h.age + t >= h.warm - 4)
          avoid(
            px - h.x,
            h.kind === "laser" ? 0 : altitude - h.y,
            h.kind === "laser" ? 16 : 55,
          );
      for (const e of p.foes)
        if (!e.boss) {
          const dive = e.role === "diver";
          avoid(
            px - e.x + (dive ? Math.sin(e.bank) * t * (7 + p.stage) : 0),
            altitude - e.y - t * (dive ? Math.cos(e.bank) * (7 + p.stage) : 2.6),
            dive ? 52 : e.r + 7,
          );
        }
    }
    if (score > best) {
      best = score;
      x = dest;
    }
  }
  return { x, y: altitude };
}
// Optional comparison using identical positions and reaction times for all pilots.
// An aircraft index after --balance limits the run to that aircraft.
const balance = process.argv.indexOf("--balance");
if (balance > 0) {
  const only = process.argv[balance + 1];
  for (const [model, craft] of F.craft.entries()) {
    if (only !== undefined && model !== Number(only)) continue;
    const clears = [0, 0];
    for (const defensive of [false, true]) {
      for (const altitude of [565, 525, 590]) {
        for (const delay of [1, 3, 6, 9]) {
          const p = F.start(model);
          let target;
          for (let i = 0; i < 56000 && !p.outcome; i++) {
            if (i % delay === 0) {
              const boss = p.foes.find(e => e.boss);
              target = steer(p, boss, altitude);
              const burst = defensive
                ? p.fire.some(b => [1, 4, 7, 10, 13].some(t =>
                    Math.hypot(b.x + b.dx * t - p.x, b.y + b.dy * t - p.y) < 16))
                : boss && boss.age > 110 && (F.bossPhase(boss) > 1 || p.life <= 2);
              if (!p.shield && burst) F.burst(p);
            }
            F.step(p, target);
          }
          if (p.outcome === "win") clears[Number(defensive)]++;
        }
      }
    }
    console.log(craft.name, "boss bombs / defensive bombs (12 each)", clears);
  }
}
// Every aircraft must finish the game on Easy and get well into it on Normal.
for (const difficulty of [1, 0]) {
  for (let model = 0; model < F.craft.length; model++) {
    const p = F.start(model, difficulty);
    let bosses = 0;
    const stages = new Set();
    for (let i = 0; i < 56000 && !p.outcome; i++) {
      const boss = p.foes.find((e) => e.boss);
      if (boss) stages.add(p.stage + "-" + F.bossPhase(boss));
      if (boss?.age === 1) bosses++;
      if (
        boss &&
        !p.shield &&
        boss.age > 110 &&
        (F.bossPhase(boss) > 1 || p.life <= 2)
      )
        F.burst(p);
      F.step(p, steer(p, boss));
      assert.ok(p.fire.length < 500 && p.foes.length < 50);
    }
    assert.ok(p.outcome);
    if (difficulty === 1) {
      assert.ok(p.stage >= 3);
      console.log("Normal", F.craft[model].name, p.outcome, "sector", p.stage, p.score);
      continue;
    }
    assert.equal(p.outcome, "win");
    assert.equal(bosses, 5);
    assert.equal(stages.size, 15);
    console.log("Easy clear", F.craft[model].name, p.score);
  }
}
const high = F.start();
high.t = F.bossAt(1) - 1;
for (let i = 0; i < 126; i++) F.step(high, { x: 20, y: 80 });
assert.ok(
  high.fire.length > 0,
  "boss fires even when the pilot flies above it",
);
for (let stage = 1; stage <= 5; stage++) {
  const wave = F.start();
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
  assert.ok(seen.size > [0, 240, 420, 440, 470, 500][stage]);
  assert.ok(seekers.size > [0, 1, 10, 10, 11, 20][stage]);
  assert.deepEqual(types, new Set(F.zones[stage - 1].types));
  assert.ok(wave.drops <= Math.ceil(F.bossAt(stage) / 540));
  F.step(wave, wave);
  assert.ok(wave.foes.some((e) => e.boss));
  console.log("Zone", stage, seen.size, "enemies", wave.drops, "drops");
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
  p.fire = [{ shape: "shell", x: p.x + 12, y: p.y, dx: 0, dy: 0 }];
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
  p.foes.push({ boss: true, hp: 1, max: 100, x: p.x, y: 146, r: 48 });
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
for (let stage = 1; stage <= 4; stage++) {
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
    p.shield = 0;
    p.fire = [p.x, 380].map((x) => ({ x, y: p.y, dx: 0, dy: 0 }));
    p.hazards = [{ kind: "laser", x: 390, y: 0, age: 0, warm: 900, life: 18 }];
    F.step(p, p);
    assert.deepEqual([p.fire.length, p.hazards.length], [1, 1]);
    if (plane === 2) break;
    assert.equal(p.hurt, 260);
    assert.equal(p.outcome, "");
    assert.equal(p.life, craft.life);
    const bombs = p.bombs;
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
for (let stage = 1; stage <= 5; stage++) {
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
  Object.assign(captain, { hp: 1, age: 200, y: 135 });
  p.foes = [captain];
  p.loot = [];
  p.t = 1;
  p.dropCooldown = 500;
  p.shots = [{ x: 200 + Math.sin(201 * 0.021) * 85, y: 145, dx: 0 }];
  F.step(p, p);
  assert.equal(p.foes.length, 0);
  assert.equal(p.loot.length, 1);
}

// Captains also attack a pilot hiding at the top of the screen.
for (let stage = 1; stage <= 5; stage++) {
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

// Grazing pays once per bullet, charges a bomb and respects capacity.
{
  const p = F.start();
  p.nextWave = Infinity;
  p.shield = 0;
  p.bombs = 2;
  const pass = (x = p.x + 17, dy = 9) => {
    p.fire = [{ x, y: p.y - 40, dx: 0, dy }];
    for (let i = 0; i < 12; i++) F.step(p, p);
  };
  pass();
  pass(p.x + 60);
  assert.deepEqual([p.life, p.stats.graze, p.charge, p.score], [2, 1, 1, 200]);
  p.charge = F.grazeGoal - 1;
  pass();
  assert.deepEqual([p.bombs, p.charge], [3, 0]);
  p.charge = F.grazeGoal - 1;
  pass();
  assert.deepEqual([p.bombs, p.charge], [3, F.grazeGoal]);
  p.shield = 50;
  pass();
  assert.equal(p.stats.graze, 3, "no grazing while invulnerable");
  p.shield = 0;
  p.stats.graze = 150;
  const capped = p.score;
  pass();
  assert.deepEqual([p.stats.graze, p.score], [151, capped]);
  pass(p.x);
  assert.deepEqual([p.life, p.stats.graze], [1, 151], "hits are not grazes");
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
    p.stage = 5;
    p.t = F.captainAt(5) - 1;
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
