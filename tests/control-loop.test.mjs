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

/** Runs the page script on a minimal page without WebGL; `canvas2d: false` leaves it with no renderer at all. */
async function start(name, { canvas2d = true } = {}) {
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
    const el = new Element(`stop-${i}`); el.dataset.layer = String(layer); el.dataset.words = String(WORDS[i]); return el;
  });
  const phases = Array.from({ length: 3 }, (_, i) => new Element(`phase-${i}`));
  const chapters = Array.from({ length: 5 }, (_, i) => new Element(`chapter-${i}`));
  const controls = Array.from({ length: 5 }, (_, i) => {
    const el = new Element(`control-${i}`); el.dataset.go = String(i); return el;
  });
  const works = Array.from({ length: 3 }, (_, i) => {
    const el = new Element(`work-${i}`); el.dataset.work = String(i); return el;
  });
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
  };
  globalThis.window = { get scrollY() { return scrollY; }, scrollTo(options) { scrollY = options.top; } };
  globalThis.matchMedia = (query) => ({ matches: query.includes("reduced-motion"), addEventListener() {} });
  globalThis.addEventListener = () => {};
  globalThis.location = { hash: "" };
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
    get, root, chapters, phases, controls, works, height, tick, until,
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

test("with the motion paused, or on the way to a chosen layer, the text is complete at once", async () => {
  const { createReading } = await import("../src/experience/reading.js");
  const still = createReading(WORDS);
  assert.equal(still.update(0.7, { lit: true })[1], 1);
  assert.equal(still.update(0.7)[1], 1, "it stays lit when the motion resumes");
  const jump = createReading(WORDS);
  assert.ok(jump.update(2.6, { jump: 5 }).every((light) => light === 1));
  const after = jump.update(5);
  assert.equal(after[5], 1);
  assert.equal(after[6], 0, "the layers that were not visited still light up later");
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
