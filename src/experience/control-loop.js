// Runs the pinned home: scroll position, text, layer menu and motion control. It loads with the page
// and stays small; the 3D scene (scene.js, with Three.js) arrives later and only draws.
// Without this script, or without any renderer, the Astro markup is the readable page.
import { clamp, ease, lerp } from "./kite-parts.js";
import { createReading } from "./reading.js";
import { createWordLight } from "./word-light.js";

const root = document.documentElement;
const lang = root.lang === "es" ? "es" : "en";
const byId = (id) => document.getElementById(id);
const experience = byId("experience");
const pauseButton = byId("pause");
const portrait = byId("portrait");
const caption = portrait.querySelector("figcaption");
const hint = byId("hint");
const chapters = [...experience.querySelectorAll("[data-chapter]")];
const phases = [...experience.querySelectorAll("[data-phase]")];
const nav = experience.querySelector(".journey-nav");
const menu = [...experience.querySelectorAll("[data-go]")];
const works = [...experience.querySelectorAll("[data-work]")];
const stops = [...document.querySelectorAll(".scroll-stop")];
/** The layer of each scroll step. */
const layers = stops.map((stop) => Number(stop.dataset.layer));
const LAST = stops.length - 1;
const PHASE_START = layers.indexOf(2);
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
/** Where the text goes beside the scene; the same condition as in control-loop.css. */
const beside = matchMedia("(orientation: landscape) and (min-width: 1000px), (orientation: landscape) and (max-height: 520px)");
/** The explanation of each step: the case has one per phase, the other layers one per layer. */
const wordLight = createWordLight(
  layers.map((layer, step) => [...(layer === 2 ? phases[step - PHASE_START] : chapters[layer]).querySelectorAll("p")]),
);
const reading = createReading(stops.map((stop) => Number(stop.dataset.words)));

let paused = reduced.matches;
let selectedWork = 0;
let active = -1;
let view = null;
let stopped = false;
/** Scroll position, smoothed, in steps. */
let position = -1;
/** Whether the words follow the scroll (wheel, touch) or the reader jumps (menu, link, keyboard, reload). */
let follow = false;
/** Where the last frame was going, and for how long it has not changed, in seconds. */
let lastTarget = -1;
let still = 0;
/** Without a change for this long, the scroll has ended; between two layers it may be only a pause. */
const SCROLL_END = 0.1;
const SCROLL_PAUSE = 0.6;
/** The step that the address of the page asks for, until the page has loaded or the reader moves. */
let landing = -1;
let elapsed = 0;
let lastDraw = 0;
let drawn = "";
let layoutVersion = 0;
let W = 1;
let H = 1;
/** For each step, the area of the screen that its text leaves free. */
let regions = [];
let captionWidth = 0;
const pointer = { x: 0, y: 0 };

const text = {
  pause: lang === "es" ? ["Pausar", "Pausar movimiento"] : ["Pause", "Pause motion"],
  resume: lang === "es" ? ["Reanudar", "Reanudar movimiento"] : ["Resume", "Resume motion"],
};

function goToStep(step, instant = paused || reduced.matches) {
  follow = false;
  landing = -1;
  const top = stops[step].getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top, behavior: instant ? "instant" : "smooth" });
}

function updatePause() {
  const [label, name] = paused ? text.resume : text.pause;
  pauseButton.setAttribute("aria-pressed", String(paused));
  pauseButton.setAttribute("aria-label", name);
  pauseButton.querySelector("span").textContent = label;
  root.classList.toggle("motion-paused", paused);
}

function updateWork() {
  works.forEach((button, i) => {
    button.classList.toggle("selected", i === selectedWork);
    button.setAttribute("aria-pressed", String(i === selectedWork));
  });
}

function changeActive(layer) {
  active = layer;
  chapters.forEach((el, i) => {
    el.classList.toggle("active", i === layer);
    el.inert = i !== layer;
    el.setAttribute("aria-hidden", String(i !== layer));
  });
  menu.forEach((el, i) => {
    el.classList.toggle("current", i === layer);
    if (i === layer) el.setAttribute("aria-current", "step");
    else el.removeAttribute("aria-current");
  });
  portrait.setAttribute("aria-hidden", String(layer !== layers[LAST]));
}

/** Scroll position in steps; the steps do not all have the same height. */
function scrollSteps() {
  const tops = stops.map((stop) => stop.getBoundingClientRect().top);
  let i = 0;
  while (i < LAST - 1 && tops[i + 1] <= 0) i++;
  return clamp(i - tops[i] / Math.max(tops[i + 1] - tops[i], 1), 0, LAST);
}

function layout() {
  W = experience.clientWidth;
  H = experience.clientHeight;
  if (stopped || !W || !H) return;
  const header = document.querySelector(".header").offsetHeight;
  // On narrow screens the layer menu is a column of dots at the right edge.
  const side = W <= 860 ? 30 : 0;
  const top = header + 4;
  const right = nav.offsetLeft - 14;
  const areas = chapters.map((el) =>
    beside.matches
      ? { x: el.offsetLeft + el.offsetWidth + 14, y: top + 6, w: Math.max(right - el.offsetLeft - el.offsetWidth - 14, 120), h: H - top - 24 }
      : { x: 10, y: top, w: W - 20 - side, h: Math.max(el.offsetTop - top - 14, 120) },
  );
  // The portrait of the last layer has a caption under it.
  const last = areas[layers[LAST]];
  last.h = Math.max(last.h - caption.offsetHeight - 12, 100);
  regions = layers.map((layer) => areas[layer]);
  captionWidth = caption.offsetWidth;
  view?.resize(W, H);
  layoutVersion++;
}

/** Full around its own step and gone halfway to the next one, so two texts never overlap. */
const presence = (away) => ease(clamp((0.5 - Math.abs(away)) / 0.24));

function placeText(p, q) {
  const place = (el, weight, shift) => {
    el.style.visibility = weight > 0.005 ? "visible" : "hidden";
    el.style.opacity = String(weight);
    // A hidden text goes back to its place: shifted, it would add scroll inside its layer.
    el.style.transform = `translate3d(0,${(weight > 0.005 ? shift : 0).toFixed(1)}px,0)`;
  };
  chapters.forEach((el, i) => {
    const first = layers.indexOf(i);
    const last = layers.lastIndexOf(i);
    const away = p < first ? p - first : p > last ? p - last : 0;
    place(el, presence(away), -away * H * 0.12);
  });
  phases.forEach((el, i) => {
    const step = PHASE_START + i;
    // The first and last phases stay while the whole layer comes and goes.
    const away = clamp(p, PHASE_START, PHASE_START + phases.length - 1) - step;
    place(el, presence(away), -away * 26);
  });
  const hintWeight = clamp(1 - q / 0.3);
  hint.style.opacity = String(hintWeight);
  hint.style.visibility = hintWeight > 0 ? "visible" : "hidden";
}

function placePortrait(p, spot) {
  const weight = ease(clamp((p - (LAST - 0.6)) / 0.55));
  portrait.style.visibility = weight > 0.01 ? "visible" : "hidden";
  portrait.style.opacity = String(weight);
  portrait.style.width = `${spot.size.toFixed(1)}px`;
  portrait.style.transform = `translate3d(${(spot.x - spot.size / 2).toFixed(1)}px,${(spot.y - spot.size / 2).toFixed(1)}px,0)`;
  // The caption is wider than a small portrait: keep it on the screen.
  caption.style.marginLeft = `${Math.max(0, 8 + captionWidth / 2 - spot.x).toFixed(1)}px`;
}

function frame(now) {
  if (stopped) return;
  requestAnimationFrame(frame);
  if (document.hidden || !regions.length || experience.getBoundingClientRect().bottom <= 0) return;
  if (now - lastDraw < (view?.software ? 33 : 14)) return;
  const dt = lastDraw ? Math.min((now - lastDraw) / 1000, 0.065) : 0.016;
  // The words keep their pace in seconds also where the scene draws slowly.
  const sinceLast = lastDraw ? Math.min((now - lastDraw) / 1000, 0.25) : 0;
  lastDraw = now;
  if (landing >= 0) {
    // While it loads, the browser also jumps to the anchor, which is the text and not its place in the scroll.
    const step = landing;
    const loaded = document.readyState === "complete";
    if (Math.abs(stops[step].getBoundingClientRect().top) > 1) goToStep(step, true);
    landing = loaded ? -1 : step;
  }
  const target = scrollSteps();
  // Paused or with reduced motion there is no travel: each step is a still picture.
  if (paused) position = Math.round(reading.travel(target));
  else if (reduced.matches || position < 0) position = target;
  else position = Math.abs(position - target) < 0.0005 ? target : lerp(position, target, 1 - Math.exp(-dt * 10));
  if (!paused) elapsed += dt;
  const key = [position, selectedWork, layoutVersion, Boolean(view)].join();
  still = target === lastTarget ? still + sinceLast : 0;
  lastTarget = target;
  // The scene settles before the smoothed position does.
  const going = reading.travel(target);
  const rest = still >= (Number.isInteger(going) ? SCROLL_END : SCROLL_PAUSE) && Math.abs(reading.travel(position) - going) < 0.01;
  wordLight.paint(reading.update(position, { dt: sinceLast, lit: paused || reduced.matches, follow, rest }));
  if (paused && key === drawn) return;
  drawn = key;

  const p = reading.travel(position);
  const layer = layers[Math.round(p)];
  if (layer !== active) changeActive(layer);
  placeText(p, position);
  const last = regions[LAST];
  let spot = { x: last.x + last.w / 2, y: last.y + last.h * 0.42, size: Math.min(last.w, last.h) * 0.6 };
  if (view) {
    try {
      spot = view.render({ p, time: elapsed, selectedWork, regions, W, H, pointer: paused ? { x: 0, y: 0 } : pointer });
    } catch (error) {
      giveUp(error);
      return;
    }
  }
  placePortrait(p, spot);
}

/** No renderer works: back to the plain page. */
function giveUp(error) {
  stopped = true;
  view = null;
  wordLight.clear();
  root.classList.remove("control-loop-ready", "control-loop-scene");
  for (const el of [...chapters, ...phases, portrait, caption]) {
    el.inert = false;
    el.removeAttribute("aria-hidden");
    el.removeAttribute("style");
  }
  console.warn("Control Loop: using static content", error);
}

async function loadScene() {
  try {
    const { createView } = await import("./scene.js");
    view = await createView({ mount: byId("scene"), labels: byId("labels"), lang });
    view.resize(W, H);
    root.classList.add("control-loop-scene");
  } catch (error) {
    giveUp(error);
  }
}

pauseButton.addEventListener("click", () => {
  paused = !paused;
  updatePause();
});
reduced.addEventListener?.("change", (event) => {
  paused = event.matches;
  updatePause();
});
works.forEach((button) =>
  button.addEventListener("click", () => {
    selectedWork = Number(button.dataset.work);
    updateWork();
  }),
);
menu.forEach((button) => button.addEventListener("click", () => goToStep(layers.indexOf(Number(button.dataset.go)))));
experience.querySelectorAll('a[href^="#cl-"]').forEach((link) =>
  link.addEventListener("click", (event) => {
    event.preventDefault();
    goToStep(stops.findIndex((stop) => `#${stop.dataset.anchor}` === link.getAttribute("href")));
  }),
);
const SCROLL_KEYS = ["PageDown", "PageUp", " ", "ArrowDown", "ArrowUp", "Home", "End"];
addEventListener("keydown", ({ key }) => {
  if (!SCROLL_KEYS.includes(key)) return;
  follow = false;
  landing = -1;
});
for (const gesture of ["wheel", "touchmove"]) {
  addEventListener(gesture, () => {
    follow = true;
    landing = -1;
  }, { passive: true });
}
// The scroll bar.
addEventListener("pointerdown", () => (landing = -1));
/** A link from elsewhere to one layer, such as /#cl-barrilete. */
function goToHash() {
  const step = stops.findIndex((stop) => `#${stop.dataset.anchor}` === location.hash);
  if (step >= 0) goToStep(step, true);
}
addEventListener("hashchange", goToHash);
experience.addEventListener("pointermove", (event) => {
  if (event.pointerType === "touch") return;
  pointer.x = event.clientX / W - 0.5;
  pointer.y = event.clientY / H - 0.5;
});
experience.addEventListener("pointerleave", () => {
  pointer.x = pointer.y = 0;
});

window.controlLoopStarted = true;
root.classList.add("control-loop-ready");
updatePause();
updateWork();
changeActive(0);
// The size of the texts decides the room of the scene: measure again when a font or the window changes it.
const observer = new ResizeObserver(layout);
[experience, ...chapters].forEach((el) => observer.observe(el));
goToHash();
landing = stops.findIndex((stop) => `#${stop.dataset.anchor}` === location.hash);
requestAnimationFrame(frame);
// The text paints first; compiling Three.js waits for it.
requestAnimationFrame(() => setTimeout(loadScene));
