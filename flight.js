// World units are independent of screen pixels. One tick is 1/60 second.
const Flight = (() => {
  const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
  const craft = [
    {
      name: "Kestrel",
      gear: ["Escort", "보조 전투기"],
      speed: 7.2,
      life: 2,
      radius: 4,
      rate: 6,
      damage: 1.25,
      bombs: 3,
      color: "#ffd45b",
    },
    {
      name: "Viper",
      gear: ["Homing", "유도 미사일"],
      speed: 9,
      life: 1,
      radius: 2,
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
      radius: 6,
      rate: 10,
      damage: 1.8,
      bombs: 3,
      color: "#ff8066",
    },
    {
      name: "Phantom",
      gear: ["Laser", "관통 레이저"],
      speed: 8,
      life: 1,
      radius: 1,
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
      radius: 5,
      rate: 7,
      damage: 1.2,
      bombs: 2,
      color: "#54ffbd",
    },
  ];
  // Spare aircraft after the first, and the length of a replacement's entry.
  const spares = 2,
    entry = 80;
  // Touch drags track the finger; keys move at the aircraft's own speed.
  const dragBoost = 4;
  const bossAt = (stage) => (55 + 10 * stage) * 60;
  const phase = (s) => Math.min(2, Math.floor((s.t * 3) / bossAt(s.stage)));
  const zones = [
    {
      name: "Coral Strait",
      ko: "산호 해협",
      types: [3, 3, 4],
      boss: 4,
      title: "TITAN",
    },
    {
      name: "Glacier Run",
      ko: "빙하 협곡",
      types: [5, 6, 3],
      boss: 6,
      title: "SPECTRE",
    },
    {
      name: "Cinder Rift",
      ko: "화산 열곡",
      types: [7, 5, 8],
      boss: 8,
      title: "INFERNO",
    },
    {
      name: "Storm Eye",
      ko: "폭풍의 눈",
      types: [6, 7, 4],
      boss: 5,
      title: "TEMPEST",
    },
    {
      name: "Neon Citadel",
      ko: "네온 요새",
      types: [8, 6, 5],
      boss: 7,
      title: "ECLIPSE",
    },
  ];
  function start(model = 0) {
    return {
      x: 200,
      y: 565,
      model,
      bank: 0,
      upgrade: 0,
      life: craft[model].life,
      spares,
      respawn: 0,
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
      flash: 0,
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
  function hit(s, e, d) {
    const before = e.boss && bossPhase(e);
    if (e.hp <= 0 || s.transfer || s.outcome) return;
    e.hp = Math.round((e.hp - d) * 100) / 100;
    e.blink = 3;
    if (e.boss && e.hp > 0 && before !== bossPhase(e)) {
      explode(s, e.x, e.y, 22);
      e.transition = 40;
      e.next = e.age + 40;
      e.round = 0;
    }
    if (e.hp > 0) return;
    s.sound?.(e.boss ? "bomb" : "blast");
    explode(s, e.x, e.y, e.boss ? 85 : 14);
    s.chain = s.combo ? Math.min(8, s.chain + 1) : 1;
    s.combo = 110;
    s.score += (e.boss ? 2000 : e.heavy ? 250 : 100) * s.chain;
    if (e.boss) {
      s.fire = [];
      s.hazards = [];
      s.special = null;
      s.wave = 35;
      if (s.stage === zones.length) s.outcome = "win";
      else {
        s.transfer = { age: 0, x: s.x, y: s.y };
        s.respawn = 0;
        s.foes = [];
        s.shots = [];
        s.loot = [];
        s.beams = [];
        s.combo = s.flash = s.upgrade = s.shield = 0;
      }
    } else if (
      ++s.kills >= s.nextDrop &&
      !s.dropCooldown &&
      !s.loot.length &&
      e.y > 45 &&
      e.y < 560
    ) {
      const plane = craft[s.model];
      const needs = [];
      if (s.level < 5) needs.push("power");
      if (s.life < plane.life) needs.push("heart");
      if (s.bombs < plane.bombs) needs.push("bomb");
      if (!needs.length) return;
      const type = s.life < plane.life ? "heart" : needs[s.drops % needs.length];
      s.drops++;
      s.nextDrop = s.kills + 14 + 2 * s.stage;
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
    bombTick(s);
  }
  function bombTick(s) {
    const fx = s.special;
    if (!fx) return;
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
            hit(s, e, e.boss ? 45 : 25);
          }
        if (a === 71) for (const e of targets) delete e.pulsed;
        break;
      case 1: // Player-steered ion lance
        if (a % 5 === 0)
          for (const e of targets)
            if (Math.abs(e.x - s.x) < 48 + e.r) hit(s, e, 6);
        break;
      case 2: // Walking carpet barrage
        if (a % 9 === 0) {
          const y = 625 - a * 8.5;
          fx.marks.push({ x: 0, y, at: a });
          for (const e of targets) if (Math.abs(e.y - y) < 78) hit(s, e, 24);
        }
        break;
      case 3: // Gravitational vortex
        for (const e of targets) {
          if (!e.boss) {
            e.x += (200 - e.x) * 0.12;
            e.base += (200 - e.base) * 0.12;
            e.y += (285 - e.y) * 0.1;
          }
          if (a % 8 === 0) hit(s, e, e.boss ? 5 : 3);
        }
        break;
      case 4: // Locked lightning strikes
        if (a % 8 === 0) {
          const e = targets.sort((l, r) => r.y - l.y)[0];
          if (e) {
            fx.marks.push({ x: e.x, y: e.y, at: a });
            hit(s, e, e.boss ? 7 : 20);
          }
        }
    }
  }
  function spawn(s) {
    const zone = zones[s.stage - 1],
      tier = phase(s);
    if (s.t < bossAt(s.stage) - 410 && s.t >= s.nextWave) {
      s.nextWave =
        s.t +
        (s.stage === 1 ? 96 : 88) -
        7 * Math.min(s.stage, 3) +
        3 * Math.max(0, s.stage - 3) -
        8 * tier;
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
        const hp = big ? 32 + 6 * s.stage : dive ? 3 : 10;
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
            (s.stage >= 3 && tier === 2 ? 1 : 0),
          r: heavy ? 21 : 15,
          next: 62 + Math.abs(i) * 14,
          gun:
            i === 0 ||
            (Math.abs(i) === 2 && (w % 3 !== 0 || tier + s.stage >= 3)) ||
            (i === side && tier + s.stage >= 3) ||
            (i === 3 * side && tier + s.stage >= 2),
          skill:
            i === 0 && w % 2 === 1
              ? ["mine", "laser", "seeker"][
                  (Math.floor(w / 2) + s.stage) % Math.min(3, s.stage + tier)
                ]
              : i === 3 * side && w % 2 === 0 && w > 0
                ? "seeker"
                : null,
        });
      }
    }
    if (s.t === bossAt(s.stage)) {
      const hp =
        280 + Math.min(s.stage, 3) * 115 + Math.max(0, s.stage - 3) * 45;
      s.foes.push({
        x: 200,
        y: -60,
        age: 0,
        boss: true,
        type: zone.boss,
        r: 48,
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
        warm: 55 - 5 * s.stage,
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
        warm: 77 - 6 * s.stage,
        life: 14,
      });
    }
  }
  function volley(s, e) {
    const rank = e.boss ? bossPhase(e) : 1;
    if (e.role === "sniper") {
      weapon(s, e, "laser");
      e.next = e.age + 100;
      return;
    }
    if (e.boss) {
      e.round = (e.round || 0) + 1;
      if (s.stage === 4 && e.round % 3 === 0) {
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
      } else if (s.stage === 5 && e.round % 3 === 0) {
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
          : s.stage === 1
            ? 0
            : s.stage === 2
              ? 1
              : Math.floor(e.age / 145) % 3
      : e.type === 6
        ? 1
        : 0;
    const fortress = e.role === "fortress";
    const n = e.boss
      ? pattern === 1
        ? Math.max(13, 11 + rank)
        : 4 + s.stage + rank
      : e.type === 6
        ? 6
        : e.type === 8
          ? 5
          : e.heavy
            ? 3
            : e.type === 5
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
        ? 2.3 + 0.13 * s.stage + 0.28 * (rank - 1)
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
        (0.87 + 0.055 * s.stage + 0.05 * phase(s));
      s.fire.push({
        x: e.x + (e.boss && s.stage === 5 ? (i % 2 ? 36 : -36) : 0),
        y: e.y + 10,
        shape,
        dx: Math.cos(a) * speed,
        dy: Math.sin(a) * speed,
      });
    }
    e.next =
      e.age +
      (e.boss
        ? Math.max(24, 54 - 5 * s.stage - 9 * (rank - 1))
        : e.role === "fortress"
          ? 70
          : 80);
  }
  function mounts(s) {
    if (s.level < 4) return [];
    const wing = s.model === 0 || s.model === 4;
    return (s.level === 5 ? [-1, 1] : [1]).map((side) => ({
      x: clamp(s.x + side * (wing ? 40 : 24), 9, 391),
      y: s.y + (wing ? 19 : -8),
      side,
      wing,
    }));
  }
  function support(s) {
    s.beams = (s.beams || []).filter((b) => --b.life > 0);
    if (s.respawn || s.level < 4 || s.t % [14, 35, 48, 36, 32][s.model] !== 1) return;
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
  function advanceStage(s) {
    const flight = s.transfer;
    const age = ++flight.age;
    updateSparks(s);
    if (s.wave) s.wave--;
    if (age < 96) {
      const progress = clamp((age - 18) / 72, 0, 1);
      s.x = flight.x + (200 - flight.x) * Math.min(1, age / 54);
      s.y = flight.y - (flight.y + 140) * progress ** 2;
      s.bank *= 0.88;
      return;
    }
    if (age === 96) {
      s.stage++;
      s.t = 0;
      s.nextWave = 1;
      s.formation = 0;
      s.bombs = Math.min(craft[s.model].bombs, s.bombs + (s.stage >= 4 ? 3 : 2));
      s.shield = 140;
    }
    s.y = 565 + 205 * ((120 - age) / 24) ** 2;
    if (age === 120) s.transfer = null;
  }
  function step(s, target) {
    if (s.outcome) return;
    if (s.transfer) return advanceStage(s);
    s.t++;
    for (const k of [
      "shield",
      "flash",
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
    if (!s.respawn && s.t % craft[s.model].rate === 1) {
      s.sound?.("fire");
      const shot = (offset, v, dy) =>
        s.shots.push({ x: s.x + offset, y: s.y - dy, dx: v });
      for (const side of [-1, 1]) {
        shot(
          side * (s.model === 2 ? 11 : 7),
          side * [0.04, 0, 0, 0, 0.38][s.model],
          15,
        );
        if (s.level >= 3)
          shot(side * 19, side * [1.5, 1.2, 3.2, 0.5, 2.4][s.model], 8);
      }
      if (s.level >= 2) shot(0, 0, 28);
    }
    spawn(s);
    bombTick(s);
    if (s.transfer || s.outcome) return;
    for (const e of s.foes) {
      if (e.hp <= 0) continue;
      if (e.blink) e.blink--;
      e.age++;
      if (e.boss) {
        e.y = Math.min(146, e.y + 1.8);
        const rank = bossPhase(e);
        if (e.transition) e.transition--;
        e.orbit = (e.orbit || 0) + 0.022 + 0.005 * (rank - 1);
        e.x = 200 + Math.sin(e.orbit) * 125;
        if (rank === 3 && e.age > 115) e.y = 146 + 42 * Math.sin(e.orbit * 2);
      } else if (e.role === "fortress") {
        e.y += 1.6;
        e.x = e.base + 32 * Math.sin(e.age * 0.025);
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
          const speed = 7 + s.stage;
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
      if ((e.gun || e.boss) && e.age >= e.next && (e.boss || e.y < s.y - 35))
        volley(s, e);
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
      (e) => e.hp > 0 && e.y < 750 && (e.role !== "diver" || e.age < 160),
    );
    for (const h of s.hazards) h.age++;
    s.hazards = s.hazards.filter((h) => h.age < h.warm + h.life);
    for (const b of s.fire) {
      if (b.seeker && b.age++ < 68) {
        const a = Math.atan2(s.y - b.y, s.x - b.x);
        b.dx += 0.045 * (3.5 * Math.cos(a) - b.dx);
        b.dy += 0.045 * (3.5 * Math.sin(a) - b.dy);
      }
      b.x += b.dx;
      b.y += b.dy;
    }
    s.fire = s.fire.filter(
      (b) => b.y > -15 && b.y < 715 && b.x > -15 && b.x < 415,
    );
    const radius = craft[s.model].radius;
    if (
      !s.shield &&
      (s.hazards.some(
        (h) =>
          h.age >= h.warm &&
          (h.kind === "laser" ? Math.abs(s.x - h.x) < 10 + radius : near(s, h, 47 + radius)),
      ) ||
        s.fire.some((b) =>
          near(s, b, radius + (b.shape === "shell" ? 7 : b.shape === "dart" ? 4 : 5)),
        ) ||
        s.foes.some((e) => near(s, e, e.r + radius)))
    ) {
      s.sound?.("hurt");
      s.life--;
      s.hazards = [];
      s.shield = 140;
      s.level = Math.max(1, s.level - (s.life % 2 === 0 ? 1 : 0));
      s.flash = 10;
      s.combo = 0;
      explode(s, s.x, s.y, 20);
      s.fire = [];
      if (!s.life) {
        s.sound?.("bomb");
        explode(s, s.x, s.y, 45);
        if (!s.spares) {
          s.outcome = "lost";
          return;
        }
        s.spares--;
        s.life = craft[s.model].life;
        s.respawn = entry;
        s.shield = entry + 140;
        s.x = 200;
        s.y = 770;
        s.bank = 0;
      }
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
          s.bombs = Math.min(craft[s.model].bombs, s.bombs + 1);
        else {
          s.level = Math.min(5, s.level + 1);
          s.upgrade = 35;
        }
        s.score += 350;
        l.y = 800;
      }
    }
    s.loot = s.loot.filter((l) => l.y < 735);
    updateSparks(s);
  }
  function updateSparks(s) {
    for (const p of s.sparks) {
      p.x += p.dx;
      p.y += p.dy;
      p.life--;
    }
    s.sparks = s.sparks.filter((p) => p.life > 0);
  }
  return { craft, zones, start, step, burst, bossAt, phase, bossPhase, mounts };
})();
