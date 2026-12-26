import { PROFILE } from "./content";

// The arrival is driven by scroll progress p, from 0 (top of the page) to INTRO_END (bottom):
// walk to the door, knock, the door opens, the room reveals itself, Umaid turns and greets you.
// After that the visit is a conversation (lib/talk.ts), driven by choices instead of scrolling.
export const INTRO_END = 0.5;
export const SCROLL_SCREENS = 9; // page height in screens: bigger = slower arrival

// Shared between the scroll listener, the 3D scene and the overlay (no re-renders).
// Kept on globalThis so a hot reload in dev doesn't give the 3D scene its own stale copy.
type Live = { target: number; current: number; mx: number; my: number; px: number; py: number };
const g = globalThis as { __storyLive?: Live };
export const live = (g.__storyLive ??= { target: 0, current: 0, mx: 0, my: 0, px: 0, py: 0 });

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** 0 before a, 1 after b, linear in between. */
export const range = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);
/** Rises over a..b, holds, falls over c..d. */
export const bump = (p: number, a: number, b: number, c: number, d: number) =>
  smooth(range(p, a, b)) * (1 - smooth(range(p, c, d)));

// Moments of the arrival, as progress values.
export const T = {
  handUp: [0.055, 0.08, 0.135, 0.155],
  knocks: [0.085, 0.13], // three knocks
  doorOpen: [0.15, 0.21],
  walks: [[0, 0.06, 6], [0.2, 0.235, 3]], // [from, to, steps] for head bob
  turn: [0.37, 0.41], // Umaid turns his chair to you
} as const;

// The story's own pace: the most progress it may play per second, from each point on. However fast the page is
// flicked, every moment still happens at a natural speed (the walk, the knocks, the door, the sweep, his words);
// Skip intro is there for skipping it.
const PACE: [number, number][] = [
  [0, 0.05], // walking up to the door
  [0.055, 0.035], // the hand comes up, three knocks, "Come in!"
  [0.15, 0.04], // the door swings open, stepping in
  [0.235, 0.05], // the sweep through the room
  [0.37, 0.03], // he turns his chair to you
  [0.41, 0.02], // hello and who he is: time to read it and hear it
];
export const pace = (p: number) => PACE.reduce((v, [from, speed]) => (p >= from ? speed : v), PACE[0][1]);

export const DIALOGUE = [
  { from: 0.125, to: 0.2, who: "From inside", text: "Come in!" },
  { from: 0.415, to: 0.44, who: "You", text: `Hey! Is this ${PROFILE.firstName}'s room?` },
  { from: 0.44, to: 0.465, who: PROFILE.firstName, text: `That's me! I'm ${PROFILE.name}, a ${PROFILE.role} developer.` },
  { from: 0.465, to: INTRO_END + 0.01, who: PROFILE.firstName, text: PROFILE.oneLiner },
];

// Room layout the camera needs to know about (meters; the door is at z = 0, the room is z < 0).
export const bookZ = (i: number) => -3.2 - i * 0.3; // project diaries along the shelf (fits ~7)
export const ABOUT_Z = -4.6;

export type V3 = [number, number, number];
type Key = { p: number; pos: V3; look: V3 };
export const TALK = { pos: [1.0, 1.55, -3.7] as V3, look: [1.5, 1.2, -5.45] as V3 };

// Camera path of the arrival: position + point it looks at, at each progress value.
export const CAMERA: Key[] = [
  { p: 0, pos: [0, 1.6, 3.4], look: [0, 1.45, 0] },
  { p: 0.06, pos: [0, 1.6, 0.8], look: [0, 1.4, 0] }, // walk up to the door
  { p: 0.2, pos: [0, 1.6, 0.8], look: [0, 1.4, 0] }, // knock, door opens
  { p: 0.235, pos: [0.05, 1.6, -0.35], look: [0.3, 1.3, -3.5] }, // step into the doorway
  // room reveal: rise into the corner, sweep across the room, come back down
  { p: 0.275, pos: [-1.6, 2.5, -1.0], look: [0.6, 0.9, -4.6] },
  { p: 0.32, pos: [0.4, 2.6, -0.9], look: [0.2, 0.8, -4.6] },
  { p: 0.36, pos: [2.2, 2.5, -1.4], look: [-0.6, 0.9, -4.6] },
  { p: 0.41, ...TALK }, // down to Umaid
  { p: INTRO_END, ...TALK },
];

if (process.env.NODE_ENV !== "production" && CAMERA.some((k, i) => i > 0 && k.p < CAMERA[i - 1].p))
  throw new Error("CAMERA keys must be in progress order");
