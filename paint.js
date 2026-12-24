// Draw in logical units, with a high-resolution backing surface.
const Paint = (() => {
  const canvas = document.querySelector("canvas");
  canvas.width = 800;
  canvas.height = 1400;
  const c = canvas.getContext("2d", { alpha: false });
  c.scale(2, 2);
  c.imageSmoothingQuality = "high";
  const ocean = new Image(),
    atlas = new Image();
  ocean.src = "ocean.jpg";
  atlas.src = "squad.webp";
  const aces = new Image();
  aces.src = "aces.webp";
  const badges = new Image();
  badges.src = "pickups.svg";
  const tau = Math.PI * 2;
  function box(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function disc(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fill();
  }
  function ring(x, y, r, color, width = 2) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.stroke();
  }
  function text(str, x, y, size, color = "#fff", align = "center") {
    c.textAlign = align;
    c.font = "900 " + size + "px Arial,sans-serif";
    c.fillStyle = "#032744";
    c.fillText(str, x, y + 1.5);
    c.fillStyle = color;
    c.fillText(str, x, y);
  }
  function glow(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color + "00");
    disc(x, y, r, g);
  }
  // Cache city blocks and lights once for mobile scrolling.
  let city;
  function skyline(t) {
    if (!city) {
      city = document.createElement("canvas");
      city.width = 400;
      city.height = 800;
      const g = city.getContext("2d");
      let seed = 43;
      const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      g.fillStyle = "#281c4a";
      g.fillRect(0, 0, 400, 800);
      for (let x = 0; x < 400; x += 80) {
        g.fillStyle = "#6b4ead";
        g.fillRect(x, 0, 2, 800);
        for (let y = 0; y < 800; y += 100) {
          g.fillStyle = "#b35290";
          g.fillRect(x, y, 80, 1);
          for (let k = 0; k < 4; k++) {
            const a = x + 6 + 36 * (k % 2),
              b = y + 6 + 46 * Math.floor(k / 2);
            const height = rand() * 14;
            g.fillStyle = "#0a102c";
            g.fillRect(a, b, 30, 40);
            g.fillStyle = rand() > 0.5 ? "#22436b" : "#392d61";
            g.fillRect(a, b, 30, 40 - height);
            g.fillStyle = rand() > 0.5 ? "#38b2cf" : "#fb72bd";
            g.fillRect(a, b, 1, 40 - height);
            for (let i = 0; i < 6; i++)
              for (let j = 0; j < 3; j++)
                if (rand() > 0.48)
                  g.fillRect(a + 3 + i * 4, b + 39 - j * 4, 2, 1);
            g.fillStyle = "#141e42";
            g.fillRect(a + 6, b + 5, 12, 14);
          }
        }
      }
    }
    const offset = t % 800;
    for (const y of [offset - 800, offset]) c.drawImage(city, 0, y);
    box(0, 0, 400, 700, "#16073555");
  }
  // Background panel, or the city, with a tint and weather for each sector.
  const looks = [
    { panel: 0, dust: "#bdfff788" },
    { panel: 0, haze: "#6e2c26", dust: "#ffe0a8aa" },
    { panel: 1 },
    { panel: 1, tint: "#4a5aa8", weather: "aurora" },
    { panel: 2, weather: "embers", cloud: "#a77696" },
    { panel: 2, tint: "#a39a94", weather: "ash", cloud: "#b9b0aa" },
    { panel: 0, weather: "storm" },
    { panel: 0, tint: "#3a4f9e", dust: "#5dffd8cc" },
    { city: true },
    { city: true, tint: "#ff6a5a", weather: "embers", cloud: "#c25a5a" },
  ];
  function scenery(stage, t, title) {
    const { panel, city, tint, haze, weather, dust, cloud } = looks[stage - 1];
    box(0, 0, 400, 700, "#125473");
    if (city) skyline(t);
    else if (ocean.naturalWidth) {
      const top = (title ? 80 + t * 0.25 : t * 0.94) % 1600;
      for (let i = -2; i <= 0; i++) {
        const y = top + i * 800;
        if (y > 700 || y < -800) continue;
        c.save();
        c.translate(0, y + (i % 2 ? 800 : 0));
        c.scale(1, i % 2 ? -1 : 1);
        c.drawImage(
          ocean,
          panel * 512 + 4,
          0,
          504,
          1024,
          0,
          0,
          400,
          801,
        );
        c.restore();
      }
    }
    if (tint) {
      c.globalCompositeOperation = "multiply";
      box(0, 0, 400, 700, tint);
      c.globalCompositeOperation = "source-over";
    }
    if (haze) {
      c.globalCompositeOperation = "lighter";
      box(0, 0, 400, 700, haze);
      c.globalCompositeOperation = "source-over";
    }
    box(0, 0, 400, 700, title ? "#021b3138" : "#04183959");
    if (weather === "aurora")
      for (let j = 0; j < 3; j++) {
        // Swaying curtains of light, drawn as soft-edged strips.
        const g = c.createLinearGradient(0, 0, 110, 0),
          hue = ["#52ffc0", "#7a9bff", "#c07aff"][j];
        g.addColorStop(0, hue + "00");
        g.addColorStop(0.35, hue + "66");
        g.addColorStop(1, hue + "00");
        c.fillStyle = g;
        for (let y = 0; y < 700; y += 10) {
          const x = 20 + j * 125 + 46 * Math.sin(y * 0.008 + t * 0.006 + j * 2);
          c.translate(x, 0);
          c.fillRect(0, y, 110, 10);
          c.translate(-x, 0);
        }
      }
    if (weather === "storm") {
      box(0, 0, 400, 700, "#16153899");
      for (let j = 0; j < 70; j++) {
        const y = ((j * 97 + t * 9) % 740) - 30,
          x = (j * 251 - y * 0.24 + 400) % 400;
        line(x, y, x - 5, y + 22, 1, "#b7d8ff52");
      }
      c.globalAlpha = 0.18;
      for (let j = 0; j < 12; j++)
        glow(
          200 + 185 * Math.cos(j * 0.52 + t * 0.004),
          300 + 220 * Math.sin(j * 0.52 + t * 0.004),
          140,
          "#a4a3e9",
        );
      c.globalAlpha = 1;
    }
    for (let j = 0; j < 45; j++) {
      const y = ((j * 117 + t * (weather === "embers" ? -1 : 1.45) + 80000) % 800) - 50;
      const x = (j * 279 + Math.sin(t * 0.009 + j) * 19) % 400;
      if (weather === "embers") glow(x, y, 3 + (j % 5), "#ff9135");
      else
        disc(
          x,
          y,
          ((j % 3) * 0.52 + 0.35) * (weather === "ash" ? 2 : 1),
          weather === "ash" ? "#d8d0c8aa" : dust || "#ffffffae",
        );
    }
    for (let j = 0; j < 6; j++) {
      const y = ((j * 189 + t * 1.7) % 1150) - 190,
        x = j % 2 ? 385 : 8;
      c.globalAlpha = 0.16;
      for (let k = 0; k < 6; k++)
        glow(
          x + Math.sin(k * 32) * 42,
          y + k * 12,
          72,
          cloud || "#cfe8ff",
        );
      c.globalAlpha = 1;
    }
  }
  function craft(id, x, y, w, roll = 0, bad = false, placeholder = true) {
    c.save();
    c.translate(x, y);
    c.rotate(roll + (bad ? Math.PI : 0));
    if (!bad && id >= 3 && aces.naturalWidth) {
      const half = aces.naturalWidth / 2;
      c.drawImage(
        aces,
        (id - 3) * half,
        0,
        half,
        aces.naturalHeight,
        -w / 2,
        -w / 2,
        w,
        w,
      );
    } else if (atlas.naturalWidth) {
      const u = (id % 3) * 418 + 2,
        v = Math.floor(id / 3) * 418 + 2;
      c.drawImage(atlas, u, v, 414, 414, -w / 2, -w / 2, w, w);
    } else if (placeholder) disc(0, 0, w * 0.29, bad ? "#e14835" : "#ffd434");
    c.restore();
  }
  function pilot(s, t, title, ko) {
    const x = title ? 200 : s.x,
      y = title ? 306 + Math.sin(t * 0.042) * 4 : s.y;
    const color = Flight.craft[s.model].color;
    c.save();
    c.translate(x, y);
    c.rotate(title ? 0.23 + Math.sin(t * 0.025) * 0.04 : s.bank * 0.16);
    c.scale(title ? 3.95 : 1, title ? 3.95 : 1);
    const engines = [2, 3, 4].includes(s.model) ? [-10, 10] : [0];
    for (const dx of engines) {
      const jet = s.model === 0 ? 10 : 20;
      const g = c.createLinearGradient(0, 14, 0, 31 + jet);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.36, "#5ffaffbf");
      g.addColorStop(1, "#52deff00");
      box(dx - 2, 14, 4, 17 + jet, g);
    }
    for (const sign of [-1, 1]) {
      const x = sign * 19;
      const trail = c.createLinearGradient(0, 2, 0, 42);
      trail.addColorStop(0, "#eefbffbf");
      trail.addColorStop(1, "#eefbff00");
      box(x, 2, 1.3, 40, trail);
      if (s.level >= 2) {
        box(sign * 13 - 2, -13, 4, 20, "#071931");
        box(sign * 13 - 1, -12, 2, 17, "#daedf7");
        glow(sign * 13, -13, 5, color);
      }
      if (s.level >= 3) {
        const pod = sign * 25;
        box(pod - 3, -6, 6, 17, "#092237");
        box(pod - 2, -5, 4, 10, color);
        box(pod - 1, -9, 2, 5, "#fff");
        glow(pod, 9, 7, "#53eeff");
      }
    }
    c.scale(1 - Math.abs(s.bank) * 0.22, 1);
    craft(s.model, 0, 0, 54, 0, false, !title);
    if (s.model === 0) {
      c.fillStyle = "#fff9";
      c.beginPath();
      c.ellipse(0, -22, 12, 0.65 + Math.sin(t) * 0.4, 0, 0, tau);
      c.fill();
    }
    if (s.level >= 2) {
      for (const sign of [-1, 1]) {
        c.save();
        c.scale(sign, 1);
        box(11, -13, 4, 15, "#102039");
        box(12, -12, 1.6, 12, "#b3cbd8");
        box(11, -5, 4, 4, color);
        if (s.level >= 3) {
          c.fillStyle = color;
          c.beginPath();
          c.moveTo(18, 3);
          c.lineTo(28, 0);
          c.lineTo(27, 10);
          c.lineTo(17, 8);
          c.fill();
          box(23, -8, 4, 15, "#112b42");
          box(24, -7, 2, 11, "#d9ffff");
        }
        c.restore();
      }
    }
    c.restore();
    if (title) return;
    for (const m of Flight.mounts(s)) {
      glow(m.x, m.y, 13, color);
      if (m.wing) craft(s.model, m.x, m.y, 25, s.bank * 0.15);
      else {
        box(m.x - 4, m.y - 9, 8, 18, "#0d1531");
        box(m.x - 2, m.y - 12, 4, 16, color);
        disc(m.x, m.y - 10, 2, "white");
      }
    }
    if (s.barrier) {
      ring(x, y, 36, "#ffd75acc", 2.4);
      if (s.barrier > 1) ring(x, y, 40, "#ffd75a88", 1.4);
    }
    if (s.shield && !s.hurt) ring(x, y, 32 + Math.cos(t * 0.2) * 1.5, "#86faffcc", 1.7);
    if (s.upgrade) {
      ring(x, y, 65 - s.upgrade, color, 1);
      const gear = Flight.craft[s.model].gear;
      text(
        s.level === Flight.maxLevel
          ? "LV.MAX"
          : "LV." + s.level +
              (s.level === 6
                ? ko ? " 날개 기관포" : " Wing guns"
                : s.level >= 4 ? " " + gear[ko ? 1 : 0] + (s.level === 7 ? " +" : "") : ""),
        Math.min(328, Math.max(72, x)),
        y - 42,
        14,
        color,
      );
    }
  }
  function line(x, y, u, v, width, color) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
  }
  function lightning(x, y, u, v, t, color) {
    let px = x,
      py = y;
    for (let k = 1; k <= 16; k++) {
      const a = k / 16,
        offset = k === 16 ? 0 : Math.sin(t * 1.9 + k * 37) * 13;
      const nx = x + a * (u - x) + offset,
        ny = y + a * (v - y) + offset * 0.6;
      line(px, py, nx, ny, 10, color + "66");
      line(px, py, nx, ny, 4, color);
      line(px, py, nx, ny, 1.8, "white");
      px = nx;
      py = ny;
    }
  }
  function danger(h) {
    const { x, y, age, warm } = h,
      active = age >= warm;
    c.save();
    if (h.kind === "laser") {
      if (!active) {
        box(x - 15, 60, 30, 640, "#ff276630");
        c.setLineDash([9, 5]);
        line(x, 60, x, 700, 2, "#ff96b7");
        c.setLineDash([]);
        text("!", x, 108, 24, "#fff6ac");
      } else {
        for (const [w, col] of [
          [50, "#f7005e44"],
          [30, "#ff185d99"],
          [17, "#ff3276"],
          [7, "#fffbf6"],
        ])
          box(x - w / 2, 60, w, 640, col);
      }
    } else if (!active) {
      const p = age / warm;
      disc(x, y, 52, "#ff572239");
      c.setLineDash([8, 4]);
      ring(x, y, 52, "#ff8840", 2);
      c.setLineDash([]);
      ring(x, y, 52 * (1 - p), "#ffe996", 2);
      const u = h.fromX + (x - h.fromX) * p,
        v = h.fromY + (y - h.fromY) * p;
      glow(u, v, 19, "#ff8a11");
      disc(u, v, 9, "#231120");
      ring(u, v, 9, "#ffce67", 2);
      disc(u - 3, v - 3, 2, "white");
    } else {
      disc(x, y, 52, "#ff441a99");
      glow(x, y, 57, "#fff1a8");
      ring(x, y, 52, "#ffdf5a", 4);
      for (let i = 0; i < 9; i++)
        glow(x + 32 * Math.sin(i * 7), y + 32 * Math.cos(i * 7), 22, "#ffb643");
    }
    c.restore();
  }
  function pickup(l, t) {
    const { x, y, type } = l;
    const color = { heart: "#6dff7a", power: "#ffd249", bomb: "#37edff" }[type];
    glow(x, y, 26 + 3 * Math.sin(t * 0.13), color);
    const i = ["power", "bomb", "heart"].indexOf(type);
    if (badges.naturalWidth)
      c.drawImage(badges, 120 * i, 0, 120, 120, x - 20, y - 20, 40, 40);
    else disc(x, y, 16, "#071638");
    text(["P", "B", "HP"][i], x, y + (i === 2 ? 6 : 7), i === 2 ? 17 : 21, color);
  }
  function special(s) {
    const f = s.special;
    if (!f) return;
    const a = f.age,
      col = Flight.craft[s.model].color;
    c.save();
    c.globalAlpha = Math.min(1, (73 - a) / 14);
    box(0, 0, 400, 700, "#05092263");
    c.globalCompositeOperation = "lighter";
    if (a < 9) box(0, 0, 400, 700, col + "30");
    if (s.model === 0) {
      glow(f.x, f.y, 260, col);
      for (let j = 0; j < 5; j++) {
        const r = Math.max(0, a * 19 - j * 62);
        if (r > 0) {
          ring(f.x, f.y, r, col + "66", 26);
          ring(f.x, f.y, r, "#fff8cf", 3);
        }
      }
      for (let i = 0; i < 44; i++) {
        const u = Math.sin(i * 2.4),
          v = Math.cos(i * 2.4),
          d = a * (3 + (i % 12));
        line(
          f.x + u * d,
          f.y + v * d,
          f.x + u * (d + 48),
          f.y + v * (d + 48),
          2,
          col,
        );
      }
    } else if (s.model === 1) {
      for (const [w, color] of [
        [130, col + "28"],
        [96, col + "50"],
        [32, col + "ae"],
        [10, "#fff"],
      ])
        box(s.x - w / 2, 0, w, 700, color);
      for (const side of [-1, 1])
        lightning(s.x + side * 35, 0, s.x + side * 35, 700, a, col);
      glow(s.x, s.y, 95, col);
    } else if (s.model === 2) {
      for (const mark of f.marks) {
        const age = a - mark.at;
        if (age > 24) continue;
        for (let i = 0; i < 5; i++) {
          const x = 40 + i * 80,
            y = mark.y + Math.sin(i * 9) * 19;
          glow(x, y, 80, "#ff4a12");
          ring(x, y, age * 3, "#ffb648", 3);
          glow(x, y, 60 - age * 2, "#fff393");
        }
      }
    } else if (s.model === 3) {
      c.translate(200, 285);
      for (let i = 0; i < 8; i++) {
        c.rotate(tau / 8);
        for (let j = 1; j < 46; j++) {
          const r = 8 + j * 7,
            theta = j * 0.073 - a * 0.11;
          disc(
            Math.cos(theta) * r,
            Math.sin(theta) * r,
            1 + (46 - j) * 0.12,
            j % 4 ? col + "99" : "#fff",
          );
        }
      }
      glow(0, 0, 135, col);
      ring(0, 0, 44, "#fff", 6);
      c.globalCompositeOperation = "source-over";
      disc(0, 0, 40, "#0d0526");
    } else {
      for (const m of f.marks)
        if (a - m.at < 16) {
          lightning(s.x, s.y, m.x, m.y, a, col);
          glow(m.x, m.y, 70, col);
          ring(m.x, m.y, (a - m.at) * 3, col, 3);
        }
      for (const side of [-1, 1])
        lightning(s.x, s.y, s.x + side * 140, 0, a, col);
      glow(s.x, s.y, 65, col);
    }
    c.restore();
  }
  function draw(s, t, title, ko) {
    const zone = Flight.zones[s.stage - 1];
    scenery(s.stage, t, title);
    if (title) {
      pilot(s, t, true);
      return;
    }
    const color = Flight.craft[s.model].color;
    if (
      s.t < 105 ||
      (s.t > Flight.bossAt(s.stage) - 120 && s.t < Flight.bossAt(s.stage))
    ) {
      box(0, 188, 400, 69, "#041a32da");
      text(
        s.t < 105 ? "—  SECTOR  " + String(s.stage).padStart(2, "0") + "  —" : "⚠  BOSS",
        200,
        211,
        12,
        "#7afaff",
      );
      text(
        s.t < 105 ? (ko ? zone.ko : zone.name.toUpperCase()) : zone.title,
        200,
        241,
        24,
        "#ffdc52",
      );
    }
    const guard = Flight.captainAt(s.stage);
    if (s.t > guard - 110 && s.t < guard) {
      box(0, 188, 400, 69, "#041a32da");
      text(ko ? "⚠  중간 보스" : "⚠  CAPTAIN", 200, 211, 12, "#7afaff");
      text(zone.captain.title, 200, 241, 24, "#ff9b5c");
    }
    for (const b of s.beams || []) {
      box(b.x - 6, 0, 12, b.y, "#c662ff66");
      box(b.x - 3, 0, 6, b.y, color);
      box(b.x - 1, 0, 2, b.y, "#fff");
    }
    for (const b of s.shots) {
      if (b.kind) {
        line(b.x, b.y, b.x - 2 * b.dx, b.y + 18, 5, color);
        disc(b.x, b.y, b.kind === "rocket" ? 6 : 3, "white");
        continue;
      }
      if (b.hot) box(b.x - 3.5, b.y - 3, 7, 21, "#ff5fa2");
      box(b.x - 2, b.y, 4, 15, color);
      box(b.x - 1, b.y, 2, 11, "#fff");
      glow(b.x, b.y + 5, 6, color);
    }
    for (const e of s.foes) {
      const w = e.boss
        ? 136
        : e.role === "fortress" || e.role === "captain"
          ? 94
          : e.role === "diver"
            ? 33
            : e.role === "sniper"
              ? 49
              : e.heavy
                ? 57
                : e.type === 6
                  ? 48
                  : 39;
      c.globalAlpha = 0.25;
      disc(e.x + 6, e.y + 12, w * 0.42, "#001024");
      c.globalAlpha = 1;
      if (e.role === "diver") {
        if (e.age <= 48) {
          c.setLineDash([5, 6]);
          line(e.x, e.y, e.tx, e.ty, 1.5, "#ff604bba");
          c.setLineDash([]);
          ring(e.tx, e.ty, 15, "#ff4b42");
        }
        glow(e.x, e.y, 24, "#ff2c06");
      }
      if (e.role === "fortress") {
        for (const sign of [-1, 1])
          craft(4, e.x + sign * 28, e.y - 6, 49, 0, true);
        box(e.x - 30, e.y - 40, 60, 5, "#142331");
        box(e.x - 29, e.y - 39, (58 * e.hp) / e.max, 3, "#ffbe43");
      }
      if (e.role === "captain") {
        for (const sign of [-1, 1]) glow(e.x + sign * 24, e.y - 16, 20, "#ff7a2f");
        box(e.x - 40, e.y - 56, 80, 6, "#142331");
        box(e.x - 39, e.y - 55, (78 * e.hp) / e.max, 4,
          e.hp <= e.max / 2 ? "#ff416c" : "#ffe065");
      }
      if (e.role === "sniper") ring(e.x, e.y, 21, "#ff60d5");
      if (e.boss && zone.wings) {
        for (const d of [-1, 1])
          craft(zone.wings, e.x + d * 40, e.y - 12, 62, 0, true);
      }
      craft(e.type, e.x, e.y, w, e.bank, true);
      if (e.boss) {
        for (const sign of [-1, 1]) {
          glow(e.x + sign * 37, e.y, 12, "#ff4422");
          disc(e.x + sign * 37, e.y, 3, "#fff9ce");
        }
        box(44, 67, 312, 9, "#0a2343");
        const rank = Flight.bossPhase(e),
          tint = ["", "#ffe065", "#ff9347", "#ff416c"][rank];
        box(47, 69, (306 * e.hp) / e.max, 5, tint);
        for (const f of [0.35, 0.7]) box(46 + 306 * f, 67, 2, 9, "#081831");
        box(157, 76, 86, 19, "#021329de");
        text("PHASE " + rank, 200, 90, 13, tint);
        if (e.charge) {
          ring(e.x, e.y, 50 + e.charge, "#ff416c", 4);
          glow(e.x, e.y, 100 - e.charge, "#ff416c");
        }
        if (e.stun) ring(e.x, e.y, 58 + Math.sin(t * 0.3) * 4, "#7afaff", 3);
        if (e.transition) ring(e.x, e.y, 48 + (40 - e.transition) * 2, tint, 3);
      }
      if (e.blink) glow(e.x, e.y, w * 0.35, "#fffcd9");
      if (e.gun && e.next - e.age < 14 && e.next >= e.age)
        glow(e.x, e.y + 11, 9, "#ff4e36");
    }
    for (const h of s.hazards) danger(h);
    for (const l of s.loot) pickup(l, t);
    special(s);
    if (s.transfer && s.transfer.age < 96) {
      const age = s.transfer.age;
      const next = Flight.zones[s.stage];
      const length = Math.max(0, age - 18);
      for (let i = 0; i < 24; i++) {
        const x = (i * 137 + 11) % 400;
        const y = (i * 233 + length ** 2 * 0.35) % 800;
        line(x, y, x, y + length, 1.5, "#acffff88");
      }
      box(0, 276, 400, 92, "#041a32e8");
      box(0, 276, 400, 2, "#73f8ff");
      text(ko ? "스테이지 " + s.stage + " 클리어!" : "STAGE " + s.stage + " CLEAR!",
        200, 313, 25, "#ffdc52");
      const label = ko ? "다음 스테이지 " : "NEXT STAGE ";
      text(label + (s.stage + 1) + "  ·  " + (ko ? next.ko : next.name.toUpperCase()),
        200, 345, 16, "#92ffff");
    }
    if (s.wave && !s.special) ring(s.x, s.y, (36 - s.wave) * 20, "#bafffe", 5);
    if (!s.respawn || s.respawn < 30) {
      // Blink during recovery, faintly enough to keep the aircraft trackable.
      c.globalAlpha = s.hurt % 16 > 7 ? 0.2 : 1;
      pilot(s, t, false, ko);
      c.globalAlpha = 1;
    }
    if (s.respawn)
      text(
        (ko ? "격추! 남은 기체 " : "SHOT DOWN!  SPARES ") + s.spares,
        200,
        330,
        20,
        "#ff9b7d",
      );
    for (const p of s.sparks)
      disc(
        p.x,
        p.y,
        p.life * 0.16,
        p.life > 18 ? "#fffada" : p.life > 9 ? "#ffbc2e" : "#fa5939",
      );
    for (const b of s.fire) {
      if (b.shape === "shell") {
        glow(b.x, b.y, 14, "#ff6e05");
        disc(b.x, b.y, 7, "#7d1715");
        ring(b.x, b.y, 6, "#ffad29", 2);
        disc(b.x, b.y, 3, "#fffbaa");
        continue;
      }
      if (b.shape === "dart" || b.shape === "diamond") {
        const dart = b.shape === "dart";
        c.save();
        c.translate(b.x, b.y);
        c.rotate(Math.atan2(b.dy, b.dx));
        c.beginPath();
        c.moveTo(dart ? 11 : 7, 0);
        c.lineTo(-2, dart ? 4 : 6);
        c.lineTo(dart ? -13 : -9, 0);
        c.lineTo(-2, dart ? -4 : -6);
        c.closePath();
        c.fillStyle = dart ? "#ff391b" : "#ba21e3";
        c.fill();
        c.strokeStyle = dart ? "#fff38b" : "#ffe3ff";
        c.lineWidth = 1.6;
        c.stroke();
        c.restore();
        continue;
      }
      if (b.seeker) {
        const tailX = b.x - 7 * b.dx,
          tailY = b.y - 7 * b.dy;
        line(tailX, tailY, b.x, b.y, 6, "#ff643199");
        line(b.x - 3 * b.dx, b.y - 3 * b.dy, b.x, b.y, 6, "#ffe5aa");
        glow(b.x, b.y, 14, "#ff6914");
        disc(b.x, b.y, 5, "#ff5028");
        disc(b.x, b.y, 2, "white");
        continue;
      }
      glow(b.x, b.y, 12, "#ff1155");
      disc(b.x, b.y, 5.8, "#6e102f");
      disc(b.x, b.y, 4.7, "#ff254f");
      disc(b.x, b.y, 2.7, "#fffcc2");
    }
    // Drawn over the bullets so it stays readable.
    if (s.foes.some((e) => e.boss && e.stun)) {
      box(70, 246, 260, 28, "#021329d9");
      text(ko ? "무력화! 피해 +25%" : "STUNNED! +25% DAMAGE", 200, 265, 15, "#7afaff");
    }
    box(0, 0, 400, 60, "#021329ea");
    box(0, 59, 400, 1, "#64f3ff88");
    text(String(s.score).padStart(7, "0"), 14, 28, 22, "#f2fcff", "left");
    for (let i = 0; i < Flight.craft[s.model].life; i++)
      box(15 + i * 15, 38, 12, 7, i < s.life ? "#ff7052" : "#315875");
    for (let i = 0; i < s.spares; i++) craft(s.model, 74 + i * 20, 41, 21);
    text(s.level === Flight.maxLevel ? "MAX" : "LV " + s.level, 148, 43, 14, color);
    text(String(s.stage).padStart(2, "0") + " / " + Flight.zones.length, 289, 26, 16);
    text(ko ? zone.ko : zone.name.toUpperCase(), 289, 45, 12, "#84eafa");
    if (s.t < Flight.bossAt(s.stage)) {
      box(
        0,
        58,
        (400 * s.t) / Flight.bossAt(s.stage),
        3,
        ["#64fff3", "#ffc543", "#ff5564"][Flight.phase(s)],
      );
      box((400 * guard) / Flight.bossAt(s.stage) - 1, 56, 3, 6, "#ff9b5c");
      for (let i = 0; i < 3; i++)
        box(
          184 + i * 12,
          45,
          9,
          4,
          i <= Flight.phase(s) ? "#ffba37" : "#405978",
        );
    }
    if (s.combo && s.chain > 1) text("×" + s.chain, 201, 36, 21, "#ffd43b");
  }
  return { draw };
})();
