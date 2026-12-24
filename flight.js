// World units are independent of screen pixels. One tick is 1/60 second.
const Flight = (() => {
  const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
  const craft = [
    {
      name: "Kestrel",
      gear: ["Escort", "보조 전투기"],
      speed: 7.2,
      life: 2,
      radius: 9,
      rate: 6,
      damage: 1.35,
      bombs: 3,
      color: "#ffd45b",
    },
    {
      name: "Viper",
      gear: ["Homing", "유도 미사일"],
      speed: 9,
      life: 2,
      radius: 7,
      rate: 5,
      damage: 1.35,
      bombs: 3,
      color: "#6ffaff",
    },
    {
      name: "Atlas",
      gear: ["Rockets", "폭발 로켓"],
      speed: 5.4,
      life: 3,
      radius: 10,
      rate: 10,
      damage: 3,
      bombs: 3,
      color: "#ff8066",
    },
    {
      name: "Phantom",
      gear: ["Laser", "관통 레이저"],
      speed: 8,
      life: 2,
      radius: 6,
      rate: 8,
      damage: 1.6,
      bombs: 3,
      color: "#e788ff",
    },
    {
      name: "Manta",
      gear: ["Drones", "유도 드론"],
      speed: 6.4,
      life: 2,
      radius: 10,
      rate: 7,
      damage: 1.7,
      bombs: 2,
      color: "#54ffbd",
    },
  ];
  // Multipliers over the base values: enemy bullet speed, reload time,
  // time between waves and enemy health. Reload falls along the
  // five steps of the campaign's difficulty curve.
  // Sparse modes arm fewer escorts, above all while a captain is attacking.
  const modes = [
    { name: "Easy", ko: "쉬움", spares: 3, speed: 0.85, reload: [2.5, 1.75, 1.55, 1.4, 1.3], gap: 1.2, hp: 0.85, sparse: true },
    { name: "Normal", ko: "보통", spares: 2, speed: 1.08, reload: [2.1, 1.35, 1.15, 1.05, 0.9], gap: 0.92, hp: 1, sparse: true },
    { name: "Hard", ko: "어려움", spares: 2, speed: 1.2, reload: [1.15, 0.86, 0.8, 0.72, 0.7], gap: 0.86, hp: 1.15 },
  ];
  const maxLevel = 8;
  // Difficulty climbs evenly from 1 in the first sector to 5 in the last.
  const depth = (s) => 1 + (4 * (s.stage - 1)) / (zones.length - 1);
  // Reads a five-step table at the current depth, between two entries if needed.
  const ramp = (steps, s) => {
    const at = depth(s) - 1,
      i = Math.min(3, Math.floor(at));
    return steps[i] + (steps[i + 1] - steps[i]) * (at - i);
  };
  // Later sectors toughen enemies to match upgraded guns.
  const armor = (s, e) =>
    ramp(e.boss ? [1.9, 3.3, 4, 4.6, 5.2] : major(e) ? [0.75, 1.15, 1.25, 1.35, 1.5] : [1, 1.5, 1.8, 2.2, 2.6], s);
  const perks = ["rapid", "barrier", "bomb"];
  // Length of a replacement aircraft's entry.
  const entry = 80;
  // Touch drags track the finger; keys move at the aircraft's own speed.
  const dragBoost = 4;
  // Invulnerable, blinking ticks after damage. Enemy fire stays in play.
  const recovery = 180;
  const bossAt = (stage) => (55 + 5 * stage) * 60;
  // A captain guards the middle of each sector and retreats if it survives.
  const captainAt = (stage) => Math.floor(bossAt(stage) * 0.45);
  const captainStay = 1800;
  const barrageGap = 660;
  const major = (e) => e.boss || e.role === "captain";
  const phase = (s) => Math.min(2, Math.floor((s.t * 3) / bossAt(s.stage)));
  // `pattern` fixes a flagship's opening attack, `special` adds a heavy weapon
  // and `wings` draws an escort of that type on each side.
  const zones = [
    {
      name: "Coral Strait",
      ko: "산호 해협",
      types: [3, 3, 4],
      boss: 4,
      title: "TITAN",
      captain: { type: 5, title: "RAZOR" },
      pattern: 0,
    },
    {
      name: "Sunset Shoals",
      ko: "노을 여울",
      types: [3, 5, 4],
      boss: 5,
      title: "MIRAGE",
      captain: { type: 7, title: "CORSAIR" },
      pattern: 2,
    },
    {
      name: "Glacier Run",
      ko: "빙하 협곡",
      types: [5, 6, 3],
      boss: 6,
      title: "SPECTRE",
      captain: { type: 8, title: "FROST" },
      pattern: 1,
    },
    {
      name: "Aurora Shelf",
      ko: "오로라 빙붕",
      types: [6, 3, 7],
      boss: 7,
      title: "BOREAS",
      captain: { type: 6, title: "WISP" },
    },
    {
      name: "Cinder Rift",
      ko: "화산 열곡",
      types: [7, 6, 8],
      boss: 8,
      title: "INFERNO",
      captain: { type: 7, title: "EMBER" },
    },
    {
      name: "Ash Veil",
      ko: "잿빛 장막",
      types: [8, 4, 5],
      boss: 4,
      title: "CERBERUS",
      captain: { type: 8, title: "SLAG" },
    },
    {
      name: "Storm Eye",
      ko: "폭풍의 눈",
      types: [6, 7, 4],
      boss: 5,
      title: "TEMPEST",
      captain: { type: 6, title: "GALE" },
      special: "lasers", wings: 6,
    },
    {
      name: "Midnight Reef",
      ko: "심야 산호초",
      types: [6, 8, 5],
      boss: 6,
      title: "LEVIATHAN",
      captain: { type: 5, title: "ABYSS" },
      special: "lasers", wings: 5,
    },
    {
      name: "Neon Citadel",
      ko: "네온 요새",
      types: [8, 6, 5],
      boss: 7,
      title: "ECLIPSE",
      captain: { type: 4, title: "VECTOR" },
      special: "siege", wings: 8,
    },
    {
      name: "Crimson Throne",
      ko: "홍염의 왕좌",
      types: [7, 8, 6],
      boss: 8,
      title: "SOVEREIGN",
      captain: { type: 8, title: "WARDEN" },
      special: "both", wings: 4,
    },
  ];
  const freshStats = () => ({ spawned: 0, kills: 0, hits: 0, captain: false });
  const bombCap = (s) => craft[s.model].bombs + s.perks.bomb;
  function start(model = 0, difficulty = 1) {
    return {
      x: 200,
      y: 565,
      model,
      bank: 0,
      upgrade: 0,
      life: craft[model].life,
      difficulty,
      spares: modes[difficulty].spares,
      perks: { rapid: 0, barrier: 0, bomb: 0 },
      offer: null,
      barrier: 0,
      stats: freshStats(),
      grades: [],
      report: null,
      respawn: 0,
      hurt: 0,
      shield: 105,
      level: 1,
      bombs: craft[model].bombs,
      score: 0,
      stage: 1,
      t: 0,
      kills: 0,
      nextWave: 1,
      formation: 0,
      nextDrop: 10,
      drops: 0,
      dropCooldown: 0,
      hazards: [],
      special: null,
      chain: 0,
      combo: 0,
      wave: 0,
      foes: [],
      shots: [],
      fire: [],
      loot: [],
      sparks: [],
      outcome: "",
    };
  }
  function explode(s, x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        v = 1 + Math.random() * 3;
      s.sparks.push({
        x,
        y,
        dx: Math.cos(a) * v,
        dy: Math.sin(a) * v,
        life: 10 + Math.random() * 16,
      });
    }
  }
  function bossPhase(e) {
    return e.hp <= e.max * 0.35 ? 3 : e.hp <= e.max * 0.7 ? 2 : 1;
  }
  // Kill rate gives up to 60 points, the captain 20 and clean flying 20.
  function report(s) {
    const { spawned, kills, hits, captain } = s.stats;
    const rate = spawned ? Math.min(1, kills / spawned) : 1;
    const points = rate * 60 + (captain ? 20 : 0) + Math.max(0, 20 - 7 * hits);
    const rank = points >= 90 ? 0 : points >= 70 ? 1 : points >= 55 ? 2 : 3;
    const bonus = [30000, 15000, 5000, 0][rank];
    s.report = { stage: s.stage, grade: "SABC"[rank], rate, hits, captain, bonus };
    s.grades.push(s.report.grade);
    s.score += bonus;
  }
  function hit(s, e, d) {
    const before = e.boss && bossPhase(e);
    if (e.hp <= 0 || s.transfer || s.outcome) return;
    if (e.stun) d *= 1.25;
    e.hp = Math.round((e.hp - d) * 100) / 100;
    e.blink = 3;
    if (e.boss && e.hp > 0 && before !== bossPhase(e)) {
      explode(s, e.x, e.y, 22);
      e.transition = 40;
      // A flagship stunned by a bomb skips the barrage of its new phase.
      if (!e.stun) e.lull = 0;
      e.next = e.age + 40;
      e.round = 0;
    }
    if (e.hp > 0) return;
    const captain = e.role === "captain";
    s.sound?.(major(e) ? "bomb" : "blast");
    explode(s, e.x, e.y, e.boss ? 85 : captain ? 50 : 14);
    s.chain = s.combo ? Math.min(8, s.chain + 1) : 1;
    s.combo = 110;
    s.score += (e.boss ? 2000 : captain ? 1000 : e.heavy ? 250 : 100) * s.chain;
    if (!e.boss) s.stats.kills++;
    if (captain) s.stats.captain = true;
    if (e.boss) {
      report(s);
      s.fire = [];
      s.hazards = [];
      s.special = null;
      s.wave = 35;
      if (s.stage === zones.length) {
        s.outcome = "win";
        s.score += 200000 + 50000 * s.spares;
      }
      else {
        s.transfer = { age: 0, x: s.x, y: s.y };
        s.respawn = s.hurt = 0;
        s.foes = [];
        s.shots = [];
        s.loot = [];
        s.beams = [];
        s.combo = s.upgrade = s.shield = 0;
      }
    } else if (
      ++s.kills &&
      (captain ||
        (s.kills >= s.nextDrop &&
          !s.dropCooldown &&
          !s.loot.length &&
          e.y > 45 &&
          e.y < 560))
    ) {
      const plane = craft[s.model];
      const needs = [];
      if (s.level < Math.min(maxLevel, Math.floor(4 + depth(s)))) needs.push("power");
      if (s.life < plane.life) needs.push("heart");
      if (s.bombs < bombCap(s)) needs.push("bomb");
      if (!needs.length) return;
      const type = s.life < plane.life ? "heart" : needs[s.drops % needs.length];
      s.drops++;
      s.nextDrop = s.kills + 14 + Math.round(2 * depth(s));
      s.dropCooldown = 540;
      s.loot.push({ x: e.x, y: e.y, type });
    }
  }
  function burst(s) {
    if (s.transfer || s.respawn || !s.bombs || s.wave || s.outcome) return;
    s.sound?.("bomb");
    s.bombs--;
    s.wave = 72;
    s.fire = [];
    s.hazards = [];
    s.shield = Math.max(s.shield, 95);
    s.special = { x: s.x, y: s.y, age: 0, marks: [] };
    // A bomb breaks a flagship's barrage and leaves it open to extra damage.
    for (const e of s.foes)
      if (e.charge || e.stream) {
        e.charge = e.stream = 0;
        if (e.boss) {
          e.stun = 150;
          e.lull = barrageGap;
        }
        e.next = e.age + 40;
      }
    bombTick(s);
  }
  function bombTick(s) {
    const fx = s.special;
    if (!fx) return;
    // Large aircraft lose a share of their full health, so bombs stay useful.
    const blast = (e, share, d) =>
      hit(s, e, major(e) ? Math.max(d, e.max * share * (e.boss ? 1 : 2)) : d);
    const a = fx.age++;
    if (a >= 72) {
      s.special = null;
      return;
    }
    if (a < 45) {
      s.fire = [];
      s.hazards = [];
    }
    const targets = s.foes.filter((e) => e.hp > 0 && e.y > 0);
    switch (s.model) {
      case 0: // Expanding shock front
        for (const e of targets)
          if (!e.pulsed && Math.hypot(e.x - fx.x, e.y - fx.y) < (a + 1) * 19) {
            e.pulsed = true;
            blast(e, 0.07, 25);
          }
        if (a === 71) for (const e of targets) delete e.pulsed;
        break;
      case 1: // Player-steered ion lance
        if (a % 5 === 0)
          for (const e of targets)
            if (Math.abs(e.x - s.x) < 48 + e.r) blast(e, 0.07 / 15, 6);
        break;
      case 2: // Walking carpet barrage
        if (a % 9 === 0) {
          const y = 625 - a * 8.5;
          fx.marks.push({ x: 0, y, at: a });
          for (const e of targets) if (Math.abs(e.y - y) < 78) blast(e, 0.032, 24);
        }
        break;
      case 3: // Gravitational vortex
        for (const e of targets) {
          if (!major(e)) {
            e.x += (200 - e.x) * 0.12;
            e.base += (200 - e.base) * 0.12;
            e.y += (285 - e.y) * 0.1;
          }
          if (a % 8 === 0) blast(e, 0.07 / 9, 3);
        }
        break;
      case 4: // Locked lightning strikes
        if (a % 8 === 0) {
          const e = targets.sort((l, r) => r.y - l.y)[0];
          if (e) {
            fx.marks.push({ x: e.x, y: e.y, at: a });
            blast(e, 0.07 / 9, 20);
          }
        }
    }
  }
  function spawn(s) {
    const zone = zones[s.stage - 1],
      tier = phase(s),
      level = depth(s);
    if (s.t < bossAt(s.stage) - 410 && s.t >= s.nextWave) {
      const gap =
        (s.stage === 1 ? 112 : 88) -
        7 * Math.min(level, 3) +
        3 * Math.max(0, level - 3) -
        8 * tier;
      s.nextWave = s.t + Math.round(gap * modes[s.difficulty].gap);
      const w = s.formation++,
        side = w % 2 ? 1 : -1;
      // Reinforcements alternate between siege, dive and flanking attacks.
      if (w >= 2 && w % 2 === 0 && (tier + s.stage > 1 || w % 4 === 0)) {
        const role = ["fortress", "diver", "sniper", "diver"][
          Math.floor(w / 2) % 4
        ];
        const x = (Math.floor(w / 8) + w / 2 + s.stage) % 2 ? 320 : 80;
        const big = role === "fortress",
          dive = role === "diver";
        const hp = big ? 32 + 6 * level : dive ? 3 : 10;
        s.foes.push({
          role,
          type: big ? 8 : dive ? 7 : 5,
          x,
          base: x,
          y: -48,
          age: 0,
          heavy: big,
          hp,
          max: hp,
          r: big ? 34 : dive ? 12 : 18,
          gun: !dive,
          next: 90,
        });
      }
      const { sparse } = modes[s.difficulty];
      const heat = tier + level - (sparse ? 2 : 0);
      const quiet = sparse && s.foes.some((e) => e.role === "captain");
      const center = [200, 137, 263, 200, 145, 255][w % 6];
      for (let i = -3; i <= 3; i++) {
        const type = zone.types[(w + Math.abs(i)) % 3];
        const heavy = type === 4 || type === 8;
        if (heavy && Math.abs(i) > 1) continue;
        const base = center + i * 39;
        s.foes.push({
          type,
          x: base,
          base,
          y: -30 - 27 * Math.abs(i),
          age: 0,
          side,
          heavy,
          hp:
            (heavy ? 9 : type === 6 ? 4 : 2) +
            (level >= 3 && tier === 2 ? 1 : 0),
          r: heavy ? 21 : 15,
          next: 62 + Math.abs(i) * 14,
          gun:
            i === 0 ||
            (!quiet &&
              ((Math.abs(i) === 2 && (w % 3 !== 0 || heat >= 3) && (!sparse || i === 2 * side || heat >= 3)) ||
                (i === side && heat >= 3) ||
                (i === 3 * side && heat >= 2))),
          skill:
            i === 0 && w % 2 === 1
              ? ["mine", "laser", "seeker"][
                  (Math.floor(w / 2) + s.stage) % Math.min(3, Math.floor(level) + tier)
                ]
              : i === 3 * side && w % 2 === 0 && w > 0
                ? "seeker"
                : null,
        });
      }
    }
    if (s.t === captainAt(s.stage)) {
      const hp = 210 + 50 * level;
      s.foes.push({
        role: "captain",
        type: zone.captain.type,
        x: 200,
        y: -60,
        age: 0,
        gun: true,
        hp,
        max: hp,
        r: 34,
        orbit: 0,
        round: 0,
        next: 100,
      });
    }
    if (s.t === bossAt(s.stage)) {
      const hp =
        280 + Math.min(level, 3) * 115 + Math.max(0, level - 3) * 45;
      s.foes.push({
        x: 200,
        y: -60,
        age: 0,
        boss: true,
        type: zone.boss,
        r: 48,
        round: 0,
        lull: barrageGap / 2,
        hp,
        max: hp,
        next: 125,
      });
    }
  }
  function weapon(s, e, kind) {
    if (kind === "seeker") {
      s.fire.push({ x: e.x, y: e.y, dx: 0, dy: 2.8, age: 0, seeker: true });
    } else if (kind === "laser") {
      s.hazards.push({
        kind,
        x: s.x,
        y: 0,
        age: 0,
        warm: Math.round(55 - 5 * depth(s)),
        life: 18,
      });
    } else {
      s.hazards.push({
        kind,
        x: s.x,
        y: s.y,
        fromX: e.x,
        fromY: e.y,
        age: 0,
        warm: Math.round(77 - 6 * depth(s)),
        life: 14,
      });
    }
  }
  function attack(s, e, pattern) {
    const { speed, reload } = modes[s.difficulty],
      before = s.fire.length;
    pattern(s, e);
    if (pattern === volley)
      e.next = e.age + Math.round((e.next - e.age) * ramp(reload, s));
    for (const b of s.fire.slice(before)) {
      b.dx *= speed;
      b.dy *= speed;
    }
  }
  // Rotating arms of fire, used by captains briefly and by flagship barrages.
  function stream(s, e) {
    e.stream--;
    if (e.stream % (e.boss ? 5 : modes[s.difficulty].sparse ? 8 : 6)) return;
    const arms = e.boss ? 4 + Math.ceil(depth(s) / 2) : 3;
    const turn = e.age * 0.045 * (e.round % 2 ? 1 : -1);
    const push = (a, v, shape) =>
      s.fire.push({ x: e.x, y: e.y, shape, dx: Math.cos(a) * v, dy: Math.sin(a) * v });
    for (let i = 0; i < arms; i++) push(turn + (i * Math.PI * 2) / arms, 2.4, "diamond");
    if (e.boss && e.stream % 20 === 0)
      for (const offset of [-0.22, 0, 0.22])
        push(Math.atan2(s.y - e.y, s.x - e.x) + offset, 3.5, "orb");
  }
  // Each sector's captain cycles through four attacks, some combined.
  const drills = [
    ["fan", "darts", "stream", "curtain"],
    ["fan", "shells", "stream", "curtain"],
    ["rings", "darts", "stream", "mine fan"],
    ["rings", "seekers fan", "stream", "curtain"],
    ["shells", "mine darts", "curtain", "stream"],
    ["mine shells", "rings", "stream", "curtain"],
    ["lasers darts", "rings", "stream", "curtain"],
    ["seekers fan", "rings", "stream", "curtain darts"],
    ["seekers rings", "lasers fan", "stream", "curtain darts"],
    ["lasers rings", "seekers fan", "stream", "curtain darts"],
  ];
  function captainVolley(s, e) {
    const aimed = Math.atan2(s.y - e.y, s.x - e.x);
    const spread = (n, gap, speed, shape, from = aimed) => {
      for (let i = 0; i < n; i++) {
        const a = from + (i - (n - 1) / 2) * gap;
        s.fire.push({
          x: e.x,
          y: e.y + 10,
          shape,
          dx: Math.cos(a) * speed,
          dy: Math.sin(a) * speed,
        });
      }
    };
    const attacks = {
      fan: () => spread(7, 0.2, 3, "orb"),
      darts: () => spread(3, 0.13, 4.7, "dart"),
      shells: () => spread(5, 0.32, 2.3, "shell"),
      rings: () => {
        spread(12, Math.PI / 6, 2, "diamond", e.age);
        spread(12, Math.PI / 6, 2.9, "diamond", e.age + 0.26);
      },
      // A falling row with one opening, two columns wide.
      curtain: () => {
        const open = (e.round * 5) % 9;
        for (let i = 0; i < 10; i++)
          if (i !== open && i !== open + 1)
            s.fire.push({ x: 20 + i * 40, y: e.y, shape: "orb", dx: 0, dy: 2.7 });
      },
      mine: () => weapon(s, e, "mine"),
      lasers: () => {
        for (const side of [-1, 1]) {
          weapon(s, e, "laser");
          s.hazards.at(-1).x += side * 48;
        }
      },
      seekers: () => {
        for (const side of [-1, 1]) {
          weapon(s, e, "seeker");
          s.fire.at(-1).x += side * 26;
        }
      },
      stream: () => (e.stream = 72),
    };
    for (const name of drills[s.stage - 1][e.round++ % 4].split(" ")) attacks[name]();
    e.next = e.age + (e.hp <= e.max / 2 ? 38 : 54) + (e.stream || 0);
  }
  function volley(s, e) {
    if (e.role === "captain") return captainVolley(s, e);
    const rank = e.boss ? bossPhase(e) : 1;
    const level = depth(s),
      { pattern: opening, special } = zones[s.stage - 1];
    if (e.role === "sniper") {
      weapon(s, e, "laser");
      e.next = e.age + 100;
      return;
    }
    if (e.boss) {
      e.round = (e.round || 0) + 1;
      if (["lasers", "both"].includes(special) && e.round % 3 === 0) {
        for (const offset of [-62, 62]) {
          const x = s.x + offset;
          if (x > 0 && x < 400)
            s.hazards.push({
              kind: "laser",
              x,
              y: 0,
              age: 0,
              warm: 42,
              life: 18,
            });
        }
      } else if (["siege", "both"].includes(special) && e.round % 3 === (special === "both" ? 1 : 0)) {
        weapon(s, e, "mine");
        weapon(s, e, "seeker");
      } else if (e.round % (rank === 3 ? 2 : 4 - rank) === 0)
        weapon(
          s,
          e,
          ["mine", "laser", "seeker"][
            (s.stage - 1 + Math.floor(e.round / 6)) % 3
          ],
        );
    } else if (e.skill) {
      weapon(s, e, e.skill);
      e.skill = null;
      e.next = e.age + 105;
      return;
    }
    const aimed = Math.atan2(s.y - e.y, s.x - e.x);
    const pattern = e.boss
      ? rank === 3
        ? e.round % 3
        : rank === 2
          ? e.round % 2
            ? 1
            : 2
          : (opening ?? Math.floor(e.age / 145) % 3)
      : e.type === 6
        ? 1
        : 0;
    const fortress = e.role === "fortress";
    const n = e.boss
      ? pattern === 1
        ? Math.max(13, 11 + rank)
        : 4 + Math.round(level) + rank
      : e.type === 6
        ? Math.round(2.4 + 0.9 * level)
        : e.type === 8
          ? 5
          : e.heavy
            ? 3
            : e.type === 5
              ? 2
              : e.type === 7 && level > 2.5
                ? 2
                : 1;
    const spacing = fortress ? 0.38 : e.boss ? (rank > 1 ? 0.29 : 0.22) : 0.25;
    for (let i = 0; i < n; i++) {
      const a =
        pattern === 1
          ? (i * Math.PI * 2) / n + e.age * 0.01
          : (pattern === 2
              ? Math.PI / 2 + Math.sin(e.age * 0.04) * 0.45
              : aimed) +
            (i - (n - 1) / 2) * spacing;
      const v = e.boss
        ? 2.3 + 0.13 * level + 0.28 * (rank - 1)
        : e.type === 7
          ? 4.2
          : e.type === 6 || e.type === 8
            ? 1.9
            : 2.65;
      const shape =
        fortress || (e.boss && rank > 1 && i % 5 === 0)
          ? "shell"
          : e.type === 7 ||
              e.type === 5 ||
              (e.boss && rank === 3 && pattern !== 1)
            ? "dart"
            : pattern === 1
              ? "diamond"
              : "orb";
      const speed =
        (shape === "shell" ? 2.1 : shape === "dart" ? Math.max(v, 4.4) : v) *
        (0.87 + 0.055 * level + 0.05 * phase(s));
      s.fire.push({
        x: e.x + (e.boss && ["siege", "both"].includes(special) ? (i % 2 ? 36 : -36) : 0),
        y: e.y + 10,
        shape,
        dx: Math.cos(a) * speed,
        dy: Math.sin(a) * speed,
      });
    }
    e.next =
      e.age +
      (e.boss
        ? Math.max(24, 54 - 5 * level - 9 * (rank - 1))
        : e.role === "fortress"
          ? 70
          : 80);
  }
  function mounts(s) {
    if (s.level < 4) return [];
    const wing = s.model === 0 || s.model === 4;
    return (s.level >= 5 ? [-1, 1] : [1]).map((side) => ({
      x: clamp(s.x + side * (wing ? 40 : 24), 9, 391),
      y: s.y + (wing ? 19 : -8),
      side,
      wing,
    }));
  }
  function support(s) {
    s.beams = (s.beams || []).filter((b) => --b.life > 0);
    if (s.respawn || s.level < 4) return;
    const pace = [14, 35, 48, 36, 32][s.model];
    if (s.t % (s.level >= 7 ? Math.round(pace * 0.65) : pace) !== 1) return;
    const kind = ["escort", "guided", "rocket", "beam", "drone"][s.model];
    for (const m of mounts(s)) {
      if (s.transfer || s.outcome) return;
      if (kind === "beam") {
        s.beams.push({ x: m.x, y: m.y, life: 7 });
        for (const e of s.foes)
          if (e.y < m.y && Math.abs(e.x - m.x) < e.r + 4) hit(s, e, 4);
      } else
        s.shots.push({
          ...m,
          kind,
          dx: kind === "drone" ? -m.side * 2 : 0,
          damage: [1.5, 3, 6, 0, 2.5][s.model],
        });
    }
  }
  function choose(s, perk) {
    if (!s.offer?.includes(perk)) return;
    s.perks[perk]++;
    if (perk === "bomb") s.bombs++;
    s.offer = null;
  }
  function advanceStage(s) {
    if (s.offer) return;
    const flight = s.transfer;
    const age = ++flight.age;
    updateSparks(s);
    if (s.wave) s.wave--;
    if (age < 96) {
      const progress = clamp((age - 18) / 72, 0, 1);
      s.x = flight.x + (200 - flight.x) * Math.min(1, age / 54);
      s.y = flight.y - (flight.y + 140) * progress ** 2;
      s.bank *= 0.88;
      if (age === 95) s.offer = perks;
      return;
    }
    if (age === 96) {
      s.stage++;
      s.t = 0;
      s.nextWave = 1;
      s.formation = 0;
      s.bombs = Math.min(bombCap(s), s.bombs + (depth(s) >= 4 ? 3 : 2));
      s.barrier = s.perks.barrier;
      s.stats = freshStats();
      s.shield = 140;
    }
    s.y = 565 + 205 * ((120 - age) / 24) ** 2;
    if (age === 120) s.transfer = null;
  }
  function step(s, target) {
    if (s.outcome) return;
    if (s.transfer) return advanceStage(s);
    s.t++;
    const fromX = s.x,
      fromY = s.y;
    for (const k of [
      "shield",
      "hurt",
      "wave",
      "combo",
      "upgrade",
      "dropCooldown",
    ])
      if (s[k]) s[k]--;
    if (s.respawn) {
      // The replacement waits below the screen, then climbs into position.
      s.respawn--;
      s.y = 565 + 205 * Math.min(1, s.respawn / 30) ** 2;
    } else {
      const dx = target.x - s.x,
        dy = target.y - s.y,
        reach = craft[s.model].speed * (target.drag ? dragBoost : 1),
        m = Math.min(1, reach / (Math.hypot(dx, dy) || 1));
      s.x = clamp(s.x + dx * m, 18, 382);
      s.y = clamp(s.y + dy * m, 80, 594);
      s.bank += (clamp(dx / 18, -1, 1) - s.bank) * 0.16;
    }
    const volleys = (t) =>
      Math.floor((t * (1 + 0.1 * s.perks.rapid)) / craft[s.model].rate);
    if (!s.respawn && volleys(s.t - 1) !== volleys(s.t - 2)) {
      s.sound?.("fire");
      const shot = (offset, v, dy) =>
        s.shots.push({
          x: s.x + offset,
          y: s.y - dy,
          dx: v,
          hot: s.level >= maxLevel,
          damage: craft[s.model].damage * (s.level >= maxLevel ? 1.3 : 1),
        });
      for (const side of [-1, 1]) {
        shot(
          side * (s.model === 2 ? 11 : 7),
          side * [0.04, 0, 0, 0, 0.38][s.model],
          15,
        );
        if (s.level >= 3)
          shot(side * 19, side * [1.5, 1.2, 2.2, 0.5, 1.6][s.model], 8);
        if (s.level >= 6)
          shot(side * 28, side * [2.6, 2.2, 3.4, 1, 2.8][s.model], 2);
      }
      if (s.level >= 2) shot(0, 0, 28);
    }
    const known = s.foes.length;
    spawn(s);
    for (const e of s.foes.slice(known)) {
      if (!e.boss) s.stats.spawned++;
      e.hp = Math.max(1, Math.round(e.hp * modes[s.difficulty].hp * armor(s, e)));
      if (e.max) e.max = e.hp;
    }
    bombTick(s);
    if (s.transfer || s.outcome) return;
    for (const e of s.foes) {
      if (e.hp <= 0) continue;
      if (e.blink) e.blink--;
      e.age++;
      if (e.boss) {
        if (e.stun) {
          if (--e.stun === 0) e.next = e.age + 30;
          continue;
        }
        // Flagships charge, then sweep the screen, at each phase and on a timer.
        if (e.charge) {
          if (--e.charge === 0) e.stream = 240;
        } else if (!e.stream && e.age > 115 && --e.lull < 0) {
          e.charge = 70;
          e.lull = barrageGap;
        }
        e.y = Math.min(146, e.y + 1.8);
        const rank = bossPhase(e);
        if (e.transition) e.transition--;
        e.orbit = (e.orbit || 0) + 0.022 + 0.005 * (rank - 1);
        e.x = 200 + Math.sin(e.orbit) * 125;
        if (rank === 3 && e.age > 115) e.y = 146 + 42 * Math.sin(e.orbit * 2);
      } else if (e.role === "fortress") {
        e.y += 1.6;
        e.x = e.base + 32 * Math.sin(e.age * 0.025);
      } else if (e.role === "captain") {
        e.y = e.age > captainStay ? e.y - 3
          : e.age < 96 ? Math.min(135, e.y + 2)
          : 135 + Math.sin(e.orbit * 1.7) * 32;
        if (e.age >= 96) e.orbit += e.hp <= e.max / 2 ? 0.032 : 0.021;
        e.x = 200 + Math.sin(e.orbit) * 100;
      } else if (e.role === "sniper") {
        e.y += e.age < 82 ? 2.1 : e.age < 200 ? 0.35 : 4;
        e.x += e.base > 200 ? -1 : 1;
      } else if (e.role === "diver") {
        if (e.age <= 48) {
          e.y += 3;
          e.tx = s.x;
          e.ty = s.y;
          e.bank = Math.atan2(e.x - e.tx, e.ty - e.y);
        } else {
          const speed = 7 + depth(s);
          e.x -= Math.sin(e.bank) * speed;
          e.y += Math.cos(e.bank) * speed;
          if (
            Math.hypot(e.x - s.x, e.y - s.y) < 46 ||
            Math.hypot(e.x - e.tx, e.y - e.ty) < 12
          ) {
            explode(s, e.x, e.y, 22);
            s.hazards.push({
              kind: "mine",
              x: e.x,
              y: e.y,
              fromX: e.x,
              fromY: e.y,
              age: 0,
              warm: 9,
              life: 12,
            });
            e.hp = 0;
          }
        }
      } else {
        const old = e.x;
        e.y += [0, 0, 0, 2.55, 2.05, 3.65, 2.3, 2.9, 2.1][e.type];
        if (e.type === 7 && e.age < 125)
          e.x += clamp((s.x - e.x) * 0.012, -1.6, 1.6);
        else if (e.type !== 7) {
          const drift =
            e.type === 5
              ? Math.sin(e.age * 0.062) * 48
              : e.type === 6
                ? Math.sin(e.age * 0.022) * 62
                : e.type === 8
                  ? Math.sin(e.age * 0.026) * 86
                  : Math.sin(e.age * 0.028) * (e.heavy ? 25 : 48);
          e.x = clamp(e.base + e.side * drift, 16, 384);
        }
        e.bank = (e.x - old) * 0.09;
      }
      if (e.stream) {
        attack(s, e, stream);
        if (!e.stream) e.next = e.age + 45;
      } else if (
        !e.charge &&
        (e.gun || e.boss) &&
        !(e.role === "captain" && e.age > captainStay) &&
        e.age >= e.next && (major(e) || e.y < s.y - 35))
        attack(s, e, volley);
    }
    support(s);
    if (s.transfer || s.outcome) return;
    const near = (a, b, r) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r;
    for (const b of s.shots) {
      if (b.kind === "guided" || b.kind === "drone") {
        let nearest = Infinity;
        for (const e of s.foes) {
          if (e.hp <= 0 || e.y >= b.y || e.y < 0) continue;
          const d = Math.hypot(e.x - b.x, e.y - b.y);
          if (d < nearest) {
            nearest = d;
            b.dx = clamp(((e.x - b.x) * 9) / (b.y - e.y), -6, 6);
          }
        }
      }
      b.y -= b.kind ? 9 : s.model === 3 ? 14 : 10;
      b.x += b.dx;
      for (const e of s.foes)
        if (e.hp > 0 && near(b, e, e.r + 3) && !b.pierced?.includes(e)) {
          hit(s, e, b.damage ?? craft[s.model].damage);
          if (s.transfer || s.outcome) return;
          if (b.kind === "rocket") {
            explode(s, b.x, b.y, 12);
            for (const other of s.foes)
              if (other !== e && near(b, other, 62)) hit(s, other, 3);
          }
          if (s.model === 3) {
            (b.pierced ??= []).push(e);
            continue;
          }
          b.y = -50;
          break;
        }
    }
    s.shots = s.shots.filter((b) => b.y > -20 && b.x > 0 && b.x < 400);
    s.foes = s.foes.filter(
      (e) =>
        e.hp > 0 &&
        e.y < 750 &&
        (e.role !== "diver" || e.age < 160) &&
        (e.role !== "captain" || e.age < captainStay || e.y > -60),
    );
    for (const h of s.hazards) h.age++;
    s.hazards = s.hazards.filter((h) => h.age < h.warm + h.life);
    for (const b of s.fire) {
      if (b.seeker && b.age++ < 68) {
        const a = Math.atan2(s.y - b.y, s.x - b.x);
        const v = 3.5 * modes[s.difficulty].speed;
        b.dx += 0.045 * (v * Math.cos(a) - b.dx);
        b.dy += 0.045 * (v * Math.sin(a) - b.dy);
      }
      b.x += b.dx;
      b.y += b.dy;
    }
    s.fire = s.fire.filter(
      (b) => b.y > -15 && b.y < 715 && b.x > -15 && b.x < 415,
    );
    const radius = craft[s.model].radius;
    const reach = (b) =>
      radius + (b.shape === "shell" ? 7 : b.shape === "dart" ? 4 : 5);
    // Compare whole paths: a fast drag must not jump over anything in one tick.
    const crossed = (o, r, dx = 0, dy = 0) => {
      const ax = fromX - o.x + dx,
        ay = fromY - o.y + dy,
        u = s.x - o.x - ax,
        v = s.y - o.y - ay,
        k = clamp(-(ax * u + ay * v) / (u * u + v * v || 1), 0, 1);
      return (ax + k * u) ** 2 + (ay + k * v) ** 2 < r * r;
    };
    const struck = s.shield
      ? -1
      : s.fire.findIndex((b) => crossed(b, reach(b), b.dx, b.dy));
    if (
      !s.shield &&
      (struck >= 0 ||
        s.hazards.some(
          (h) =>
            h.age >= h.warm &&
            (h.kind === "laser"
              ? crossed({ x: h.x, y: s.y }, 10 + radius, 0, s.y - fromY)
              : crossed(h, 47 + radius)),
        ) ||
        s.foes.some((e) => crossed(e, e.r + radius)))
    ) {
      s.sound?.("hurt");
      s.shield = s.hurt = recovery;
      explode(s, s.x, s.y, 20);
      if (struck >= 0) s.fire.splice(struck, 1);
      if (s.barrier) s.barrier--;
      else damage(s);
      if (s.outcome) return;
    }
    for (const l of s.loot) {
      l.y += 2.2;
      if (s.respawn) continue;
      if (near(s, l, 95)) {
        l.x += (s.x - l.x) * 0.085;
        l.y += (s.y - l.y) * 0.085;
      }
      if (near(s, l, 28)) {
        s.sound?.("bonus");
        if (l.type === "heart")
          s.life = Math.min(craft[s.model].life, s.life + 1);
        else if (l.type === "bomb")
          s.bombs = Math.min(bombCap(s), s.bombs + 1);
        else {
          s.level = Math.min(maxLevel, s.level + 1);
          s.upgrade = 35;
        }
        s.score += 350;
        l.y = 800;
      }
    }
    s.loot = s.loot.filter((l) => l.y < 735);
    updateSparks(s);
  }
  function damage(s) {
    s.life--;
    s.stats.hits++;
    s.level = Math.max(1, s.level - (s.life % 2 === 0 ? 1 : 0));
    s.combo = 0;
    if (s.life) return;
    s.sound?.("bomb");
    explode(s, s.x, s.y, 45);
    if (!s.spares) {
      s.outcome = "lost";
      return;
    }
    s.spares--;
    s.life = craft[s.model].life;
    s.bombs = bombCap(s);
    s.respawn = entry;
    s.shield = s.hurt = entry + recovery;
    s.x = 200;
    s.y = 770;
    s.bank = 0;
  }
  function updateSparks(s) {
    for (const p of s.sparks) {
      p.x += p.dx;
      p.y += p.dy;
      p.life--;
    }
    s.sparks = s.sparks.filter((p) => p.life > 0);
  }
  return { craft, modes, zones, maxLevel, choose, start, step, burst, bossAt, captainAt, depth, phase, bossPhase, mounts };
})();
