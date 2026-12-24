const $ = (id) => document.getElementById(id);
const canvas = document.querySelector("canvas"),
  ko = navigator.language.startsWith("ko");
const label = (en, kr) => (ko ? kr : en);
document.documentElement.lang = ko ? "ko" : "en";
const keys = new Set(),
  target = { x: 200, y: 565 };
let model = 0,
  state = Flight.start(),
  mode = "title",
  portal = false,
  drag = null,
  clock = 0,
  best = 0;
const storage = "coral-wing.score.v1";
try {
  best = Number(localStorage.getItem(storage)) || 0;
} catch {}
function resetInput() {
  keys.clear();
  drag = null;
  target.x = state.x;
  target.y = state.y;
  target.drag = false;
}
function screen(next) {
  mode = next;
  Sound.sync();
  resetInput();
  const playing = mode === "play",
    title = mode === "title";
  $("menu").hidden = playing;
  $("brand").hidden = !title;
  $("select").hidden = !title;
  $("hangar").hidden = title || playing || mode === "pause";
  $("result").hidden = title || playing;
  $("pause").hidden = $("burst").hidden = !playing;
  if (playing) return;
  if (state.score > best) {
    best = state.score;
    try {
      localStorage.setItem(storage, String(best));
    } catch {}
  }
  $("best").textContent =
    label("BEST  ", "최고 점수  ") + String(best).padStart(7, "0");
  $("result").textContent =
    ({
      pause: label("PAUSED", "일시 정지"),
      lost: label("FLIGHT OVER", "작전 실패"),
      win: label("MISSION CLEAR", "작전 성공"),
    }[mode] || "") +
    "\n" +
    String(state.score).padStart(7, "0");
  $("play").textContent =
    mode === "pause"
      ? label("RESUME", "계속하기")
      : title
        ? label("TAKE OFF  ▶", "출격하기  ▶")
        : label("FLY AGAIN  ↻", "다시 출격  ↻");
  $("guide").textContent = label(
    "Drag or use arrows to fly · Auto-fire\nTap ⚡ or press Space to clear bullets",
    "드래그 또는 방향키로 이동 · 자동 사격\n⚡ 버튼 또는 스페이스로 적탄 제거",
  );
}
function play() {
  if (portal || mode === "play") return;
  if (mode !== "pause") {
    state = Flight.start(model);
    state.sound = Sound.effect;
    Sound.restart();
  }
  screen("play");
}
function select(delta) {
  model = (model + delta + Flight.craft.length) % Flight.craft.length;
  state = Flight.start(model);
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
  if (
    (e.code === "Enter" || e.code === "Space") &&
    document.activeElement === $("hangar") &&
    !$("hangar").hidden
  ) {
    $("hangar").click();
    return;
  }
  if (mode === "title" && ["ArrowLeft", "ArrowRight"].includes(e.code)) {
    select(e.code === "ArrowLeft" ? -1 : 1);
    return;
  }
  if (e.code === "Escape" || e.code === "KeyP") {
    if (mode === "pause") play();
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
