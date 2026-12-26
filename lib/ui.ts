import { useSyncExternalStore } from "react";

// Shared interaction state between the 3D scene and the HTML overlay (a tiny external store,
// so changing it never re-renders the whole scene).

export type Shot = "talk" | "about" | "projects" | "skills" | "contact" | "chess" | "look";
export type Panel = "about" | "projects" | "skills" | "contact" | "chess";
export type Act = "wave" | "point" | "card" | "nod";

export type UIState = {
  sound: boolean; // sound switched on by the visitor
  music: boolean; // the record player is playing
  lights: { ceiling: boolean; lamp: boolean; pendants: boolean }; // the three wall switches
  curtains: boolean; // sheer curtains drawn open
  door: "open" | "shut" | "locked"; // the front door, once the visitor is inside (during the arrival the scroll opens it)
  hover: string | null; // label of the thing under the cursor
  inspect: string | null; // id of the object held up close
  talk: { node: string; at: number } | null; // where the conversation is (null during the arrival)
  heard: { text: string; at: number } | null; // what the visitor just said
  say: { text: string; at: number; who?: string } | null; // an extra line (Umaid when clicked, or a voice from inside)
  shot: Shot; // where the camera is looking during the conversation
  shotAt: number; // when the camera started moving there
  panel: Panel | null; // the diary / screen / card currently open
  act: { name: Act; at: number } | null; // what Umaid is doing with his hands
  watered: number; // when the plant was last watered
  skillTab: number; // the skill group open in the skills panel (the wall screen highlights it)
  fire: boolean; // the fireplace is lit
  loaded: number; // 0..100, assets downloaded
  ready: boolean; // everything downloaded and the GPU warmed up: the loading screen can go
};

type Store = { state: UIState; listeners: Set<() => void> };
const g = globalThis as { __ui?: Store };
const DEFAULTS: UIState = {
    sound: false,
    music: false, // off until the visitor asks for it (the music notification, or the record player)
    lights: { ceiling: true, lamp: true, pendants: true },
    curtains: true,
    door: "open",
    hover: null,
    inspect: null,
    talk: null,
    heard: null,
    say: null,
    shot: "talk",
    shotAt: 0,
    panel: null,
    act: null,
    watered: -1e9,
    skillTab: 0,
    fire: true,
    loaded: 0,
    ready: false,
};
const store = (g.__ui ??= { state: { ...DEFAULTS }, listeners: new Set() });

export const ui = {
  get: () => store.state,
  set(patch: Partial<UIState>) {
    store.state = { ...store.state, ...patch };
    store.listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    store.listeners.add(l);
    return () => void store.listeners.delete(l);
  },
};

/** Read one value from the store in a component; re-renders only when that value changes. */
export function useUI<T>(select: (s: UIState) => T): T {
  return useSyncExternalStore(
    ui.subscribe,
    () => select(store.state),
    () => select(DEFAULTS), // hydration renders what the server rendered, then catches up
  );
}

const LINES = [
  "Make yourself at home!",
  "Try the light switches by the window.",
  "The record player works too, give it a click.",
  "You can pick things up and take a closer look.",
  "Nice view, right? I code best at sunset.",
];

/** Umaid waves and says something friendly (when the visitor clicks him). */
export function greet() {
  const text = LINES[Math.floor(Math.random() * LINES.length)];
  ui.set({ act: { name: "wave", at: performance.now() }, say: { text, at: performance.now() } });
}
