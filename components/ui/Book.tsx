"use client";

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { ABOUT, PROFILE, PROJECTS } from "@/lib/content";
import { sound } from "@/lib/sound";

// A diary that opens on screen: leather cover, cream pages, and pages that physically turn.

type Kind = "about" | "projects";

function aboutPages(): ReactNode[] {
  return [
    <div key="owner" className="flex h-full flex-col items-center justify-center text-center">
      <p className="font-serif text-sm tracking-[0.3em] text-stone-500 uppercase">This diary belongs to</p>
      <p className="font-hand mt-4 text-6xl text-stone-800">{PROFILE.name}</p>
      <div className="mx-auto mt-5 h-px w-40 bg-stone-400/60" />
      <p className="mt-5 font-serif text-stone-600 italic">{PROFILE.role} developer</p>
      <p className="mt-1 font-serif text-sm text-stone-500">{PROFILE.location}</p>
    </div>,
    // his photo, taped in on a page of its own; on a laptop it faces "Hello, stranger."
    <div key="photo" className="flex h-full items-center justify-center">
      <figure className="relative w-4/5 -rotate-2 bg-white p-2.5 pb-11 shadow-lg">
        <div className="aspect-4/5 w-full bg-stone-200 bg-cover bg-center" style={{ backgroundImage: "url(/about/umaid.webp)" }} role="img" aria-label={`Photo of ${PROFILE.name}`} />
        <figcaption className="font-hand absolute inset-x-0 bottom-1.5 text-center text-2xl text-stone-600">That&apos;s me</figcaption>
        <span className="diary-tape -top-3 left-1/2 -translate-x-1/2 rotate-3" aria-hidden />
      </figure>
    </div>,
    <div key="intro" className="flex h-full flex-col justify-center">
      <p className="font-hand text-5xl text-stone-800">Hello, stranger.</p>
      <p className="mt-5 font-serif text-lg leading-8 text-stone-700">{PROFILE.oneLiner}</p>
      <p className="mt-5 font-serif text-lg leading-8 text-stone-700">These pages hold the moments that made me who I am. Turn the page whenever you&apos;re ready.</p>
      <p className="font-hand mt-8 self-end text-3xl text-stone-700">– {PROFILE.firstName}</p>
    </div>,
    ...ABOUT.map((m, i) => (
      <div key={i} className="flex h-full flex-col">
        <p className="font-hand text-6xl text-[#9a4a2f]">{m.year}</p>
        <h3 className="font-hand mt-1 text-4xl text-stone-800">{m.title}</h3>
        <div className="my-4 h-px w-24 bg-stone-400/60" />
        <p className="font-serif text-lg leading-8 text-stone-700">{m.text}</p>
      </div>
    )),
    <div key="end" className="flex h-full items-center justify-center">
      <p className="font-hand text-5xl text-stone-500">To be continued…</p>
    </div>,
  ];
}

type Project = (typeof PROJECTS)[number];
const num = (i: number) => String(i + 1).padStart(2, "0");
const PAGE = "flex h-full flex-col";

/** A printed screenshot taped into the diary, at the site's own shape (or a tinted plate if there's none). */
function Shot({ p, i }: { p: Project; i: number }) {
  return p.image ? (
    <div className="relative mx-1 mt-4">
      <div className="relative -rotate-1 bg-white p-2 pb-8 shadow-lg">
        <div className="aspect-16/10 w-full bg-stone-200 bg-cover bg-top" style={{ backgroundImage: `url(${p.image})` }} role="img" aria-label={`Screenshot of ${p.name}`} />
        <span className="font-hand absolute bottom-1 left-3 text-xl text-stone-600">{p.name}</span>
      </div>
      <span className="diary-tape -top-3 left-8 -rotate-6" aria-hidden />
      <span className="diary-tape -top-3 right-8 rotate-6" aria-hidden />
    </div>
  ) : (
    <div className="relative grid aspect-16/10 place-items-center overflow-hidden rounded-md shadow-inner" style={{ background: `linear-gradient(135deg, ${p.color}, #1f1f22)` }}>
      <span className="font-hand text-[7rem] leading-none text-white/90">{num(i)}</span>
      <span className="absolute bottom-3 left-4 font-serif text-xs tracking-widest text-white/70 uppercase">{p.name}</span>
    </div>
  );
}

function projectPages(narrow: boolean): ReactNode[] {
  const per = narrow ? 3 : 2; // pages per project: a spread on a laptop, three smaller pages on a phone
  return [
    <div key="index" className={PAGE}>
      <p className="font-hand text-6xl text-stone-800">Projects</p>
      <p className="mt-2 font-serif text-stone-500 italic">Things I&apos;ve built for clients, for work and for fun.</p>
      <ol className="mt-5 space-y-2 font-serif text-base text-stone-700">
        {PROJECTS.map((p, i) => (
          <li key={i} className="flex items-baseline gap-3 border-b border-dotted border-stone-400/60 pb-1.5">
            <span className="font-hand text-2xl text-[#9a4a2f]">{num(i)}</span>
            <span className="flex-1">{p.name}</span>
            <span className="text-sm text-stone-500">p. {2 + i * per}</span>
          </li>
        ))}
      </ol>
    </div>,
    ...PROJECTS.flatMap((p, i) => {
      const shot = <Shot p={p} i={i} />;
      const head = (
        <>
          <p className="font-serif text-xs tracking-[0.25em] text-stone-500 uppercase">
            Project {num(i)} · {p.year} · {p.role}
          </p>
          <h3 className="font-hand mt-1 text-5xl text-stone-800">{p.name}</h3>
          <p className="mt-3 font-serif text-base leading-7 text-stone-700">{p.text}</p>
        </>
      );
      const facts = (
        <dl className="mt-4 grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-1 font-serif text-sm text-stone-700">
          <dt className="text-[11px] tracking-[0.2em] text-stone-500 uppercase">Built for</dt>
          <dd>{p.client}</dd>
          {p.team && (
            <>
              <dt className="text-[11px] tracking-[0.2em] text-stone-500 uppercase">Team</dt>
              <dd>{p.team}</dd>
            </>
          )}
        </dl>
      );
      const features = (
        <>
          <p className="font-hand mt-4 text-3xl text-stone-800">What it does</p>
          <ul className="mt-1 space-y-1 font-serif text-[15px] leading-6 text-stone-700">
            {p.features.map((f) => (
              <li key={f} className="flex gap-2">
                <span className="text-[#9a4a2f]" aria-hidden>
                  ✓
                </span>
                {f}
              </li>
            ))}
          </ul>
        </>
      );
      const tags = (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Built with">
          {p.tags.map((t) => (
            <li key={t} className="rounded-full border border-stone-400 px-3 py-0.5 font-serif text-xs text-stone-600">
              {t}
            </li>
          ))}
        </ul>
      );
      const star = <p className="font-hand mt-4 -rotate-1 text-2xl leading-7 text-[#9a4a2f]">★ {p.highlight}</p>;
      const links = (
        <div className="mt-auto flex gap-3 pt-4 font-serif text-sm">
          {p.live === "/" ? (
            <span className="rounded-full border border-stone-400 px-4 py-2 text-stone-600">You&apos;re standing in it ✓</span>
          ) : p.live ? (
            <a href={p.live} target="_blank" rel="noreferrer" className="rounded-full bg-stone-800 px-4 py-2 text-stone-50 hover:bg-stone-700">
              Visit site ↗
            </a>
          ) : (
            !p.code && <span className="rounded-full border border-dashed border-stone-400 px-4 py-2 text-stone-400">Live link soon</span>
          )}
          {p.code && (
            <a href={p.code} target="_blank" rel="noreferrer" className="rounded-full border border-stone-800 px-4 py-2 text-stone-800 hover:bg-stone-800 hover:text-stone-50">
              View code ↗
            </a>
          )}
        </div>
      );
      return narrow
        ? [
            <div key={`v${i}`} className={PAGE}>
              {shot}
              {facts}
              {star}
            </div>,
            <div key={`t${i}`} className={PAGE}>
              {head}
              {links}
            </div>,
            <div key={`f${i}`} className={PAGE}>
              <p className="font-serif text-xs tracking-[0.25em] text-stone-500 uppercase">
                Project {num(i)} · {p.name}
              </p>
              {features}
              <p className="font-hand mt-5 text-3xl text-stone-800">Built with</p>
              {tags}
            </div>,
          ]
        : [
            <div key={`v${i}`} className={PAGE}>
              {shot}
              {features}
            </div>,
            <div key={`t${i}`} className={PAGE}>
              {head}
              {facts}
              {star}
              {tags}
              {links}
            </div>,
          ];
    }),
    <div key="end" className="flex h-full flex-col items-center justify-center text-center">
      <p className="font-hand text-5xl text-stone-800">Your project could be next.</p>
      <p className="mt-4 max-w-xs font-serif text-lg leading-8 text-stone-600">Close the diary and ask me how to reach you. I&apos;d love to hear what you&apos;re building.</p>
    </div>,
  ];
}

/** The decorated paper inside the cover, with a bookplate. */
function Endpaper() {
  return (
    <div className="book-endpaper-plate">
      <span className="font-serif text-[10px] tracking-[0.35em] text-stone-500 uppercase">Ex libris</span>
      <span className="font-hand mt-1 text-3xl text-stone-800">{PROFILE.name}</span>
    </div>
  );
}

// ---------- turning pages ----------
// A page turns the way paper does: it folds over from the corner being pulled. The fold is the line halfway
// between where that corner started (A) and where it is now (C); the part past the fold is drawn mirrored over
// it, showing the back of the page, and the page underneath shows where the turning page has lifted away.
// Pulling a corner (mouse or finger), a swipe, a tap near the edge, the arrow keys and the buttons all move C.
// Frame to frame only transforms change (nothing re-renders or repaints), so it stays smooth on phones.

/**
 * s: the page that turns, 1 = right-hand (folds over to the left), -1 = left-hand (folds over to the right).
 * A phone shows one page: going back there, the previous page comes back over from the left (s = 1 in reverse).
 * page/back/under: the turning page, its back (null = blank paper) and the page it uncovers; other: the page
 * across the spine. from/commit: how far over the page is at the start and when the turn completes (0 = flat).
 */
type Turn = { s: 1 | -1; page: number; back: number | null; under: number; other: number | null; from: 0 | 1; commit: 0 | 1; dir: 1 | -1; W: number; H: number; ay: number };
type Mat = [number, number, number, number, number, number];
type FoldEls = { clip: HTMLDivElement; page: HTMLDivElement; flap: HTMLDivElement; under: HTMLDivElement; shade: HTMLDivElement };
type Drag = { id: number; x0: number; y0: number; cx0: number; cy0: number; lastX: number; lastT: number; vx: number; turning: boolean; fromPeek: boolean };

const css = (m: Mat) => `matrix(${m.map((v) => +v.toFixed(4)).join(",")})`;
/** p after q, for 2D CSS matrices [a, b, c, d, e, f]. */
const mul = (p: Mat, q: Mat): Mat => [
  p[0] * q[0] + p[2] * q[1],
  p[1] * q[0] + p[3] * q[1],
  p[0] * q[2] + p[2] * q[3],
  p[1] * q[2] + p[3] * q[3],
  p[0] * q[4] + p[2] * q[5] + p[4],
  p[1] * q[4] + p[3] * q[5] + p[5],
];
const BAND = 100; // the shading strips' height in CSS (.book-turn-shade), stretched to fit each frame
const span = (t: Turn) => 2 * (2 * t.W + t.H); // side of the clip square: from the fold it reaches past the whole open book
const cornerAt = (t: Turn, q: number) => t.s * t.W * (1 - 2 * q); // C's x when the page is q of the way over

/** Lays the turning page out folded, its corner at (cx, cy): page coordinates, origin at the top of the spine. */
function placeFold(el: FoldEls, t: Turn, cx: number, cy: number) {
  const { s, W, ay } = t;
  const S = span(t);
  const ax = s * W;
  let [nx, ny] = [ax - cx, ay - cy];
  const len = Math.hypot(nx, ny);
  let [mx, my] = [(ax + cx) / 2, (ay + cy) / 2];
  if (len < 1) [nx, ny, mx, my] = [s, 0, s * (W + 1), ay]; // lying flat: the fold sits just off the page
  else [nx, ny] = [nx / len, ny / len];
  const [dx, dy] = [-ny, nx]; // along the fold
  const mn = mx * nx + my * ny;
  // the clip: a big square standing on the fold, over the spine's side of it; inside, the page is held in place
  const inv: Mat = [dx, -nx, dy, -ny, S / 2 - (mx * dx + my * dy), mn];
  el.clip.style.transform = css([dx, dy, -nx, -ny, mx - (S / 2) * dx, my - (S / 2) * dy]);
  const ox = s === 1 ? 0 : -W; // the turning page's left edge, from the spine
  el.page.style.transform = css(mul(inv, [1, 0, 0, 1, ox, 0]));
  // its back: mirrored over the fold, and face up so it reads the right way round
  const bx = s === 1 ? W : 0;
  const [r11, r12, r22] = [1 - 2 * nx * nx, -2 * nx * ny, 1 - 2 * ny * ny];
  el.flap.style.transform = css(mul(inv, [-r11, -r12, r12, r22, r11 * bx + 2 * mn * nx, r12 * bx + 2 * mn * ny]));
  // shading: the uncovered page darkens along the fold (most while the page stands up); the folded part curves
  const q = Math.min(1, Math.max(0, (W - s * cx) / (2 * W)));
  const depth = Math.max(1, len / 2);
  const k = Math.min(depth, W * 0.4) / BAND;
  el.under.style.transform = css([-dx, -dy, nx * k, ny * k, mx - ox + (S / 2) * dx, my + (S / 2) * dy]);
  el.under.style.opacity = len < 1 ? "0" : (0.3 + 0.7 * Math.sin(Math.PI * q)).toFixed(3);
  el.shade.style.transform = css([ny, nx, (-nx * depth) / BAND, (ny * depth) / BAND, bx - mx - (S / 2) * ny, my - (S / 2) * nx]);
}

export default function Book({ kind, onClose }: { kind: Kind; onClose: () => void }) {
  const [spread, setSpread] = useState(0); // the open spread (on a phone: the page)
  const [open, setOpen] = useState(false); // the cover is opening
  const [settled, setSettled] = useState(false); // ...and has opened: pages can turn
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.innerWidth < 760); // one page at a time on phones
  const [turn, setTurn] = useState<Turn | null>(null);
  const raw = kind === "about" ? aboutPages() : projectPages(narrow);
  // like a real book, the first spread is [inside of the cover | first page]; null = endpaper
  const all: (ReactNode | null)[] = narrow ? raw : [null, ...raw];
  const pages = all.length % 2 && !narrow ? [...all, null] : all;
  const spreads = pages.length / 2;
  const last = narrow ? pages.length - 1 : spreads - 1;
  const title = kind === "about" ? "About me" : "Projects";

  const bookEl = useRef<HTMLDivElement>(null);
  const clipEl = useRef<HTMLDivElement>(null);
  const pageEl = useRef<HTMLDivElement>(null);
  const flapEl = useRef<HTMLDivElement>(null);
  const underEl = useRef<HTMLDivElement>(null);
  const shadeEl = useRef<HTMLDivElement>(null);
  // the turn in motion, outside React: where the corner is, the animation, a drag or a hover peek
  const m = useRef({ turn: null as Turn | null, x: 0, y: 0, raf: 0, narrow: false, reduced: false, peek: false, dragged: false, drag: null as Drag | null, start: null as null | (() => void) });

  useEffect(() => {
    const s = m.current;
    s.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const opening = window.setTimeout(() => setOpen(true), 120);
    const opened = window.setTimeout(() => setSettled(true), window.innerWidth < 760 ? 150 : 1250);
    const fit = () => {
      const n = window.innerWidth < 760;
      setNarrow(n);
      if (s.turn && n !== s.narrow) {
        // switched between one page and two mid-turn: drop the turn
        cancelAnimationFrame(s.raf);
        s.turn = s.drag = null;
        s.peek = false;
        setTurn(null);
      }
    };
    window.addEventListener("resize", fit);
    return () => {
      window.clearTimeout(opening);
      window.clearTimeout(opened);
      window.removeEventListener("resize", fit);
      cancelAnimationFrame(s.raf);
    };
  }, []);

  /** Starts a page turning (dir 1 = forward) with its corner still in place; false if there's nothing to turn to. */
  const begin = (dir: 1 | -1, top = false) => {
    const s = m.current;
    const el = bookEl.current;
    if (!el || s.turn || !settled || (dir === 1 ? spread >= last : spread <= 0)) return false;
    const W = narrow ? el.clientWidth : el.clientWidth / 2;
    const H = el.clientHeight;
    const ay = top ? 0 : H;
    const L = spread * 2;
    const t: Turn = narrow
      ? dir === 1
        ? { s: 1, page: spread, back: null, under: spread + 1, other: null, from: 0, commit: 1, dir, W, H, ay }
        : { s: 1, page: spread - 1, back: null, under: spread, other: null, from: 1, commit: 0, dir, W, H, ay }
      : dir === 1
        ? { s: 1, page: L + 1, back: L + 2, under: L + 3, other: L, from: 0, commit: 1, dir, W, H, ay }
        : { s: -1, page: L, back: L - 1, under: L - 2, other: L + 1, from: 0, commit: 1, dir, W, H, ay };
    s.turn = t;
    s.narrow = narrow;
    [s.x, s.y] = [cornerAt(t, t.from), ay];
    setTurn(t);
    return true;
  };

  /** Draws the turn with the corner at (m.x, m.y), kept attached at the spine: the corner can't get further from it
   * than the page is wide (along its edge) or long (diagonally). */
  const draw = () => {
    const s = m.current;
    const t = s.turn;
    const [clip, page, flap, under, shade] = [clipEl.current, pageEl.current, flapEl.current, underEl.current, shadeEl.current];
    if (!t || !clip || !page || !flap || !under || !shade) return;
    for (const [oy, r] of [
      [t.ay, t.W],
      [t.H - t.ay, Math.hypot(t.W, t.H)],
    ]) {
      const d = Math.hypot(s.x, s.y - oy);
      if (d > r) [s.x, s.y] = [(s.x * r) / d, oy + ((s.y - oy) * r) / d];
    }
    placeFold({ clip, page, flap, under, shade }, t, s.x, s.y);
  };

  /** Moves the corner to (x1, y1) over `ms`, lifting off the page by `arc` (of its height) on the way. */
  const glide = (x1: number, y1: number, ms: number, arc: number, done?: () => void) => {
    const s = m.current;
    const t = s.turn;
    if (!t) return;
    const [x0, y0] = [s.x, s.y];
    const rise = (t.ay ? -1 : 1) * arc * t.H;
    const t0 = performance.now();
    cancelAnimationFrame(s.raf);
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      // a whole turn eases in and out like a hand turning it; letting go only eases out
      const e = arc > 0.05 ? (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2) : 1 - (1 - k) ** 3;
      s.x = x0 + (x1 - x0) * e;
      s.y = y0 + (y1 - y0) * e + rise * Math.sin(Math.PI * e);
      draw();
      if (k < 1) s.raf = requestAnimationFrame(tick);
      else done?.();
    };
    s.raf = requestAnimationFrame(tick);
  };

  /** Ends the turn: committed, the book is now open at the next (or previous) page; otherwise it's as it was. */
  const finish = (commit: boolean) => {
    const s = m.current;
    const t = s.turn;
    s.turn = null;
    s.peek = false;
    if (t && commit) setSpread((v) => v + t.dir);
    setTurn(null);
  };

  /** Carries the page the rest of the way over (commit) or lets it fall back. */
  const settle = (commit: boolean, ms: number, arc: number) => {
    const t = m.current.turn;
    if (t) glide(cornerAt(t, commit ? t.commit : t.from), t.ay, ms, arc, () => finish(commit));
  };

  /** Turns a whole page: the buttons, arrow keys and taps near the edge. */
  const step = (dir: 1 | -1) => {
    const s = m.current;
    if (s.reduced) {
      if (!s.turn && settled && (dir === 1 ? spread < last : spread > 0)) {
        sound.flip();
        setSpread((v) => v + dir);
      }
      return;
    }
    if (s.peek && s.turn?.dir === dir) {
      s.peek = false;
      sound.flip();
      return settle(true, 700, 0.1);
    }
    if (!begin(dir)) return;
    sound.flip();
    s.start = () => settle(true, narrow ? 650 : 800, 0.12);
  };

  // once a turn's layers exist: draw it in place before it's seen, then start its animation if it has one
  const mounted = useEffectEvent(() => {
    draw();
    const start = m.current.start;
    m.current.start = null;
    start?.();
  });
  useLayoutEffect(() => {
    if (turn) mounted();
  }, [turn]);

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "ArrowRight") step(1);
    else if (e.key === "ArrowLeft") step(-1);
    else if (e.key === "Escape") onClose();
  });
  useEffect(() => {
    const key = (e: KeyboardEvent) => onKey(e);
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const where = (e: ReactPointerEvent) => {
    const r = bookEl.current!.getBoundingClientRect();
    return { r, x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = m.current;
    if (e.button !== 0 || (s.turn && !s.peek)) return; // a page is already on its way over
    s.dragged = false;
    s.drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, cx0: s.x, cy0: s.y, lastX: e.clientX, lastT: e.timeStamp, vx: 0, turning: s.peek, fromPeek: s.peek };
    if (s.peek) {
      // a lifted corner: it's in hand straight away
      cancelAnimationFrame(s.raf);
      s.peek = false;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = m.current;
    const g = s.drag;
    if (!g) return peek(e);
    if (e.pointerId !== g.id) return;
    const [dx, dy] = [e.clientX - g.x0, e.clientY - g.y0];
    if (!g.turning) {
      if (Math.hypot(dx, dy) < 8) return;
      // a sideways swipe picks the page up (to the left = forward); up or down scrolls a long page instead
      const { r, y } = where(e);
      if (Math.abs(dx) < Math.abs(dy) * 1.2 || !begin(dx < 0 ? 1 : -1, y < r.height * 0.35)) return void (s.drag = null);
      sound.flip();
      g.turning = true;
      [g.cx0, g.cy0] = [s.x, s.y];
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const v = (e.clientX - g.lastX) / Math.max(1, e.timeStamp - g.lastT);
    g.vx = g.vx * 0.5 + v * 0.5;
    [g.lastX, g.lastT] = [e.clientX, e.timeStamp];
    s.x = g.cx0 + dx * (narrow ? 2 : 1); // on a phone, a swipe across the screen carries the page all the way over
    s.y = g.cy0 + dy * 0.6;
    draw();
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = m.current;
    const g = s.drag;
    if (!g || e.pointerId !== g.id) return;
    s.drag = null;
    const t = s.turn;
    const moved = Math.hypot(e.clientX - g.x0, e.clientY - g.y0) > 8;
    if (g.turning && t) {
      s.dragged = moved;
      const q = (t.W - t.s * s.x) / (2 * t.W); // how far over the page is
      const vx = e.timeStamp - g.lastT > 90 ? 0 : g.vx; // held still before letting go: no throw
      const flicked = (cornerAt(t, t.commit) - cornerAt(t, t.from)) * vx > 0; // ...and whether it was thrown that way
      // let go: a flick carries it over (or back), otherwise it goes whichever way it's nearer; a click on a lifted corner turns it
      const commit = e.type === "pointerup" && (!moved ? g.fromPeek : Math.abs(vx) > 0.5 ? flicked : Math.abs(q - t.from) > 0.42);
      if (commit && !moved) sound.flip();
      return settle(commit, 160 + 520 * Math.abs((commit ? t.commit : t.from) - q), commit && !moved ? 0.1 : 0.03);
    }
    // a tap near the outer edge turns the page (not a tap on a link or a button)
    if (e.type !== "pointerup" || moved || (e.target as Element).closest("a, button")) return;
    const { r, x } = where(e);
    const edge = narrow ? 0.3 : 0.16;
    if (x > r.width * (1 - edge)) step(1);
    else if (x < r.width * edge) step(-1);
  };

  /** With a mouse, a corner of the open book lifts a little as the pointer nears it, inviting a pull. */
  const peek = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = m.current;
    if (e.pointerType !== "mouse" || narrow || (s.turn && !s.peek)) return;
    const { r, x, y } = where(e);
    const W = r.width / 2;
    const near = Math.abs(x - W) > W - 70 && (y > r.height - 90 || y < 90);
    if (near && !s.turn) {
      if (!begin(x > W ? 1 : -1, y < r.height / 2)) return;
      s.peek = true;
      const t = s.turn!;
      s.start = () => glide(t.s * (t.W - 60), t.ay + (t.ay ? -50 : 50), 240, 0);
    } else if (!near && s.peek) {
      s.peek = false;
      settle(false, 240, 0);
    }
  };
  const onPointerLeave = () => {
    const s = m.current;
    if (!s.peek || s.drag) return;
    s.peek = false;
    settle(false, 240, 0);
  };
  // a drag that turned a page isn't also a click on whatever it started on
  const onClickCapture = (e: ReactMouseEvent) => {
    if (!m.current.dragged) return;
    m.current.dragged = false;
    e.preventDefault();
    e.stopPropagation();
  };

  const page = (i: number, side: "left" | "right" | "single") =>
    pages[i] === null ? (
      <div className={`book-paper book-endpaper book-page-${side}`}>
        <Endpaper />
      </div>
    ) : (
      <div className={`book-paper book-page-${side}`}>
        <div className="book-page-inner">{pages[i]}</div>
        <span className="book-folio">{narrow ? i + 1 : i}</span>
      </div>
    );

  const S = turn ? span(turn) : 0;
  const turning = turn && (
    <div className="book-turn" aria-hidden>
      <div className="book-turn-under" style={{ left: turn.s === 1 ? 0 : -turn.W, width: turn.W }}>
        <div ref={underEl} className="book-turn-shade book-turn-shade-under" style={{ width: S }} />
      </div>
      <div ref={clipEl} className="book-turn-clip" style={{ width: S, height: S }}>
        <div ref={pageEl} className="book-turn-page" style={{ width: turn.W, height: turn.H }}>
          {page(turn.page, narrow ? "single" : turn.s === 1 ? "right" : "left")}
        </div>
        <div ref={flapEl} className="book-turn-page book-turn-flap" style={{ width: turn.W, height: turn.H }}>
          {turn.back === null ? <div className="book-paper book-turn-back" /> : page(turn.back, turn.s === 1 ? "left" : "right")}
          <div ref={shadeEl} className="book-turn-shade book-turn-shade-flap" style={{ width: S }} />
        </div>
      </div>
    </div>
  );
  // the pages lying open; while one turns: the page it uncovers and the one across the spine
  const L = spread * 2;
  const left = turn ? (turn.s === 1 ? turn.other : turn.under) : L;
  const right = turn ? (turn.s === 1 ? turn.under : turn.other) : L + 1;

  return (
    <div className="pointer-events-auto fixed inset-0 z-20 grid place-items-center bg-black/45 pointer-fine:backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label={`${title} diary`}>
      <div
        ref={bookEl}
        className={`book ${open ? "book-open" : ""} ${settled ? "book-settled" : ""} ${narrow ? "book-narrow" : ""}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerLeave}
        onClickCapture={onClickCapture}
      >
        {narrow ? (
          <div className="book-spread">
            {page(turn ? turn.under : spread, "single")}
            {turning}
          </div>
        ) : (
          <div className="book-spread">
            {left !== null && left >= 0 && page(left, "left")}
            {right !== null && right < pages.length && page(right, "right")}
            {turning}
            {/* the front cover swings open on arrival */}
            <div className="book-cover">
              <div className="book-cover-front">
                <span className="book-cover-title">{title}</span>
                <span className="book-cover-name">{PROFILE.name}</span>
              </div>
              <div className="book-cover-inside book-endpaper">
                <Endpaper />
              </div>
            </div>
          </div>
        )}
        <div className="book-ribbon" />
      </div>

      <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/15 bg-black/60 p-1.5 text-sm text-white pointer-fine:backdrop-blur-md">
        <button onClick={() => step(-1)} disabled={spread === 0} className="book-btn" aria-label="Previous page">
          ← Prev
        </button>
        <span className="px-2 whitespace-nowrap text-white/70 tabular-nums">
          {narrow ? `${spread + 1} / ${pages.length}` : `${spread + 1} / ${spreads}`}
        </span>
        <button onClick={() => step(1)} disabled={spread >= last} className="book-btn" aria-label="Next page">
          Next →
        </button>
        <button onClick={onClose} className="book-btn bg-white text-black hover:bg-white/90">
          Close diary
        </button>
      </div>
    </div>
  );
}
