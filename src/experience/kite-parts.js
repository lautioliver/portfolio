// Scroll steps of the home: 0 identity, 1 approach, 2 risk, 3 review, 4 decision, 5 Barrilete, 6 about.
// The case is one layer with three steps.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => t * t * (3 - 2 * t);
export const smooth = (a, b, v) => ease(clamp((v - a) / (b - a)));

/** How much of each part of the kite is in place at a scroll position: 0 is absent, 1 is fitted. */
export const kiteParts = (p) => ({
  frame: 1,
  spars: smooth(0.3, 0.95, p),
  upperSail: smooth(3.25, 3.95, p),
  lowerSail: smooth(4.25, 4.95, p),
  tail: smooth(5.2, 5.9, p),
  line: smooth(5.35, 5.95, p),
});
