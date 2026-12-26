"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { ABOUT, PROFILE, PROJECTS } from "@/lib/content";
import { sound } from "@/lib/sound";

// A diary that opens on screen: leather cover, cream pages, and pages that physically turn.

type Kind = "about" | "projects";
const FLIP_MS = 750;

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

export default function Book({ kind, onClose }: { kind: Kind; onClose: () => void }) {
  const [spread, setSpread] = useState(0);
  const [open, setOpen] = useState(false); // cover opened
  const [flip, setFlip] = useState<0 | 1 | -1>(0);
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.innerWidth < 760); // one page at a time on phones
  const raw = kind === "about" ? aboutPages() : projectPages(narrow);
  // like a real book, the first spread is [inside of the cover | first page]; null = endpaper
  const all: (ReactNode | null)[] = narrow ? raw : [null, ...raw];
  const pages = all.length % 2 && !narrow ? [...all, null] : all;
  const spreads = pages.length / 2;
  const title = kind === "about" ? "About me" : "Projects";

  useEffect(() => {
    const id = window.setTimeout(() => setOpen(true), 120);
    const fit = () => setNarrow(window.innerWidth < 760);
    window.addEventListener("resize", fit);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("resize", fit);
    };
  }, []);

  const step = useCallback(
    (dir: 1 | -1) => {
      if (flip || !open) return;
      const last = narrow ? pages.length - 1 : spreads - 1;
      const next = spread + dir;
      if (next < 0 || next > last) return;
      sound.flip();
      setFlip(dir);
      window.setTimeout(() => {
        setSpread(next);
        setFlip(0);
      }, FLIP_MS);
    },
    [flip, open, narrow, pages.length, spreads, spread],
  );

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [step, onClose]);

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

  // the left page index of the visible spread, and what shows under a turning page
  const L = spread * 2;
  const staticLeft = flip === -1 ? L - 2 : L;
  const staticRight = flip === 1 ? L + 3 : L + 1;
  const atEnd = narrow ? spread >= pages.length - 1 : spread >= spreads - 1;

  return (
    <div className="pointer-events-auto fixed inset-0 z-20 grid place-items-center bg-black/40 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-label={`${title} diary`}>
      <div className={`book ${open ? "book-open" : ""} ${narrow ? "book-narrow" : ""}`}>
        {narrow ? (
          <div className="book-spread">
            {page(flip === 1 ? spread + 1 : spread, "single")}
            {flip !== 0 && (
              <div className={`book-leaf ${flip === 1 ? "book-leaf-next" : "book-leaf-prev"}`}>
                <div className="book-leaf-face">{page(flip === 1 ? spread : spread - 1, "single")}</div>
              </div>
            )}
          </div>
        ) : (
          <div className="book-spread">
            {staticLeft >= 0 && page(staticLeft, "left")}
            {staticRight < pages.length && page(staticRight, "right")}
            {flip === 1 && (
              <div className="book-leaf book-leaf-next">
                <div className="book-leaf-face">{page(L + 1, "right")}</div>
                <div className="book-leaf-face book-leaf-back">{page(L + 2, "left")}</div>
              </div>
            )}
            {flip === -1 && (
              <div className="book-leaf book-leaf-prev">
                <div className="book-leaf-face">{page(L - 1, "right")}</div>
                <div className="book-leaf-face book-leaf-back">{page(L, "left")}</div>
              </div>
            )}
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

      <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/15 bg-black/55 p-1.5 text-sm text-white backdrop-blur-md">
        <button onClick={() => step(-1)} disabled={spread === 0} className="book-btn" aria-label="Previous page">
          ← Prev
        </button>
        <span className="px-2 whitespace-nowrap text-white/70 tabular-nums">
          {narrow ? `${spread + 1} / ${pages.length}` : `${spread + 1} / ${spreads}`}
        </span>
        <button onClick={() => step(1)} disabled={atEnd} className="book-btn" aria-label="Next page">
          Next →
        </button>
        <button onClick={onClose} className="book-btn bg-white text-black hover:bg-white/90">
          Close diary
        </button>
      </div>
    </div>
  );
}
