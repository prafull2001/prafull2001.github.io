// All source nodes share one hardware clock. UI frames never schedule audio.
const $ = (selector) => document.querySelector(selector);
const keys = ["a", "s", "d", "f"];
const files = ["drums", "melody", "bass", "vocals"];
let period = 0;
const clock = (seconds) =>
  Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
const chooser = $("#song-chooser");
const seek = $("#seek");
let catalogue = [],
  folder = "audio/",
  cue = 0;
let loading, decoded, pendingSeek;

function validTrack(track, multi) {
  return (
    track &&
    typeof track.title === "string" &&
    track.title.trim() &&
    Number.isFinite(track.duration) &&
    track.duration >= 1 &&
    track.duration <= 600 &&
    (!multi || /^track-[1-3]$/.test(track.dir))
  );
}

async function readTrack() {
  try {
    const response = await fetch("audio/track.json", { cache: "no-cache" });
    if (!response.ok) throw Error("Missing manifest");
    const manifest = await response.json();
    if (!manifest) {
      enableImport();
      return;
    }
    catalogue = manifest.tracks || [manifest];
    if (
      !Array.isArray(catalogue) ||
      !catalogue.length ||
      catalogue.length > 3 ||
      !catalogue.every((track) => validTrack(track, !!manifest.tracks))
    )
      throw Error("Bad track list");
    chooser.replaceChildren(...catalogue.map((track, i) => new Option(track.title, String(i))));
    chooser.hidden = catalogue.length < 2;
    chooser.value = "0";
    selectSong();
  } catch {
    $(".track-credit").textContent = "The song couldn’t load. Refresh to retry.";
  }
}

function selectSong() {
  // Switching records stops all four sources, cancels a pending load, and
  // releases decoded audio. Only the chosen set is kept in memory.
  stop();
  loading?.abort();
  buffers = decoded = null;
  const track = catalogue[Number(chooser.value)];
  period = track.duration;
  folder = track.dir ? "audio/" + track.dir + "/" : "audio/";
  $("#track").textContent = track.title;
  $("#track").title = track.title;
  $("#length").textContent = clock(Math.round(period));
  $("#duration").hidden = false;
  $(".scrub").hidden = false;
  seek.max = Math.max(0, Math.floor(period * 10 - 1) / 10);
  $(".wave").style.setProperty("--waveform", 'url("' + folder + 'waveform.svg")');
  $(".track-credit").textContent = [track.artist || track.title, "Separated with Demucs"].join(" · ");
  $("#open-stems").hidden = true;
  transport.hidden = false;
  transport.disabled = false;
  paintClock(0);
}
chooser.addEventListener("change", () => selectSong());

let temporary = null;
function enableImport() {
  transport.disabled = true;
  transport.hidden = true;
  const credit = $(".track-credit");
  const open = $("#open-stems");
  const picker = $("#stem-files");
  open.hidden = false;
  credit.textContent = "Select drums.mp3, melody.mp3, bass.mp3 and vocals.mp3 together. The files stay in this tab.";
  $("#track").textContent = "Four audio files";
  open.onclick = () => picker.click();
  picker.onchange = async () => {
    const records = [...picker.files];
    const selected = files.map((name) => records.find((f) => f.name.toLowerCase() === name + ".mp3"));
    picker.value = "";
    if (
      !selected.every(Boolean) ||
      records.length !== 4 ||
      selected.some((f) => f.size > 12 * 1024 * 1024)
    ) {
      credit.textContent =
        "Select drums.mp3, melody.mp3, bass.mp3 and vocals.mp3 together, each under 12 MB.";
      return;
    }
    temporary = selected;
    open.hidden = true;
    transport.hidden = false;
    transport.disabled = false;
    $("#track").textContent = "Local mix";
    credit.textContent = "Your four files stay in this tab. Reload to choose another mix.";
  };
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const transport = $("#transport");
const status = $("#status");
// Each input owns its own hold. A keyboard release must not silence a finger
// still pressing the same channel, or a second finger playing a different one.
const held = new Map();
let mode = "hold";
const channels = [...document.querySelectorAll(".channel")].map((row, index) => {
  const button = row.querySelector("button"),
    slider = row.querySelector("input");
  button.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || mode !== "hold") return;
    button.setPointerCapture(e.pointerId);
    press(index, "button:" + e.pointerId);
  });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(event, (e) => release("button:" + e.pointerId));
  }
  button.addEventListener("contextmenu", (e) => {
    if (mode === "hold") e.preventDefault();
  });
  button.addEventListener("click", () => toggle(index));
  slider.addEventListener("input", () => {
    const ch = channels[index];
    ch.level = Number(slider.value) / 100;
    if (mode === "toggle") ch.on = ch.level > 0;
    update();
  });
  return {
    button,
    slider,
    level: 1,
    on: false,
    meter: row.querySelector(".meter i"),
    samples: new Float32Array(1024),
  };
});
let context,
  buffers,
  model,
  bus,
  frame,
  epoch = 0,
  ticket = 0,
  phase = "idle";
let sources = [],
  lastMask = "";

function press(index, input) {
  if (mode !== "hold") return false;
  if (held.has(input)) return true;
  held.set(input, index);
  channels[index].on = true;
  // A loaded track needs no separate Play gesture. Leave the clock running
  // between presses so the next part always lands at the current beat.
  if (!transport.disabled && (phase === "idle" || phase === "error")) play();
  else update();
  return true;
}

function release(input) {
  const index = held.get(input);
  if (index === undefined) return;
  held.delete(input);
  if (![...held.values()].includes(index)) {
    channels[index].on = false;
    update();
  }
}

function clearHolds() {
  held.clear();
  if (mode === "hold") channels.forEach((ch) => (ch.on = false));
}

function toggle(index) {
  if (mode !== "toggle") return;
  const ch = channels[index];
  ch.on = !ch.on;
  if (ch.on && ch.level === 0) ch.level = 1;
  update();
}

function update() {
  const states = channels.map((ch) => ch.on);
  const mask = states.join();
  channels.forEach((ch, index) => {
    const { on, button, meter, level, slider, gain } = ch;
    if (ch.rendered !== on) {
      ch.rendered = on;
      button.setAttribute("aria-pressed", String(on));
      button.querySelector("small").textContent = on ? "On" : "Off";
    }
    if (ch.drawnLevel !== level) {
      ch.drawnLevel = level;
      slider.value = Math.round(level * 100);
      slider.setAttribute("aria-valuetext", slider.value + "%");
      slider.style.setProperty("--amount", slider.value + "%");
    }
    if (!on || phase !== "playing") meter.style.transform = "scaleX(0)";
    // An exponential approach avoids clicks and handles rapid retoggles.
    const target = on ? level : 0;
    if (gain && target !== ch.target) {
      // Only open a channel against a live clock. A mode change may still
      // have a previous, silent mix fading out for another 22 milliseconds.
      if (phase === "playing" || !target) gain.gain.setTargetAtTime(target, context.currentTime, 0.008);
      ch.target = target;
    }
  });
  if (mask !== lastMask) {
    model?.setEnabled(states);
    lastMask = mask;
  }
  const count = states.filter(Boolean).length;
  const message =
    phase === "loading"
      ? "Loading audio…"
      : phase === "error"
        ? "Couldn’t start audio. Try Play again."
        : mode === "hold" && !count && phase === "playing"
          ? "Hold a key or pad to play"
          : ["All parts muted", "One part on", "Two parts on", "Three parts on", "All four parts on"][
              count
            ];
  if (status.textContent !== message) status.textContent = message;
}

function setPhase(next) {
  phase = next;
  const waiting = next === "loading",
    active = next === "playing" || waiting;
  transport.dataset.state = next;
  transport.setAttribute("aria-label", waiting ? "Cancel playback" : active ? "Stop song" : "Play song");
  transport.querySelector("path").setAttribute("d", active ? "M4 4H20V20H4Z" : "M5 2 22 12 5 22Z");
  transport.querySelector("span").textContent = waiting ? "Cancel" : active ? "Stop" : "Play";
  update();
}

function setup() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  context = new Audio({ latencyHint: "interactive" });
  channels.forEach((ch) => {
    ch.gain = context.createGain();
    ch.meterNode = context.createAnalyser();
    ch.meterNode.fftSize = ch.samples.length;
    ch.gain.connect(ch.meterNode);
    ch.target = ch.on ? ch.level : 0;
    ch.gain.gain.value = ch.target;
  });
  context.addEventListener("statechange", () => {
    if (phase === "playing" && context.state !== "running") stop();
  });
}

async function load() {
  const controller = new AbortController();
  loading = controller;
  const timeout = setTimeout(() => controller.abort(), 45000);
  const expected = period;
  const input = temporary;
  const path = folder;
  try {
    const tracks = await Promise.all(
      files.map(async (name, i) => {
        if (input) return context.decodeAudioData(await input[i].arrayBuffer());
        const response = await fetch(path + name + ".mp3", { signal: controller.signal });
        if (!response.ok) throw new Error("Audio unavailable");
        return context.decodeAudioData(await response.arrayBuffer());
      }),
    );
    if (controller.signal.aborted) throw Error("Cancelled load");
    const length = input ? tracks[0].duration : expected;
    if (input) {
      period = length;
      $("#duration").hidden = false;
      $("#length").textContent = clock(Math.round(period));
    }
    if (
      tracks.some(
        (b) =>
          b.length !== tracks[0].length || b.duration < length - 0.0001 || b.duration > length + 0.09,
      )
    )
      throw new Error("Stems are not aligned");
    return tracks;
  } finally {
    clearTimeout(timeout);
    if (loading === controller) loading = null;
  }
}

function startTogether(tracks) {
  // A key may have been released before decoding finished. Apply the current
  // state exactly, even if the audio context was suspended during that change.
  for (const ch of channels) {
    ch.gain.gain.cancelScheduledValues(context.currentTime);
    ch.gain.gain.setValueAtTime(ch.target, context.currentTime);
  }
  // Some decoders include the MP3 encoder and decoder delay. Trim it exactly once.
  const offset =
    tracks[0].duration > period + 0.02 ? Math.min(tracks[0].duration - period, 1105 / 44100) : 0;
  bus = context.createGain();
  bus.gain.value = 0;
  bus.connect(context.destination);
  sources = tracks.map((buffer, i) => {
    const src = context.createBufferSource();
    src.buffer = buffer;
    src.connect(channels[i].gain);
    channels[i].meterNode.connect(bus);
    return src;
  });
  epoch = context.currentTime + 0.035;
  bus.gain.setValueAtTime(0, epoch);
  bus.gain.linearRampToValueAtTime(0.92, epoch + 0.006);
  // A seek or song change can leave an earlier mix fading out. Its ending
  // only releases its own nodes and must never reset the new transport.
  const playing = sources,
    out = bus;
  playing[0].onended = () => {
    playing.forEach((src) => src.disconnect());
    channels.forEach((ch) => ch.meterNode.disconnect(out));
    out.disconnect();
    if (sources === playing) {
      sources = [];
      stop();
      // Once disconnected the browser can stop advancing AudioParams.
      // Clear released Hold levels immediately, even on a suspended clock.
      if (mode === "hold") {
        for (const { gain } of channels) {
          gain.gain.cancelScheduledValues(0);
          gain.gain.value = 0;
        }
      }
    }
  };
  playing.forEach((src) => src.start(epoch, offset + cue, period - cue));
  setPhase("playing");
  draw();
}

async function play() {
  const attempt = ++ticket;
  setPhase("loading");
  try {
    if (!context) setup();
    // Resume inside the initiating gesture, before waiting for fetch or decode.
    const resuming = context.resume();
    if (!buffers) {
      const pending = load();
      buffers = pending;
      pending.catch(() => {
        if (buffers === pending) buffers = null;
      });
    }
    const [tracks] = await Promise.all([buffers, resuming]);
    if (attempt !== ticket) return;
    if (context.state !== "running") throw new Error("Audio unavailable");
    decoded = tracks;
    startTogether(tracks);
  } catch {
    if (attempt === ticket) {
      stop("error");
      if (temporary) {
        buffers = null;
        temporary = null;
        enableImport();
        $("#duration").hidden = true;
        $(".track-credit").textContent =
          "Check that all four MP3s decode and have identical lengths, then choose them again.";
      }
    }
  }
}

function fadeOut() {
  cancelAnimationFrame(frame);
  if (sources.length) {
    const out = bus,
      now = context.currentTime;
    out.gain.cancelScheduledValues(now);
    out.gain.setTargetAtTime(0, now, 0.003);
    sources.forEach((src) => src.stop(now + 0.022));
    sources = [];
  }
}

function stop(next = "idle") {
  clearHolds();
  ticket++;
  clearTimeout(pendingSeek);
  pendingSeek = null;
  cue = 0;
  fadeOut();
  // Let the final ramp finish. A newer Play invalidates this suspension.
  const stopped = ticket;
  if (context)
    setTimeout(() => {
      if (ticket === stopped && context.state === "running") context.suspend().catch(() => {});
    }, 65);
  setPhase(next);
  paintClock(0);
}

function paintClock(t) {
  const display = clock(t);
  if ($("#time").textContent !== display) {
    $("#time").textContent = display;
  }
  if (!period || $(".scrub").hidden) return;
  seek.value = t;
  if (seek.getAttribute("aria-valuetext") !== display) seek.setAttribute("aria-valuetext", display);
  $(".wave i").style.transform = "scaleX(" + t / period + ")";
}

// Scrubbing a stopped record only cues it. A running seek schedules the
// four buffers at a new common offset, preserving the current chord.
seek.addEventListener("input", () => {
  const position = Number(seek.value);
  paintClock(position);
  if (phase !== "playing") {
    cue = position;
    return;
  }
  clearTimeout(pendingSeek);
  pendingSeek = setTimeout(() => {
    pendingSeek = null;
    if (phase !== "playing" || !decoded) return;
    cue = position;
    fadeOut();
    startTogether(decoded);
  }, 75);
});

let painted = 0;
function draw(stamp = 0) {
  if (phase !== "playing") return;
  frame = requestAnimationFrame(draw);
  // In reduced motion, only step the time and signal indicators a few times a second.
  if (stamp && stamp - painted < (reduced.matches ? 300 : 33)) return;
  painted = stamp;
  if (!pendingSeek) paintClock(Math.min(period, cue + Math.max(0, context.currentTime - epoch)));
  for (const ch of channels) {
    if (!ch.on) continue;
    ch.meterNode.getFloatTimeDomainData(ch.samples);
    let sum = 0;
    for (const x of ch.samples) sum += x * x;
    const rms = Math.sqrt(sum / ch.samples.length);
    const level = reduced.matches ? (rms > 0.0003 ? 1 : 0) : Math.min(1, Math.sqrt(rms) * 2.3);
    ch.meter.style.transform = "scaleX(" + level + ")";
  }
}

readTrack();
transport.addEventListener("click", () => (phase === "idle" || phase === "error" ? play() : stop()));
$("#reset-mix").addEventListener("click", () => {
  channels.forEach((ch) => {
    ch.level = 1;
    if (mode === "toggle") ch.on = true;
  });
  update();
});

function describePads() {
  $("#rotation").textContent =
    mode === "hold" ? "Drag to rotate · Hold a pad" : "Drag to rotate · Tap a pad";
}

for (const radio of document.querySelectorAll('input[name="mode"]')) {
  radio.checked = radio.value === mode;
  radio.addEventListener("change", () => {
    if (!radio.checked || mode === radio.value) return;
    // Switching to Toggle arms the full mix. Stop first so it never comes
    // through unexpectedly when the previous transport was running silently.
    stop();
    mode = radio.value;
    $("#mix-demo").dataset.mode = mode;
    $("#instructions").textContent =
      mode === "hold"
        ? "Hold A, S, D or F to play a part. Hold all four to hear the full mix."
        : "Press Play, then tap a key or pad to mute or bring back a part.";
    if (model) describePads();
    channels.forEach((ch) => (ch.on = mode === "toggle" && ch.level > 0));
    update();
  });
}

const keyToken = (e) => "key:" + (e.code || e.key.toLowerCase());
document.addEventListener("keydown", (e) => {
  if (
    e.defaultPrevented ||
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    e.isComposing ||
    e.target.isContentEditable ||
    e.target.closest?.("textarea, select:not(#song-chooser), input:not([type=range],[type=radio])")
  )
    return;
  let i = keys.indexOf(e.key.toLowerCase());
  // Native button activation fires on click. In Hold we also need key-up.
  if (mode === "hold" && (e.key === " " || e.key === "Enter"))
    i = channels.findIndex((ch) => ch.button === e.target);
  if (i < 0 || $("#mix-demo").getBoundingClientRect().bottom < 30) return;
  e.preventDefault();
  if (e.repeat) return;
  if (!press(i, keyToken(e))) toggle(i);
});
window.addEventListener("keyup", (e) => release(keyToken(e)));
window.addEventListener("blur", () => {
  if (mode === "hold") stop();
});
window.addEventListener("pagehide", () => stop());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
update();

// Preserve the printed view and keyboard, pointer and touch controls without WebGL.
const stage = $("#stage"),
  resetView = $("#reset-view");
function fallback() {
  for (const input of held.keys()) if (input.startsWith("pad:")) release(input);
  model?.destroy();
  model = null;
  stage.classList.remove("ready");
  resetView.hidden = true;
  $("#rotation").textContent = "Static view · Use the mixer controls";
}
async function showDevice() {
  try {
    const { mount } = await import("./device/device.js");
    model = await mount($("#model"), {
      onPad: toggle,
      onPadDown: (index, id) => press(index, "pad:" + id),
      onPadUp: (_, id) => release("pad:" + id),
      reduced: reduced.matches,
      enabled: channels.map((ch) => ch.on),
    });
    model.setEnabled(channels.map((ch) => ch.on));
    $("#model canvas").addEventListener("webglcontextlost", fallback, { once: true });
    stage.classList.add("ready");
    describePads();
    resetView.hidden = false;
  } catch {
    fallback();
  }
}
resetView.addEventListener("click", () => model?.reset());
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        showDevice();
      }
    },
    { rootMargin: "180px" },
  );
  observer.observe(stage);
} else showDevice();
