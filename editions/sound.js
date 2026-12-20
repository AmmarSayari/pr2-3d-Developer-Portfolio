const root = document.documentElement;
const base = root.dataset.edition === "base";
const arcade = root.dataset.edition === "arcade";
const button = document.getElementById(root.dataset.edition + "-sound");
const tones = { hero: 293.66, education: 440, experience: 329.63, projects: 493.88, contact: 587.33 };
const AudioEngine = window.AudioContext || window.webkitAudioContext;
let context, score, suspendTimer;
let chapter = base ? document : null;
let pendingHover, travelingUntil = 0;
let makeScore;
const destination = () => root.dataset.chapter || "hero";
let enabled = true, audible = false, lastCue = -Infinity;
let waiting = false;

function describe() {
  const ar = root.lang === "ar";
  button.setAttribute("aria-label", ar ? "صوت الموقع" : "Site sound");
  button.setAttribute("aria-pressed", String(enabled));
  button.toggleAttribute("data-paused", enabled && !audible && !waiting);
  button.toggleAttribute("data-waiting", waiting);
  button.title = enabled
    ? (ar ? "كتم صوت الموقع" : "Mute site sound")
    : (ar ? "تشغيل صوت الموقع" : "Enable site sound");
}

// Dialog clips can unmount without firing a final pause event.
const removal = new MutationObserver(records => {
  if (records.some(record => [...record.removedNodes].some(node =>
    node.matches?.("video,audio") || node.querySelector?.("video,audio")
  ))) sync();
});
function sync() {
  if (!makeScore) return;
  const playing = chapter && [...chapter.querySelectorAll("video,audio")]
    .some(media => !media.paused && !media.ended && !media.error);
  if (playing) removal.observe(chapter.body, { childList: true, subtree: true });
  else removal.disconnect();
  const wanted = enabled && !document.hidden && !playing;
  if (wanted && !context) {
    try {
      context = new AudioEngine();
      context.onstatechange = sync;
    } catch {
      disable();
      return;
    }
  }
  // Autoplay may be suspended until a user gesture. Do not queue sounds
  // on a frozen clock, or they would all play together on the first tap.
  const wasWaiting = waiting;
  waiting = wanted && context.state !== "running";
  if (waiting && !wasWaiting) resume();
  const next = wanted && !waiting;
  if (next && !score) {
    try {
      score = makeScore(context);
      score.destination?.(destination());
    } catch {
      disable();
      return;
    }
  }
  if (next !== audible) {
    clearTimeout(pendingHover);
    audible = next;
    clearTimeout(suspendTimer);
    score.fade(audible);
    // Let scheduled flight and hover tails expire silently before freezing
    // the audio clock. Otherwise they replay when a video finishes.
    if (!wanted) suspendTimer = setTimeout(() => context.suspend().catch(disable), 2000);
  }
  describe();
}

function disable() {
  enabled = audible = waiting = false;
  makeScore = null;
  clearTimeout(suspendTimer);
  button.hidden = true;
  context?.close().catch(() => {});
}

function resume() {
  context.resume().catch(error => {
    // A denied autoplay attempt is recoverable on a tap or key press.
    if (error.name !== "NotAllowedError") disable();
  });
}

function unlock(event) {
  if (!waiting || event.composedPath().includes(button)) return;
  resume();
}

function cue(event) {
  if (!audible || event.pointerType === "touch" || performance.now() < travelingUntil || performance.now() - lastCue < 135) return;
  const control = event.composedPath().find(node => node.matches?.("a[href],button:enabled,select") ||
    (arcade && node.id === "hero" && node.ownerDocument === document));
  if (!control || control === button || control.contains(event.relatedTarget)) return;
  if (event.type === "focusin" && !control.matches(":focus-visible")) return;
  const id = control.dataset.soundDestination || control.hash?.slice(1) || (arcade && control.id === "hero" ? "hero" : "ui");
  const play = () => {
    lastCue = performance.now();
    score.chime(tones[id] || 392, id);
  };
  clearTimeout(pendingHover);
  // On Base, silent passes across the rail; only sound the chosen stop.
  if (base && event.type === "pointerover") {
    pendingHover = setTimeout(() => {
      if (audible && control.matches(":hover:enabled, a:hover")) play();
    }, 75);
  } else play();
}

function arcadeAction(action) {
  if (audible && performance.now() >= travelingUntil) score.activate?.(action);
}

function listen(doc) {
  for (const event of ["pointerdown", "pointerup", "touchend", "keydown", "click"]) {
    doc.addEventListener(event, unlock, { capture: true, passive: true });
  }
  doc.addEventListener("pointerover", cue);
  doc.addEventListener("focusin", cue);
  if (arcade) {
    doc.addEventListener("click", event => {
      const control = event.target.closest?.("button:enabled");
      if (!control) return;
      if (control.matches(".experience-orbital-v2__close, .journey-station-v2__mobile-sheet-heading button")) arcadeAction("back");
      else if (control.matches('main button[aria-haspopup="dialog"]')) arcadeAction("gallery");
      else if (control.matches('.experience-dossier-v3__index button:not([aria-current]), .journey-station-v2__mobile-trigger')) arcadeAction("select");
      else if (control.closest('.projects-ivory-v2__project, .experience-gallery-v4, [role="dialog"]')) arcadeAction("item");
    }, true);
    doc.addEventListener("change", event => {
      if (event.target.matches(".experience-dossier-v3__mobile-select select")) arcadeAction("select");
    });
    doc.addEventListener("keydown", event => {
      if (!event.repeat && event.key === "Escape" && doc.querySelector('[role="dialog"]')) arcadeAction("back");
    }, true);
  }
  for (const event of ["play", "pause", "ended", "emptied", "error"]) {
    doc.addEventListener(event, sync, true);
  }
}

export function initSound(factory) {
  if (!AudioEngine || !button || !factory) return;
  makeScore = factory;
  button.hidden = false;
  sync();
  new MutationObserver(describe).observe(root, { attributes: true, attributeFilter: ["lang"] });
  new MutationObserver(() => score?.destination?.(destination())).observe(root, {
    attributes: true, attributeFilter: ["data-chapter"],
  });
  document.addEventListener("visibilitychange", sync);
  listen(document);
  button.addEventListener("click", () => {
    try {
      enabled = !enabled;
      sync();
      if (arcade && score?.activate) arcadeAction("start");
      else if (audible) score.chime(tones.hero, "hero");
    } catch { disable(); }
  });
}

export function soundTravel(to, duration) {
  if (!AudioEngine || !button) return;
  if (base || arcade) {
    clearTimeout(pendingHover);
    travelingUntil = performance.now() + duration;
  }
  const doc = document.querySelector("body > iframe")?.contentDocument;
  if (doc && doc !== chapter) {
    chapter = doc;
    if (!button.hidden) doc.documentElement.style.setProperty("--sound-space", "54px");
    listen(doc);
    sync();
  }
  if (audible && duration) score.flight(duration / 1000, tones[to], to, destination());
}
