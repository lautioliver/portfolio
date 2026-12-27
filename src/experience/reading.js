// How the scroll between two steps is shared out: the scene holds, travels to the next step, and once
// it has settled there the text lights up word by word. Lengths are in hundredths of the screen height.
import { clamp } from "./kite-parts.js";

/** The pace of the texts: the scroll each word takes, and the most words that light up in a second. */
export const WORD_SCROLL = 1.65;
export const WORDS_PER_SECOND = 9;

/** The scene stays still after a text is lit, and then travels to the next step. */
const HOLD = 16;
const TRAVEL = 22;
/** Between the last word and the stop of the step. */
const REST = 2;
/** The last layer holds a little before the page goes on. */
export const END_HOLD = 6;

/** Scroll up to a step whose text has these words. ControlLoop.astro gives it to the page. */
export const scrollFor = (words) => HOLD + TRAVEL + words * WORD_SCROLL + REST;

/**
 * Turns the scroll position, in steps, into the place of the scene and how much of each text is lit.
 * `words` has the length of the text of each step; the first layer has none.
 * What was lit is remembered: going back never dims a text again.
 */
export function createReading(words) {
  const reached = words.map((count) => (count ? 0 : 1));

  /** The place of the scene, in steps. */
  function travel(q) {
    const step = Math.min(Math.floor(q), words.length - 1);
    const scrolled = (q - step) * scrollFor(words[step + 1] ?? 0);
    return step + clamp((scrolled - HOLD) / TRAVEL);
  }

  /** How far the scroll asks the text of a step to be lit. */
  function asked(q, step) {
    const left = (step - q) * scrollFor(words[step]) - REST;
    return q <= step - 1 ? 0 : clamp(1 - left / (words[step] * WORD_SCROLL));
  }

  return {
    travel,
    /**
     * `dt` is the time since the last call, in seconds: without it there is no speed limit.
     * `lit` completes the text on screen at once; `jump` is the step a menu or link is going to.
     */
    update(q, { dt = Infinity, lit = false, jump = -1 } = {}) {
      if (jump >= 0) {
        reached[jump] = 1;
        return reached.map(() => 1);
      }
      const place = travel(q);
      words.forEach((count, step) => {
        if (reached[step] === 1) return;
        const paced = Math.min(asked(q, step), reached[step] + (dt * WORDS_PER_SECOND) / count);
        // Nobody waits: when the reader goes on, the text completes before it starts to fade.
        reached[step] = Math.max(reached[step], paced, clamp((place - step) / 0.2));
      });
      if (lit) reached[Math.round(place)] = 1;
      return [...reached];
    },
  };
}
