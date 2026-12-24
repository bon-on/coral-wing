const $ = (id) => document.getElementById(id);
const canvas = document.querySelector("canvas"),
  ko = navigator.language.startsWith("ko");
const label = (en, kr) => (ko ? kr : en);
document.documentElement.lang = ko ? "ko" : "en";
const keys = new Set(),
  target = { x: 200, y: 565 };
const storage = {
  get(key) {
    try {
      return JSON.parse(localStorage.getItem("coral-wing." + key));
    } catch {}
  },
  set(key, value) {
    try {
      localStorage.setItem("coral-wing." + key, JSON.stringify(value));
    } catch {}
  },
};
const boardSize = 5;
// The five best flights for each difficulty, highest first.
const records = Flight.modes.map((_, i) => {
  const list = storage.get("records.v1")?.[i];
  return Array.isArray(list) ? list.filter((r) => Number.isFinite(r?.score)) : [];
});
let difficulty = storage.get("difficulty.v1");
if (!Flight.modes[difficulty]) difficulty = 1;
// Carry over the single best score kept by earlier versions.
const legacy = Number(storage.get("score.v1"));
if (legacy > 0 && !storage.get("records.v1")) records[1].push({ score: legacy });
let model = 0,
  state = Flight.start(0, difficulty),
  mode = "title",
  portal = false,
  drag = null,
  clock = 0;
// Saves on every pause and sector, replacing the same flight's earlier entry
// unless that scored higher before the flight was continued from a save.
function record() {
  if (!state.id || !state.score) return;
  const list = records[state.difficulty].filter((r) => r.id !== state.id),
    earlier = records[state.difficulty].find((r) => r.id === state.id);
  if (earlier?.score > state.score) return;
  list.push({
    id: state.id,
    score: state.score,
    plane: state.model,
    stage: state.stage,
    grades: state.grades.join(""),
    won: state.outcome === "win",
  });
  list.sort((a, b) => b.score - a.score);
  records[state.difficulty] = list.slice(0, boardSize);
  storage.set("records.v1", records);
}
// A cleared sector is saved with its pending upgrade, so a closed page can
// continue from there. The save lasts until that flight is lost or won.
function savedRun() {
  const run = storage.get("run.v1");
  return run?.offer && run.report && run.perks && Array.isArray(run.grades) &&
    Number.isFinite(run.score) && Flight.craft[run.model] &&
    Flight.modes[run.difficulty] && Flight.zones[run.stage]
    ? run
    : null;
}
function resume() {
  const run = savedRun();
  if (portal || mode !== "title" || !run) return;
  ({ model, difficulty } = run);
  select(0);
  state = run;
  state.sound = Sound.effect;
  Sound.restart();
  screen("clear");
}
function showBoard(level) {
  $("board").replaceChildren(
    ...Array.from({ length: boardSize }, (_, i) => {
      const r = records[level][i],
        row = document.createElement("li");
      if (r?.id && r.id === state.id) row.className = "current";
      const cells = r
        ? [
            i + 1 + ".  " + r.score.toLocaleString(),
            Flight.craft[r.plane]?.name || "",
            r.stage ? (r.won ? "★ " : "S" + r.stage + " ") + (r.grades || "") : "",
          ]
        : [i + 1 + ".  —"];
      for (const cell of cells) {
        const span = document.createElement("span");
        span.textContent = cell;
        row.append(span);
      }
      return row;
    }),
  );
}
function resetInput() {
  keys.clear();
  drag = null;
  target.x = state.x;
  target.y = state.y;
  target.drag = false;
}
// Stray taps must not skip the result screen or the briefing.
let openedAt = -Infinity,
  briefed = !!storage.get("story.v1");
function screen(next) {
  mode = next;
  Sound.sync();
  resetInput();
  const playing = mode === "play",
    title = mode === "title",
    board = mode === "records",
    clear = mode === "clear",
    story = mode === "story",
    ended = mode === "lost" || mode === "win";
  if (ended || story) openedAt = performance.now();
  $("menu").dataset.mode = mode;
  $("menu").hidden = playing;
  $("brand").hidden = $("select").hidden = $("records").hidden = !title;
  $("modes").hidden = !title && !board;
  $("hangar").hidden = !ended;
  $("result").hidden = title || playing;
  $("detail").hidden = !clear && !ended;
  $("perks").hidden = !clear;
  $("story").hidden = !story && !clear && mode !== "win";
  $("board").hidden = !board && !ended;
  $("bottom").hidden = clear;
  $("best").hidden = !title && mode !== "pause";
  $("guide").hidden = board || ended;
  $("pause").hidden = $("burst").hidden = !playing;
  if (playing) return;
  if (!title && !board && !story) record();
  if (clear) storage.set("run.v1", state);
  if (ended && savedRun()?.id === state.id) storage.set("run.v1", null);
  const run = title && savedRun();
  $("resume").hidden = !run;
  if (run) {
    $("best").hidden = true;
    $("resume").textContent =
      label("CONTINUE · STAGE ", "이어하기 · 스테이지 ") + (run.stage + 1);
  }
  const level = title || board ? difficulty : state.difficulty,
    levelName = Flight.modes[level][ko ? "ko" : "name"];
  for (const [i, button] of [...$("modes").children].entries())
    button.setAttribute("aria-pressed", String(i === difficulty));
  $("best").textContent =
    label("BEST  ", "최고 점수  ") +
    String(records[level][0]?.score || 0).padStart(7, "0");
  if (board || ended) showBoard(level);
  const report = state.report;
  $("result").textContent = board
    ? label("TOP FLIGHTS", "최고 기록")
    : clear
      ? label("STAGE " + report.stage + " CLEAR", "스테이지 " + report.stage + " 클리어") +
        "\n" + label("GRADE ", "등급 ") + report.grade
      : ({
          story: label("MISSION BRIEFING", "작전 브리핑"),
          pause: label("PAUSED", "일시 정지"),
          lost: label("FLIGHT OVER", "작전 실패"),
          win: label("MISSION CLEAR", "작전 성공"),
        }[mode] || "") +
        (story ? "" : "\n" + String(state.score).padStart(7, "0"));
  if (clear) {
    const next = Flight.zones[report.stage];
    $("story").textContent =
      label("Next: ", "다음: ") + label(next.name, next.ko) + "\n\n" +
      label(...Story.sectors[report.stage - 1]);
  } else if (!$("story").hidden)
    $("story").textContent = label(...(story ? Story.opening : Story.ending));
  if (clear)
    $("detail").textContent =
      label("Kills ", "격추율 ") + Math.round(report.rate * 100) + "% · " +
      label("Hits ", "피격 ") + report.hits + " · " +
      label("Captain ", "중간 보스 ") + (report.captain ? "✓" : "✗") + "\n" +
      label("Grade bonus +", "등급 보너스 +") + report.bonus.toLocaleString();
  else if (ended)
    $("detail").textContent =
      levelName + " · " + label("Grades ", "등급 ") + (state.grades.join(" ") || "—");
  $("play").textContent = board
    ? label("BACK", "돌아가기")
    : mode === "pause"
      ? label("RESUME", "계속하기")
      : title || story
        ? label("TAKE OFF  ▶", "출격하기  ▶")
        : label("FLY AGAIN  ↻", "다시 출격  ↻");
  $("guide").textContent = label(
    "Drag or use arrows to fly · Auto-fire\n⚡ or Space drops a bomb and clears bullets",
    "드래그 또는 방향키로 이동 · 자동 사격\n⚡ 또는 스페이스로 폭탄 발사 · 적탄 제거",
  );
  if (clear) offerPerks();
}
const perkCards = {
  rapid: ["🔥", label("Rapid fire", "연사 강화"), label("+10% rate", "발사 속도 +10%")],
  barrier: ["🛡", label("Barrier", "보호막"), label("Blocks a hit\neach stage", "스테이지마다\n피격 1회 방어")],
  bomb: ["⚡", label("Bomb", "폭탄 추가"), label("+1 now and\n+1 capacity", "즉시 +1\n최대치 +1")],
};
function offerPerks() {
  $("perks").replaceChildren(
    ...state.offer.map((id) => {
      const [icon, name, text] = perkCards[id],
        button = document.createElement("button");
      button.type = "button";
      button.textContent =
        icon + "\n" + name + "\n" + text + "\nLv " + state.perks[id] + " → " + (state.perks[id] + 1);
      button.onclick = () => pick(id);
      // Ignore the tap of a thumb that was still flying the aircraft.
      button.disabled = true;
      return button;
    }),
  );
  setTimeout(() => {
    for (const button of $("perks").children) button.disabled = false;
  }, 600);
}
function pick(id) {
  if (portal || mode !== "clear" || !state.offer) return;
  Flight.choose(state, id);
  screen("play");
}
function play() {
  if (portal || mode === "play" || mode === "clear") return;
  if (["lost", "win", "story"].includes(mode) && performance.now() - openedAt < 600) return;
  if (mode === "records") return screen("title");
  // The opening plays once per device, before the first flight.
  if (mode === "title" && !briefed) return screen("story");
  if (mode === "story") storage.set("story.v1", (briefed = true));
  if (mode !== "pause") {
    state = Flight.start(model, difficulty);
    state.id = Date.now();
    state.sound = Sound.effect;
    Sound.restart();
  }
  screen("play");
}
function select(delta) {
  model = (model + delta + Flight.craft.length) % Flight.craft.length;
  state = Flight.start(model, difficulty);
  const c = Flight.craft[model];
  $("plane").textContent = c.name.toUpperCase();
  const weapon = label(
    ["Twin", "Rapid", "Heavy", "Pierce", "Spread"],
    ["쌍열", "연사", "중포", "관통", "확산"],
  )[model];
  const dps = (c.damage * 2 * 60 / c.rate).toFixed(1);
  $("role").textContent =
    weapon + " " + dps + " DPS · " + label("SPD ", "속도 ") + c.speed + " · HP " + c.life + " ×" + (1 + state.spares);
  $("ability").textContent =
    "⚡ " +
    label(
      [
        "Solar Pulse",
        "Ion Lance",
        "Carpet Strike",
        "Gravity Well",
        "Chain Lightning",
      ],
      ["태양 충격파", "이온 광선", "융단 폭격", "중력 소용돌이", "연쇄 번개"],
    )[model] +
    " · Lv4 " +
    c.gear[ko ? 1 : 0];
  $("select").style.setProperty("--tone", c.color);
}
for (const [i, m] of Flight.modes.entries()) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = label(m.name, m.ko);
  button.onclick = () => {
    difficulty = i;
    storage.set("difficulty.v1", i);
    select(0);
    screen(mode);
  };
  $("modes").append(button);
}
$("records").setAttribute("aria-label", label("Records", "기록"));
$("records").onclick = () => screen("records");
$("resume").onclick = resume;
$("prev").onclick = () => select(-1);
$("next").onclick = () => select(1);
$("hangar").onclick = () => {
  select(0);
  screen("title");
};
$("hangar").textContent = label("CHANGE AIRCRAFT", "기체 변경");
select(0);
function pause() {
  if (mode === "play") screen("pause");
}
$("play").onclick = play;
$("pause").onclick = pause;
function burst() {
  if (!portal && mode === "play") Flight.burst(state);
}
// Browsers may not send click for a second finger while the first one drags.
$("burst").onpointerdown = (e) => {
  if (e.button === 0) burst();
};
$("burst").onclick = (e) => {
  if (e.detail === 0) burst(); // Assistive technology, no pointer involved
};
canvas.onpointerdown = (e) => {
  if (drag || portal || mode !== "play") return;
  canvas.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
};
canvas.onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;
  const scale = 470 / canvas.getBoundingClientRect().width;
  target.x = Math.max(
    18,
    Math.min(382, target.x + (e.clientX - drag.x) * scale),
  );
  target.y = Math.max(
    80,
    Math.min(594, target.y + (e.clientY - drag.y) * scale),
  );
  target.drag = true;
  drag.x = e.clientX;
  drag.y = e.clientY;
};
canvas.onpointercancel =
  canvas.onpointerup =
  canvas.onlostpointercapture =
    (e) => {
      if (e.pointerId === drag?.id) drag = null;
    };
window.addEventListener("keydown", (e) => {
  if (portal || e.altKey || e.metaKey || e.ctrlKey) return;
  if (
    [
      "Space",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "Enter",
    ].includes(e.code)
  )
    e.preventDefault();
  if (e.repeat) return;
  if (e.code === "KeyM" || (document.activeElement === $("sound") &&
      ["Enter", "Space"].includes(e.code))) {
    $("sound").click();
    return;
  }
  if (mode === "clear") {
    const cards = $("perks").children;
    if (/^Digit[1-3]$/.test(e.code)) cards[e.code[5] - 1].click();
    else if (["Enter", "Space"].includes(e.code) && $("perks").contains(document.activeElement))
      document.activeElement.click();
    return;
  }
  const focused = document.activeElement;
  if (
    (e.code === "Enter" || e.code === "Space") &&
    mode !== "play" &&
    focused.matches("#hangar, #records, #resume, #modes button")
  ) {
    focused.click();
    return;
  }
  if (mode === "title" && ["ArrowLeft", "ArrowRight"].includes(e.code)) {
    select(e.code === "ArrowLeft" ? -1 : 1);
    return;
  }
  if (e.code === "Escape" || e.code === "KeyP") {
    if (mode === "story") screen("title");
    else if (mode === "pause" || mode === "records") play();
    else pause();
  } else if (mode !== "play") {
    if (e.code === "Enter" || e.code === "Space") play();
  } else if (e.code === "Space") Flight.burst(state);
  else keys.add(e.code);
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", pause);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
function tick() {
  const axis = (a, b) => Number(keys.has("Arrow" + a) || keys.has("Key" + b));
  const x = axis("Right", "D") - axis("Left", "A"),
    y = axis("Down", "S") - axis("Up", "W");
  if (x || y) {
    target.x = state.x + x * Flight.craft[model].speed;
    target.y = state.y + y * Flight.craft[model].speed;
    target.drag = false;
  }
  const entering = !!(state.transfer || state.respawn);
  Flight.step(state, target);
  if (entering && !state.transfer && !state.respawn) {
    target.x = state.x;
    target.y = state.y;
  }
  if (state.outcome) screen(state.outcome);
  else if (state.offer) screen("clear");
}
let last = performance.now(),
  acc = 0;
function frame(now) {
  const elapsed = Math.min(100, now - last);
  last = now;
  if (!portal && !document.hidden) {
    if (mode === "play") {
      acc += elapsed;
      while (acc >= 1000 / 60 && mode === "play") {
        tick();
        clock++;
        acc -= 1000 / 60;
      }
      const status = "⚡\n× " + state.bombs;
      if ($("burst").textContent !== status) $("burst").textContent = status;
      $("burst").disabled = !!state.transfer || !!state.respawn || !state.bombs || !!state.wave;
    } else if (mode === "title") clock += elapsed * 0.06;
    Paint.draw(state, clock, mode === "title", ko);
  }
  requestAnimationFrame(frame);
}
Sound.init();
screen("title");
requestAnimationFrame(frame);
const sdk = window.GamePix;
if (sdk) {
  const suspend = (value) => {
    portal = value;
    Sound.sync();
    document.body.inert = value;
    resetInput();
    last = performance.now();
  };
  const hooks = {
    pause: () => suspend(true),
    resume: () => suspend(false),
    soundOn: () => Sound.allow(true),
    soundOff: () => Sound.allow(false),
  };
  for (const [key, fn] of Object.entries(hooks)) {
    sdk[key] = fn;
    sdk.events?.on?.(key, fn);
  }
  requestAnimationFrame(() =>
    Promise.resolve()
      .then(() => sdk.lifecycle.loaded())
      .then(() => sdk.lifecycle.gameStart())
      .catch(() => {}),
  );
}
