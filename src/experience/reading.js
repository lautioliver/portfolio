// How the scroll between two steps is shared out: the scene holds, travels to the next step, and
// there the text lights up word by word. It is complete before the stop, and the next step holds again,
// so there is room to read it before it leaves.
import { clamp } from "./kite-parts.js";

const HOLD = 0.32;
const ARRIVAL = 0.62;
const LIGHT = 0.56;
const LIT = 0.92;

/** The place of the scene for a scroll position, both in steps. */
export function travel(q) {
  const step = Math.floor(q);
  return step + clamp((q - step - HOLD) / (ARRIVAL - HOLD));
}

/** How much of the text of a step the scroll has lit, from 0 to 1. The first layer needs no scroll. */
const lightAt = (q, step) => (step === 0 ? 1 : clamp((q - (step - 1) - LIGHT) / (LIT - LIGHT)));

/** Remembers what was lit: going back never dims a text again. */
export function createReading(steps) {
  const reached = Array(steps).fill(0);
  return {
    /** `lit` completes the text on screen at once; `jump` is the step a menu or link is going to. */
    update(q, { lit = false, jump = -1 } = {}) {
      if (jump >= 0) {
        reached[jump] = 1;
        return reached.map(() => 1);
      }
      reached.forEach((light, step) => (reached[step] = Math.max(light, lightAt(q, step))));
      if (lit) reached[Math.round(travel(q))] = 1;
      return [...reached];
    },
  };
}
