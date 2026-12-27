import assert from "node:assert/strict";
import test from "node:test";

/** Scroll steps and the layer each one belongs to: the case has three. */
const LAYERS = [0, 1, 2, 2, 2, 3, 4];

test("the kite is assembled layer by layer and is complete only on the last one", async () => {
  const { kiteParts } = await import("../src/experience/kite-parts.js");
  const built = LAYERS.map((_, step) => Object.entries(kiteParts(step)).filter(([, weight]) => weight === 1).map(([name]) => name));
  for (const [step, parts] of built.entries()) {
    for (const [name, weight] of Object.entries(kiteParts(step))) assert.ok(weight === 0 || weight === 1, `${name} is half built at step ${step}`);
    if (step > 0) assert.ok(built[step - 1].every((name) => parts.includes(name)), `step ${step} loses a part`);
  }
  assert.deepEqual(built[0], ["frame"]);
  const lastStepOf = (layer) => LAYERS.lastIndexOf(layer);
  for (let layer = 1; layer < 5; layer++) {
    assert.ok(built[lastStepOf(layer)].length > built[lastStepOf(layer - 1)].length, `layer ${layer} adds nothing to the kite`);
  }
  assert.equal(built.at(-1).length, Object.keys(kiteParts(0)).length);
  assert.ok(built.at(-2).length < built.at(-1).length);
});

/** Runs the page script on a minimal page without WebGL; `canvas2d: false` leaves it with no renderer at all.
 * `motion` runs it without reduced motion, with one paragraph per step and the Custom Highlight API. */
async function start(name, { canvas2d = true, motion = false, hash = "" } = {}) {
  const listeners = {};
  let drawn = 0, frames = 0, callbacks = [], scrollY = 0, resized = () => {};
  const width = 390, height = 844;
  class Element {
    constructor(id) {
      this.id = id;
      this.dataset = {};
      this.classes = new Set();
      this.classList = {
        toggle: (name, on) => on ? this.classes.add(name) : this.classes.delete(name),
        add: (name) => this.classes.add(name),
        remove: (name) => this.classes.delete(name),
        contains: (name) => this.classes.has(name),
      };
      this.clientWidth = width;
      this.clientHeight = height;
      this.offsetWidth = 358;
      this.offsetHeight = 240;
      this.offsetTop = 560;
      this.offsetLeft = 16;
      this.style = {};
      this.attrs = {};
      this.events = {};
      this.inert = false;
    }
    setAttribute(key, value) { this.attrs[key] = value; }
    removeAttribute(key) { delete this.attrs[key]; }
    addEventListener(event, fn) { this.events[event] = fn; }
    querySelector() { return new Element("child"); }
    querySelectorAll(query) {
      if (this.id === "experience") {
        if (query === "[data-chapter]") return chapters;
        if (query === "[data-go]") return controls;
        if (query === "[data-work]") return works;
        if (query === "[data-phase]") return phases;
        if (query === 'a[href^="#cl-"]') return links;
      }
      if (query === "p" && motion) {
        const step = phases.includes(this) ? 2 + phases.indexOf(this) : LAYERS.indexOf(chapters.indexOf(this));
        return [{ step, textContent: Array(WORDS[step]).fill("w").join(" ") }];
      }
      return [];
    }
    replaceChildren() {}
    append() {}
    getBoundingClientRect() {
      const i = stops.indexOf(this);
      const top = i >= 0 ? i * height - scrollY : 0;
      return { left: 0, top, width, height, bottom: top + height };
    }
  }
  const elements = new Map();
  const get = (id) => {
    if (!elements.has(id)) elements.set(id, new Element(id));
    return elements.get(id);
  };
  const stops = LAYERS.map((layer, i) => {
    const el = new Element(`stop-${i}`); el.dataset.layer = String(layer); el.dataset.words = String(WORDS[i]); el.dataset.anchor = `cl-${i}`; return el;
  });
  const phases = Array.from({ length: 3 }, (_, i) => new Element(`phase-${i}`));
  const chapters = Array.from({ length: 5 }, (_, i) => new Element(`chapter-${i}`));
  const controls = Array.from({ length: 5 }, (_, i) => {
    const el = new Element(`control-${i}`); el.dataset.go = String(i); return el;
  });
  const works = Array.from({ length: 3 }, (_, i) => {
    const el = new Element(`work-${i}`); el.dataset.work = String(i); return el;
  });
  const links = [new Element("hero-button")];
  links[0].getAttribute = () => "#cl-1";
  const context = {
    createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData(frame) {
      let visible = 0;
      for (let i = 3; i < frame.data.length; i += 4) if (frame.data[i]) visible++;
      assert.ok(visible > 0, "software-rendered layer is nonempty");
      drawn += visible;
      frames++;
    },
  };
  const root = new Element("root");
  root.lang = "es";
  globalThis.document = {
    getElementById: get, documentElement: root,
    querySelector: () => new Element("header"),
    querySelectorAll: (q) => q === ".scroll-stop" ? stops : [],
    createElement(tag) {
      const el = new Element(tag);
      if (tag === "canvas") el.getContext = (type) => type === "2d" && canvas2d ? context : null;
      return el;
    },
    hidden: false,
    readyState: "loading",
    createTreeWalker(paragraph) {
      let done = false;
      return { currentNode: { step: paragraph.step, length: paragraph.textContent.length }, nextNode: () => !done && (done = true) };
    },
  };
  delete globalThis.CSS;
  if (motion) {
    globalThis.NodeFilter = { SHOW_TEXT: 4 };
    globalThis.Highlight = class extends Set {};
    globalThis.Range = class { setStart(node) { this.step = node.step; } setEnd() {} };
    globalThis.CSS = { highlights: new Map() };
  }
  globalThis.window = { get scrollY() { return scrollY; }, scrollTo(options) { scrollY = options.top; } };
  globalThis.matchMedia = (query) => ({ matches: !motion && query.includes("reduced-motion"), addEventListener() {} });
  globalThis.addEventListener = (event, fn) => { listeners[event] = fn; };
  globalThis.location = { hash };
  globalThis.devicePixelRatio = 1;
  globalThis.requestAnimationFrame = (fn) => callbacks.push(fn);
  globalThis.ResizeObserver = class { constructor(f) { resized = f; } observe() { resized(); } };
  await import(`../src/experience/control-loop.js?${name}`);
  let now = 100;
  const tick = () => { now += 50; const pending = callbacks; callbacks = []; pending.forEach((cb) => cb(now)); };
  const until = async (done, message) => {
    for (let tries = 0; !done(); tries++) {
      assert.ok(tries < 400, message);
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
  };
  return {
    get, root, chapters, phases, controls, works, links, height, tick, until,
    fire: (event, detail = {}) => listeners[event](detail),
    /** Words of a step that are not lit yet. */
    dim: (step) => [...CSS.highlights.get("upcoming")].filter((word) => word.step === step).length,
    resize: () => resized(), scroll: (y) => { scrollY = y; },
    get scrollY() { return scrollY; }, get frames() { return frames; }, get drawn() { return drawn; },
  };
}

/** Words of each step, as in the Spanish texts. */
const WORDS = [0, 36, 17, 10, 11, 49, 27];
/** Walks the scroll from one step to another at a speed in screen hundredths per second; returns what each frame shows. */
function walk(reading, scrollFor, from, to, speed, dt = 1 / 60) {
  const frames = [];
  let q = from, time = 0;
  while (q < to) {
    const segment = Math.min(Math.floor(q), WORDS.length - 2);
    q = Math.min(to, q + (speed * dt) / scrollFor(WORDS[segment + 1]));
    time += dt;
    frames.push({ q, time, lights: reading.update(q, { dt }) });
  }
  return frames;
}

test("a text starts to light up once its layer has settled, at the same scroll per word in every layer", async () => {
  const { createReading, scrollFor, WORD_SCROLL } = await import("../src/experience/reading.js");
  for (let step = 1; step < WORDS.length; step++) {
    const reading = createReading(WORDS);
    const frames = walk(reading, scrollFor, step - 1, step, 8);
    const first = frames.find(({ lights }) => lights[step] > 0);
    const lit = frames.find(({ lights }) => lights[step] === 1);
    assert.equal(reading.travel(first.q), step, `step ${step} lights up while it arrives`);
    assert.ok(lit && lit.q < step, `step ${step} is not complete at its stop`);
    const perWord = ((lit.q - first.q) * scrollFor(WORDS[step])) / WORDS[step];
    assert.ok(Math.abs(perWord - WORD_SCROLL) < 0.25, `step ${step}: ${perWord} per word`);
    if (step < WORDS.length - 1) assert.equal(reading.travel(step + 0.1), step, "the scene holds after the text is lit");
  }
});

test("a flick does not light a text faster than the reading pace, and it catches up on its own", async () => {
  const { createReading, WORDS_PER_SECOND } = await import("../src/experience/reading.js");
  const reading = createReading(WORDS);
  let time = 0, light = 0, longest = 0;
  while (light < 1 && time < 20) {
    const next = reading.update(5, { dt: 1 / 60 })[5];
    longest = Math.max(longest, next - light);
    light = next;
    time += 1 / 60;
  }
  assert.ok(Math.abs(time - WORDS[5] / WORDS_PER_SECOND) < 0.1, `${time} s`);
  assert.ok(longest * WORDS[5] < 1, "more than one word in a frame");
});

test("whoever goes on finds the text complete before it fades, and going back never dims it", async () => {
  const { createReading, scrollFor } = await import("../src/experience/reading.js");
  for (let step = 1; step < WORDS.length - 1; step++) {
    const reading = createReading(WORDS);
    reading.update(step, { dt: 1 / 60 });
    const frames = walk(reading, scrollFor, step, step + 1, 400);
    const fading = frames.find(({ q }) => reading.travel(q) > step + 0.26);
    assert.equal(fading.lights[step], 1, `step ${step} fades half lit`);
    assert.equal(reading.update(step - 0.5, { dt: 1 / 60 })[step], 1);
  }
  const half = createReading(WORDS);
  const reached = walk(half, () => 60, 0, 0.7, 5).at(-1).lights[1];
  assert.ok(reached > 0 && reached < 1);
  assert.equal(half.update(0.3, { dt: 1 / 60 })[1], reached);
  assert.equal(createReading(WORDS).update(0)[0], 1, "the first layer is lit from the start");
});

test("with the motion paused the text on screen is complete at once, and the others wait", async () => {
  const { createReading } = await import("../src/experience/reading.js");
  const still = createReading(WORDS);
  assert.equal(still.update(0.7, { lit: true })[1], 1);
  assert.equal(still.update(0.7)[1], 1, "it stays lit when the motion resumes");
  assert.deepEqual(still.update(5, { lit: true, follow: false }), [1, 1, 0, 0, 0, 1, 0]);
});

test("a text that was not seen keeps its lighting for later, and one that started completes as it leaves", async () => {
  const { createReading, scrollFor } = await import("../src/experience/reading.js");
  const dt = 1 / 60;
  const reading = createReading(WORDS);
  // A jump over four steps: they go by, but nobody reads them.
  for (let q = 0; q < 5; q += 0.1) reading.update(q, { dt, follow: false });
  assert.deepEqual(reading.update(5, { dt, follow: false }).slice(1), [0, 0, 0, 0, 0, 0]);
  const started = reading.update(5, { dt, follow: false, rest: true })[5];
  assert.ok(started > 0 && started * WORDS[5] < 1, "it starts at the reading pace");
  // The start does not depend on staying still, nor on more scroll.
  assert.ok(reading.update(4.6, { dt: 1 })[5] > started);
  // Back up with the wheel: the text left behind completes, and the one before plays when it settles.
  let q = 4.6;
  while (reading.travel(q) > 4) {
    q -= 0.01;
    const lights = reading.update(q, { dt });
    if (reading.travel(q) < 4.74) assert.equal(lights[5], 1, "it fades half lit");
    if (reading.travel(q) > 4) assert.equal(lights[4], 0, "it lights up before it arrives");
  }
  const four = reading.update(q, { dt: 0.2 })[4];
  assert.ok(four > 0 && four < 1);
  // Resting while the scene is still between two steps lights the text on screen too.
  const between = createReading(WORDS);
  const place = 1 + (16 + 22 * 0.3) / scrollFor(WORDS[2]);
  assert.ok(Math.abs(between.travel(place) - 1.3) < 1e-9);
  const seen = between.update(place, { dt: 0.5, follow: false, rest: true })[1];
  assert.ok(seen > 0 && seen < 1);
  assert.equal(between.update(place + 0.1, { dt, follow: false })[1], 1);
});

test("arriving by the hero button, the menu, a link or the keyboard plays the lighting of the text", async () => {
  const { WORDS_PER_SECOND } = await import("../src/experience/reading.js");
  /** Seconds from the first word to the last one, without more scroll. */
  const play = (page, step, how) => {
    let ticks = 0, first = 0;
    while (page.dim(step) > 0) {
      assert.ok(++ticks < 400, `${how}: the text of step ${step} never completes`);
      page.tick();
      if (!first && page.dim(step) < WORDS[step]) first = ticks;
    }
    const seconds = (ticks - first) * 0.05, expected = WORDS[step] / WORDS_PER_SECOND;
    assert.ok(Math.abs(seconds - expected) < 0.4, `${how}: step ${step} lights up in ${seconds} s, not ${expected}`);
  };
  const page = await start("arrive", { motion: true });
  page.tick();
  await page.until(() => page.root.classList.contains("control-loop-scene"), "the scene never loaded");
  page.links[0].events.click({ preventDefault() {} });
  play(page, 1, "hero button");
  page.controls[3].events.click();
  play(page, 5, "menu");
  for (const step of [2, 3, 4]) assert.equal(page.dim(step), WORDS[step], `step ${step} was skipped, not read`);
  page.fire("keydown", { key: "PageDown" });
  page.scroll(6 * page.height);
  play(page, 6, "Page Down");
  page.controls[2].events.click();
  play(page, 2, "menu, back to a skipped step");
  page.controls[1].events.click();
  for (let i = 0; i < 40; i++) page.tick();
  assert.equal(page.dim(1), 0, "a text already lit stays lit");
  // The wheel over a text that is playing does not stop it.
  page.fire("keydown", { key: " " });
  page.scroll(3 * page.height);
  for (let i = 0; page.dim(3) === WORDS[3] && i < 100; i++) page.tick();
  page.fire("wheel");
  page.scroll(2.8 * page.height);
  for (let i = 0; i < 40; i++) page.tick();
  assert.equal(page.dim(3), 0, "Space, then the wheel");

  const linked = await start("arrive-by-link", { motion: true, hash: "#cl-5" });
  linked.tick();
  await linked.until(() => linked.root.classList.contains("control-loop-scene"), "the scene never loaded");
  assert.equal(linked.dim(5), WORDS[5], "the text is complete before anybody sees it");
  play(linked, 5, "link");
  assert.equal(linked.dim(1), WORDS[1]);
  linked.get("pause").events.click();
  linked.controls[1].events.click();
  linked.tick();
  assert.equal(linked.dim(1), 0, "paused, the text is complete at once");
});

test("a page opened on a layer stays there when the browser jumps to the anchor on its own", async () => {
  const page = await start("landing", { motion: true, hash: "#cl-5" });
  page.tick();
  await page.until(() => page.root.classList.contains("control-loop-scene"), "the scene never loaded");
  page.scroll(5.7 * page.height);
  page.tick();
  assert.equal(page.scrollY, 5 * page.height);
  document.readyState = "complete";
  page.scroll(5.7 * page.height);
  page.tick();
  assert.equal(page.scrollY, 5 * page.height, "the last jump comes with the load");
  page.scroll(5.7 * page.height);
  page.tick();
  assert.equal(page.scrollY, 5.7 * page.height, "after that the scroll is free");
  // On the last layer, the jump goes past the end of the journey.
  const last = await start("landing-last", { motion: true, hash: "#cl-6" });
  last.tick();
  await last.until(() => last.root.classList.contains("control-loop-scene"), "the scene never loaded");
  last.scroll(6.7 * last.height);
  last.tick();
  assert.equal(last.scrollY, 6 * last.height);
  // Whoever moves before the load is not held back.
  const early = await start("landing-early", { motion: true, hash: "#cl-5" });
  early.tick();
  await early.until(() => early.root.classList.contains("control-loop-scene"), "the scene never loaded");
  early.fire("wheel");
  early.scroll(5.7 * early.height);
  early.tick();
  assert.equal(early.scrollY, 5.7 * early.height);
});

test("without any renderer the page goes back to the plain content and stays there", async () => {
  const warn = console.warn;
  console.warn = () => {};
  try {
    const page = await start("no-renderer", { canvas2d: false });
    page.tick();
    await page.until(() => !page.root.classList.contains("control-loop-ready"), "the page never gave up");
    page.resize();
    page.tick();
    for (const el of [...page.chapters, ...page.phases, page.get("portrait")]) {
      assert.equal(el.inert, false);
      assert.equal(el.attrs["aria-hidden"], undefined);
    }
    assert.ok(!page.root.classList.contains("control-loop-ready"));
  } finally {
    console.warn = warn;
  }
});

test("software renderer draws every scroll step, the case phases and the Barrilete stages", async () => {
  const page = await start("software");
  const { get, root, chapters, phases, controls, works, height, tick } = page;
  assert.ok(root.classList.contains("control-loop-ready"), "the text is laid out before the scene loads");
  assert.equal(get("pause").attrs["aria-pressed"], "true");
  assert.equal(page.frames, 0);
  tick();
  await page.until(() => root.classList.contains("control-loop-scene"), "the scene never loaded");
  const steps = [];
  for (let step = 0; step < LAYERS.length; step++) {
    page.scroll(step * height);
    const before = page.frames;
    tick();
    assert.equal(page.frames, before + 1, `step ${step} is drawn`);
    assert.equal(chapters.findIndex((el) => el.classList.contains("active")), LAYERS[step]);
    chapters.forEach((el, i) => assert.equal(el.inert, i !== LAYERS[step], `chapter ${i} at step ${step}`));
    assert.equal(controls[LAYERS[step]].attrs["aria-current"], "step");
    steps.push(phases.findIndex((el) => Number(el.style.opacity) === 1));
  }
  assert.deepEqual(steps.slice(2, 5), [0, 1, 2], "the case moves through risk, review and decision");
  assert.equal(get("portrait").attrs["aria-hidden"], "false");
  assert.match(get("portrait").style.transform, /translate3d/);
  // Every menu button goes to the first step of its layer.
  for (let layer = 0; layer < 5; layer++) {
    controls[layer].events.click();
    assert.equal(page.scrollY, LAYERS.indexOf(layer) * height);
    tick();
    assert.equal(controls[layer].attrs["aria-current"], "step");
  }
  assert.ok(page.drawn > 0);
  controls[3].events.click();
  tick();
  for (const i of [1, 2, 0]) {
    works[i].events.click();
    const before = page.frames;
    tick();
    assert.equal(works[i].attrs["aria-pressed"], "true");
    assert.equal(page.frames, before + 1, `stage ${i} is drawn`);
  }
  // Nothing moves while paused, so nothing is drawn again.
  const still = page.frames;
  tick();
  assert.equal(page.frames, still);
  get("pause").events.click();
  assert.equal(get("pause").attrs["aria-pressed"], "false");
  tick();
  assert.equal(page.frames, still + 1);
});
