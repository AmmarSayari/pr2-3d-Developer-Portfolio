import { field, canvasDisk, starField, homeView } from "./light.js";
import { createDisk, optics } from "./orbit.js";
import { initSound } from "../sound.js";
import { createScore } from "./score.js";
import { createAmbience } from "./moonlit-keys.js";

initSound(ctx => createScore(ctx, createAmbience));

const key = "amar9dev.portfolio.language.v1";
const root = document.documentElement;
const toggle = document.querySelector("button");
const portrait = document.querySelector(".portrait img");
const translations = [...document.querySelectorAll("[data-ar]")];
for (const element of translations) element.dataset.en = element.textContent;

function setLanguage(language) {
  const arabic = language === "ar";
  root.lang = language;
  root.dir = arabic ? "rtl" : "ltr";
  portrait.alt = arabic ? "عمار الصيعري" : "Ammar Al-sayari";
  toggle.ariaLabel = arabic ? "التبديل إلى الإنجليزية" : "Switch to Arabic";
  document.querySelector("nav").ariaLabel = arabic ? "أقسام الموقع" : "Portfolio destinations";
  for (const element of translations) element.textContent = element.dataset[language];
}

try {
  if (localStorage.getItem(key) === "ar") setLanguage("ar");
} catch { /* Storage can be disabled in private windows. */ }
toggle.onclick = () => {
  setLanguage(root.lang === "en" ? "ar" : "en");
  try { localStorage.setItem(key, root.lang); } catch { /* Keep the session selection. */ }
};

const main = document.querySelector("main");
const stars = document.querySelector("#stars");
let disk = document.querySelector("#disk");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let timer, frame, lastSize, lastTick, renderStars, renderer;
let seconds = 0;
const suspended = () => document.hidden || (root.dataset.chapter && root.dataset.chapter !== "hero");
optics.hero = () => ({
  stars, disk, seconds, gpu: !!renderer?.resize && !renderer?.fallback,
  draw(time,view) {
    seconds=time;
    renderStars(seconds,view);
    renderer.draw(seconds,view);
  }
});

function tick(now) {
  if (suspended() || reduced.matches) return;
  frame = requestAnimationFrame(tick);
  if (optics.flying) { lastTick=now; return; }
  const elapsed = now - lastTick;
  if (elapsed < 1000/30 - 1) return;
  lastTick = now;
  seconds += Math.min(elapsed, 100)/1000;
  renderer?.draw(seconds);
  renderStars(seconds);
}

function sync() {
  clearTimeout(timer);
  cancelAnimationFrame(frame);
  if (suspended()) return;
  const width = main.clientWidth, height = main.clientHeight;
  const size = [width,height,devicePixelRatio].join("/");
  if (size !== lastSize) {
    if (!lastSize) {
      renderer = createDisk(disk, field);
      if (!renderer) {
        // A canvas with a failed GL program cannot also supply a 2D context.
        const replacement = disk.cloneNode();
        disk.replaceWith(replacement);
        disk = replacement;
        renderer = canvasDisk(disk);
      }
    }
    const scale = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1650000/(width*height*1.1664)));
    const view = homeView(width,height);
    renderStars = starField(stars,width,height,Math.max(1,scale),view);
    renderer.resize(width,height,scale,view);
    lastSize = size;
  }
  renderStars(seconds);
  renderer?.draw(seconds);
  lastTick = performance.now();
  if (!reduced.matches) frame = requestAnimationFrame(tick);
}

disk.addEventListener("webglcontextlost", event => {
  event.preventDefault();
  cancelAnimationFrame(frame);
});
disk.addEventListener("webglcontextrestored", () => {
  lastSize = undefined;
  sync();
});
new ResizeObserver(() => {
  clearTimeout(timer);
  if (!document.hidden) timer = setTimeout(sync, lastSize ? 120 : 0);
}).observe(main);
document.addEventListener("visibilitychange", sync);
new MutationObserver(sync).observe(root, {attributes:true, attributeFilter:["data-chapter"]});
function resetView() {
  stars.style.transform = "";
}
main.addEventListener("pointermove", event => {
  if (reduced.matches || suspended()) return;
  const x = 2*event.clientX/main.clientWidth - 1;
  const y = 2*event.clientY/main.clientHeight - 1;
  stars.style.transform = `translate(${-x*.75}%, ${-y*.85}%)`;
});
main.addEventListener("pointerleave", resetView);
reduced.addEventListener("change", () => {
  resetView();
  sync();
});
sync();
