const Sound = (() => {
  // Leave the bandwidth to the artwork until the page has loaded.
  const music = new Audio();
  music.preload = "none";
  music.src = "patrol.mp3";
  window.addEventListener("load", () => (music.preload = "auto"));
  music.loop = true;
  music.volume = 0.36;
  const buffers = {}, active = new Set();
  const key = "coral-wing.muted";
  let ctx, muted = false, allowed = true, lastBlast = -1;

  function init() {
    try {
      muted = localStorage.getItem(key) === "1";
    } catch {}
    $("sound").onclick = () => {
      muted = !muted;
      $("sound").blur();
      try {
        localStorage.setItem(key, muted ? "1" : "0");
      } catch {}
      sync();
    };
    try {
      ctx = new AudioContext();
      for (const [name, data] of Object.entries(clips)) {
        const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
        ctx.decodeAudioData(bytes.buffer, buffer => buffers[name] = buffer, () => {});
      }
    } catch {}
  }

  function sync() {
    const button = $("sound");
    button.textContent = muted || !allowed ? "🔇" : "🔊";
    button.disabled = !allowed;
    button.setAttribute("aria-label", muted || !allowed
      ? label("Unmute", "소리 켜기") : label("Mute", "소리 끄기"));
    if (mode === "play" && allowed && !muted && !portal && !document.hidden) {
      ctx?.resume().catch(() => {});
      music.play().catch(() => {});
    } else {
      music.pause();
      if (portal || muted || !allowed || mode === "pause" || document.hidden)
        for (const source of active) source.stop();
    }
  }

  // Clip, gain and playback speed.
  const cues = {
    fire: ["fire", 0.19, 1.25],
    blast: ["blast", 0.32, 1.2],
    bomb: ["blast", 0.72, 0.7],
    hurt: ["blast", 0.57, 1.65],
    bonus: ["bonus", 0.65, 1],
  };
  function effect(cue) {
    const [name, volume, rate] = cues[cue];
    if (muted || !allowed || portal || !buffers[name] || ctx.state !== "running") return;
    if (cue === "blast" && ctx.currentTime - lastBlast < 0.13) return;
    if (cue === "blast" || cue === "bomb") lastBlast = ctx.currentTime;
    const source = ctx.createBufferSource();
    source.buffer = buffers[name];
    source.playbackRate.value = rate;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(ctx.destination);
    active.add(source);
    source.onended = () => active.delete(source);
    source.start();
  }

  return {
    init, sync, effect,
    restart() {
      music.currentTime = 0;
      for (const source of active) source.stop();
    },
    allow(value) {
      allowed = value;
      sync();
    },
  };
})();
