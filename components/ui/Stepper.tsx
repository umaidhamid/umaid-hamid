"use client";

import { useEffect } from "react";
import { sound } from "@/lib/sound";
import { INTRO_END, live } from "@/lib/story";
import { go } from "@/lib/talk";

// Phones: a small back / forward pair on the left. During the arrival it glides the page to the previous or next
// moment (slowly enough for the knocks and lines to play out); in the conversation it walks the sections in order.

// outside, knocked ("Come in!" fully typed), in the doorway, the room, "That's me!", his one-liner, hello
// (scripted lines type out with progress, see DIALOGUE; the conversation starts at INTRO_END)
const BEATS = [0, 0.15, 0.235, 0.32, 0.45, 0.49, INTRO_END];
const EPS = 0.005;
const LEAVE = BEATS.filter((b) => b < INTRO_END - 0.03).pop()!; // scrolled back this far, the conversation ends

let raf = 0;
let aim: number | null = null; // the moment the page is gliding to

function glide(p: number) {
  cancelAnimationFrame(raf);
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (max <= 0) return;
  const from = window.scrollY;
  const to = (p / INTRO_END) * max;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return window.scrollTo(0, to);
  const ms = Math.min(2200, Math.max(700, (Math.abs(to - from) / max) * INTRO_END * 14000));
  const t0 = performance.now();
  aim = p;
  const frame = (now: number) => {
    const t = Math.min(1, (now - t0) / ms);
    window.scrollTo(0, from + (to - from) * (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2));
    if (t < 1) raf = requestAnimationFrame(frame);
    else aim = null;
  };
  raf = requestAnimationFrame(frame);
}

function step(dir: 1 | -1, node: string | null, stops: string[]) {
  sound.click();
  if (node) {
    const i = stops.indexOf(node.replace(/^after-/, ""));
    if (i < 0) go(dir > 0 ? stops[1] : stops[0]); // a side conversation: back to the start, or on to the first section
    else if (stops[i + dir]) go(stops[i + dir]);
    else if (dir < 0) glide(LEAVE); // back past the start of the conversation: into the arrival again
    return;
  }
  const at = aim ?? live.target;
  const to = dir > 0 ? BEATS.find((b) => b > at + EPS) : BEATS.filter((b) => b < at - EPS).pop();
  if (to !== undefined) glide(to);
}

const btn =
  "grid h-10 w-10 place-items-center rounded-full transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white active:scale-90 disabled:opacity-30 disabled:active:scale-100";

/** `stops`: the conversation's sections in order, starting with its first node. */
export default function Stepper({ p, node, stops }: { p: number; node: string | null; stops: string[] }) {
  // a touch or scroll anywhere else takes over from a glide
  useEffect(() => {
    const stop = (e: Event) => {
      if (e.target instanceof Element && e.target.closest("[data-stepper]")) return;
      cancelAnimationFrame(raf);
      aim = null;
    };
    window.addEventListener("pointerdown", stop);
    window.addEventListener("wheel", stop, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", stop);
      window.removeEventListener("wheel", stop);
    };
  }, []);

  const i = node ? stops.indexOf(node.replace(/^after-/, "")) : -1;
  return (
    <div
      data-stepper
      role="group"
      aria-label="Move through the visit"
      className="pointer-events-auto absolute top-[34%] left-3 flex -translate-y-1/2 flex-col gap-1 rounded-full border border-white/15 bg-black/45 p-1 backdrop-blur-md sm:hidden"
    >
      <button className={btn} onClick={() => step(-1, node, stops)} disabled={!node && p < EPS} aria-label="Back">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m18 15-6-6-6 6" />
        </svg>
      </button>
      <button className={btn} onClick={() => step(1, node, stops)} disabled={!!node && i === stops.length - 1} aria-label="Forward">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
    </div>
  );
}
