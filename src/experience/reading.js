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

/** Further than this from its step, a text is hardly visible. */
const VISIBLE = 0.4;

/**
 * Turns the scroll position, in steps, into the place of the scene and how much of each text is lit.
 * `words` has the length of the text of each step; the first layer has none.
 * What was lit is remembered: going back never dims a text again.
 */
export function createReading(words) {
  const reached = words.map((count) => (count ? 0 : 1));
  /** The texts that play by time alone, with how far from its step each one started. */
  const playing = new Map();
  let before = 0;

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
     * `lit` completes the text on screen at once.
     * With `follow`, for the wheel and touch, the words follow the scroll. Without it the reader jumps
     * from place to place: the texts on the way wait, and the one on screen plays once at `rest`.
     */
    update(q, { dt = Infinity, lit = false, follow = true, rest = false } = {}) {
      const place = travel(q);
      const near = Math.round(place);
      if (lit) reached[near] = 1;
      words.forEach((count, step) => {
        if (reached[step] === 1) return;
        const away = place - step;
        // Coming back to a text that was skipped, there is no scroll left to follow.
        if (away === 0 && (playing.has(step) || (follow && before > step))) playing.set(step, 0);
        else if (!follow && rest && Math.abs(away) < VISIBLE && !playing.has(step)) playing.set(step, Math.abs(away));
        const plays = playing.has(step);
        let light = reached[step];
        if (near === step && (plays || (follow && away === 0))) {
          light = Math.max(light, Math.min(plays ? 1 : asked(q, step), light + (dt * WORDS_PER_SECOND) / count));
        }
        // Nobody waits: when the reader goes on, a text that they saw completes before it fades.
        const start = playing.get(step) ?? 0;
        const left = (plays ? Math.abs(away) : away) - start;
        const seen = plays || light > 0 || (follow && before <= step);
        reached[step] = seen ? Math.max(light, clamp(left / (start ? 0.05 : 0.2))) : light;
      });
      before = place;
      return [...reached];
    },
  };
}
