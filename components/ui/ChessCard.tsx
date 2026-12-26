"use client";

import { useEffect, useState } from "react";
import { PROFILE } from "@/lib/content";

// Umaid's Chess.com card: live ratings from Chess.com's public API, and a button that opens a challenge
// to him on Chess.com (their documented shortcut: chess.com/play/<username>).

const USER = PROFILE.links.chess;
const CHALLENGE = `https://www.chess.com/play/${USER}`;
const PROFILE_URL = `https://www.chess.com/member/${USER}`;

type Stat = { last?: { rating: number }; best?: { rating: number }; record?: { win: number; loss: number; draw: number } };
type Live = {
  avatar?: string;
  name?: string;
  league?: string;
  followers?: number;
  country?: string; // two-letter code
  modes: { key: string; label: string; stat?: Stat }[];
  tactics?: number;
};

const MODES = [
  { key: "chess_rapid", label: "Rapid" },
  { key: "chess_blitz", label: "Blitz" },
  { key: "chess_bullet", label: "Bullet" },
  { key: "chess_daily", label: "Daily" },
];

type Player = { avatar?: string; name?: string; league?: string; followers?: number; country?: string };
type Stats = Record<string, Stat | undefined> & { tactics?: { highest?: { rating: number } } };
const json = <T,>(url: string): Promise<T> => fetch(url).then((r) => (r.ok ? r.json() : ({} as T)));

let cache: Promise<Live> | null = null; // one fetch per visit
function loadLive(): Promise<Live> {
  cache ??= Promise.all([json<Player>(`https://api.chess.com/pub/player/${USER}`), json<Stats>(`https://api.chess.com/pub/player/${USER}/stats`)]).then(([p, s]) => ({
    avatar: p.avatar,
    name: p.name,
    league: p.league,
    followers: p.followers,
    country: typeof p.country === "string" ? p.country.split("/").pop() : undefined,
    modes: MODES.map((m) => ({ ...m, stat: s[m.key] })),
    tactics: s.tactics?.highest?.rating,
  }));
  cache.catch(() => (cache = null)); // try again next time it opens
  return cache;
}

const flag = (code?: string) => (code && /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0))) : "");
const n = (x?: number) => (x === undefined ? "–" : x.toLocaleString("en-US"));

export default function ChessCard({ onClose }: { onClose: () => void }) {
  const [live, setLive] = useState<Live | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    loadLive().then(
      (l) => alive && setLive(l),
      () => alive && setFailed(true),
    );
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => {
      alive = false;
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);

  const rapid = live?.modes[0].stat?.record;
  return (
    <div className="pointer-events-auto fixed inset-0 z-20 flex items-end justify-center p-4 sm:items-center sm:justify-end sm:pr-[6vw]" role="dialog" aria-modal="true" aria-label="Play chess with Umaid">
      <div className="fade-in w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-[#121317]/90 text-white shadow-2xl pointer-fine:backdrop-blur-xl">
        <div className="chess-board-strip h-3" aria-hidden />
        <div className="p-7">
          <p className="text-xs font-semibold tracking-[0.3em] text-amber-300/90 uppercase">Let&apos;s play</p>
          <div className="mt-3 flex items-center gap-4">
            <div
              className="h-14 w-14 shrink-0 rounded-xl border border-white/15 bg-white/10 bg-cover bg-center"
              style={live?.avatar ? { backgroundImage: `url(${live.avatar})` } : undefined}
              aria-hidden
            />
            <div className="min-w-0">
              <h2 className="truncate text-2xl font-semibold">
                {USER} <span className="text-lg">{flag(live?.country)}</span>
              </h2>
              <p className="text-sm text-white/55">
                Chess.com{live?.league ? ` · ${live.league} league` : ""}
                {live?.followers !== undefined ? ` · ${n(live.followers)} followers` : ""}
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4" aria-busy={!live && !failed}>
            {(live?.modes ?? MODES.map((m) => ({ ...m, stat: undefined }))).map((m) => (
              <div key={m.key} className="rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-center">
                <p className="text-[11px] tracking-widest text-white/50 uppercase">{m.label}</p>
                <p className={`mt-1 text-2xl font-semibold tabular-nums ${live ? "" : "animate-pulse text-white/30"}`}>{live ? n(m.stat?.last?.rating) : "····"}</p>
                {m.stat?.best && <p className="text-[11px] text-white/40 tabular-nums">best {n(m.stat.best.rating)}</p>}
              </div>
            ))}
          </div>
          {rapid && (
            <p className="mt-3 text-center text-xs text-white/50 tabular-nums">
              Rapid record: {n(rapid.win)} wins · {n(rapid.loss)} losses · {n(rapid.draw)} draws
              {live?.tactics ? ` · puzzles best ${n(live.tactics)}` : ""}
            </p>
          )}
          {failed && <p className="mt-3 text-center text-xs text-white/50">Live ratings are taking a break, but the board is open.</p>}

          <a
            href={CHALLENGE}
            target="_blank"
            rel="noreferrer"
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-200 to-amber-400 py-3 font-semibold text-black transition hover:brightness-105 focus-visible:outline-2 focus-visible:outline-white"
          >
            <span aria-hidden>♞</span> Challenge me on Chess.com
          </a>
          <div className="mt-2 flex gap-2">
            <a href={PROFILE_URL} target="_blank" rel="noreferrer" className="flex-1 rounded-full border border-white/20 py-2.5 text-center text-sm hover:bg-white/10">
              View my profile ↗
            </a>
            <button onClick={onClose} className="flex-1 rounded-full bg-white py-2.5 text-sm font-medium text-black hover:bg-white/90">
              Back to the conversation
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
