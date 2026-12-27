import assert from "node:assert/strict";
import test from "node:test";

test("software renderer draws every layer and updates the selected Barrilete stage", async () => {
  let drawn = 0, frames = 0, callbacks = [], scrollY = 0;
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
  const stops = Array.from({ length: 8 }, (_, i) => new Element(`stop-${i}`));
  const chapters = Array.from({ length: 8 }, (_, i) => new Element(`chapter-${i}`));
  const controls = Array.from({ length: 8 }, (_, i) => {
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
    querySelectorAll: (q) => q === ".scroll-stop" ? stops : [],
    createElement(tag) {
      const el = new Element(tag);
      if (tag === "canvas") el.getContext = (type) => type === "2d" ? context : null;
      return el;
    },
    hidden: false,
  };
  globalThis.window = { get scrollY() { return scrollY; }, scrollTo(options) { scrollY = options.top; } };
  globalThis.matchMedia = () => ({ matches: true, addEventListener() {} });
  globalThis.devicePixelRatio = 1;
  globalThis.requestAnimationFrame = (fn) => callbacks.push(fn);
  globalThis.ResizeObserver = class { constructor(f) { this.f = f; } observe() { this.f(); } };
  await import("../src/experience/control-loop.js");
  assert.ok(root.classList.contains("control-loop-ready"));
  assert.equal(get("pause").attrs["aria-pressed"], "true");
  const tick = (time) => { const pending = callbacks; callbacks = []; pending.forEach((cb) => cb(time)); };
  for (let i = 0; i < 8; i++) {
    controls[i].events.click();
    tick(100 + i * 50);
    assert.equal(chapters.findIndex((el) => el.classList.contains("active")), i);
    assert.equal(chapters[i].inert, false);
    assert.match(chapters[i].style.transform, /translate3d/);
    assert.equal(controls[i].attrs["aria-current"], "step");
  }
  assert.ok(frames >= 8 && drawn > 0);
  controls[5].events.click();
  for (let i = 0; i < 3; i++) {
    works[i].events.click();
    tick(600 + i * 50);
    assert.equal(works[i].attrs["aria-pressed"], "true");
  }
  get("pause").events.click();
  assert.equal(get("pause").attrs["aria-pressed"], "false");
});
