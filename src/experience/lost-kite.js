// Pulling the string of the 404 page: the string catches the kite, brings it closer and then the
// link is followed. Without this script, or with reduced motion, it is a normal link.
const PULL_MS = 1300;
/** Part of the time that the string takes to reach the kite. */
const REACH = 0.4;

const link = document.querySelector(".pull");
const sky = document.querySelector(".lost main");
const kite = document.querySelector(".kite");
const end = document.querySelector(".kite-end");
const path = document.querySelector(".pulled path");
const ease = (t) => t * t * (3 - 2 * t);
let frame = 0;

function reset() {
  cancelAnimationFrame(frame);
  frame = 0;
  sky.classList.remove("pulling");
  kite.style.translate = kite.style.scale = "";
  path.removeAttribute("d");
}

function pull() {
  const started = performance.now();
  // Where the drift has left the kite: it is pulled from there.
  const box = sky.getBoundingClientRect(), hold = link.getBoundingClientRect(), far = end.getBoundingClientRect();
  const from = { x: hold.right - box.left - 2, y: hold.top + hold.height / 2 - box.top };
  const back = { x: (hold.right - far.left) * 0.34, y: (hold.top - far.top) * 0.42 };
  sky.classList.add("pulling");
  const step = (now) => {
    const t = Math.min(1, Math.max(0, (now - started) / PULL_MS));
    const reach = ease(Math.min(1, t / REACH)), tug = ease(Math.max(0, (t - REACH) / (1 - REACH)));
    kite.style.translate = `${back.x * tug}px ${back.y * tug}px`;
    kite.style.scale = String(1 + 0.22 * tug);
    const at = end.getBoundingClientRect();
    const x = from.x + (at.left - box.left - from.x) * reach, y = from.y + (at.top - box.top - from.y) * reach;
    // The string hangs until it is tight.
    const slack = 70 * (1 - reach) + 12 * (1 - tug);
    path.setAttribute("d", `M${from.x} ${from.y}Q${(from.x + x) / 2} ${(from.y + y) / 2 + slack} ${x} ${y}`);
    if (t < 1) frame = requestAnimationFrame(step);
    else location.assign(link.href);
  };
  frame = requestAnimationFrame(step);
}

link.addEventListener("click", (event) => {
  // A second click does not wait; a new tab or a modified click is the browser's business.
  if (frame || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  event.preventDefault();
  pull();
});
// Coming back with the browser's Back button finds the kite far away again.
addEventListener("pageshow", (event) => event.persisted && reset());
