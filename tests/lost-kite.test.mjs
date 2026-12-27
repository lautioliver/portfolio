// The string of the 404 page, with a minimal page: a real link that the script only delays.
import assert from "node:assert/strict";
import { test } from "node:test";

let copy = 0;

/** Loads the script on a fake page and returns what a visitor can do. */
async function open({ reduced = false } = {}) {
  const page = { listeners: {}, frames: [], went: [], now: 0, pulling: false };
  const box = { left: 0, top: 0, right: 100, height: 40 };
  const element = () => ({
    style: {}, href: "https://lautioliver.com/es/", getBoundingClientRect: () => box, setAttribute() {}, removeAttribute() {},
    classList: { add: () => (page.pulling = true), remove: () => (page.pulling = false) },
    addEventListener: (type, listener) => (page.listeners[type] = listener),
  });
  Object.assign(globalThis, {
    document: { querySelector: element },
    location: { assign: (href) => page.went.push(href) },
    matchMedia: (query) => ({ matches: reduced && query.includes("reduce") }),
    requestAnimationFrame: (step) => page.frames.push(step),
    cancelAnimationFrame: () => (page.frames.length = 0),
    addEventListener: (type, listener) => (page.listeners[type] = listener),
  });
  await import(`../src/experience/lost-kite.js?${copy++}`);
  return {
    page,
    /** True when the script takes the click; false when the browser follows the link. */
    click(event = {}) {
      let taken = false;
      page.listeners.click({ button: 0, preventDefault: () => (taken = true), ...event });
      return taken;
    },
    wait(ms) {
      for (const end = performance.now() + ms; page.frames.length; ) page.frames.shift()(end);
    },
  };
}

test("pulling the string brings the kite back and then goes to the link's own address", async () => {
  const { page, click, wait } = await open();
  assert.equal(click(), true);
  assert.deepEqual([page.pulling, page.went], [true, []]);
  wait(5000);
  assert.deepEqual(page.went, ["https://lautioliver.com/es/"]);
});

test("the link is followed at once with reduced motion, with a second click or in a new tab", async () => {
  assert.equal((await open({ reduced: true })).click(), false);
  for (const event of [{ metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
    assert.equal((await open()).click(event), false, JSON.stringify(event));
  }
  const visit = await open();
  visit.click();
  assert.equal(visit.click(), false);
});

test("coming back with the Back button finds the string ready to be pulled again", async () => {
  const { page, click, wait } = await open();
  click();
  wait(5000);
  page.listeners.pageshow({ persisted: true });
  assert.equal(page.pulling, false);
  assert.equal(click(), true);
});
