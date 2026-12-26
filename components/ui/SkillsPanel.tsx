"use client";

import { useEffect, useState } from "react";
import { SKILL_GROUPS } from "@/lib/content";
import { ui } from "@/lib/ui";

const levelName = (l: number) => (l >= 0.85 ? "Expert" : l >= 0.7 ? "Advanced" : l >= 0.5 ? "Comfortable" : "Learning");

/** Skills, matching the screen on the wall (which highlights the open tab): tabs per group, bars that fill up. */
export default function SkillsPanel({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState(0);
  const [shown, setShown] = useState(false); // bars grow in after opening

  useEffect(() => {
    ui.set({ skillTab: 0 });
    const id = window.setTimeout(() => setShown(true), 60);
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => {
      window.clearTimeout(id);
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);

  const group = SKILL_GROUPS[tab];
  return (
    <div className="pointer-events-auto fixed inset-0 z-20 flex items-end justify-center p-4 sm:items-center sm:justify-end sm:pr-[6vw]" role="dialog" aria-modal="true" aria-label="Skills">
      <div className="fade-in w-full max-w-md rounded-3xl border border-white/15 bg-[#121317]/90 p-7 text-white shadow-2xl pointer-fine:backdrop-blur-xl">
        <p className="text-xs font-semibold tracking-[0.3em] text-amber-300/90 uppercase">What I work with</p>
        <h2 className="mt-1 text-3xl font-semibold">Skills</h2>
        <p className="mt-1 text-sm text-white/55">
          {SKILL_GROUPS.reduce((n, g) => n + g.items.length, 0)} skills across {SKILL_GROUPS.length} areas · the screen follows your pick
        </p>
        <div className="mt-5 flex gap-1 rounded-full bg-white/5 p-1 text-sm" role="tablist">
          {SKILL_GROUPS.map((g, i) => (
            <button
              key={g.name}
              role="tab"
              aria-selected={i === tab}
              onClick={() => {
                setTab(i);
                ui.set({ skillTab: i });
                setShown(false);
                window.setTimeout(() => setShown(true), 30);
              }}
              className={`flex-1 rounded-full px-3 py-1.5 transition ${i === tab ? "bg-white text-black" : "text-white/70 hover:bg-white/10"}`}
            >
              {g.name}
            </button>
          ))}
        </div>
        <ul className="mt-6 space-y-4">
          {group.items.map((s) => (
            <li key={s.name}>
              <div className="flex items-baseline justify-between text-sm">
                <span>{s.name}</span>
                <span className="text-xs text-white/50">
                  <span className="mr-2 rounded-full border border-amber-300/30 px-2 py-0.5 text-amber-200/90">{levelName(s.level)}</span>
                  <span className="tabular-nums">{Math.round(s.level * 100)}%</span>
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-400 transition-[width] duration-700 ease-out"
                  style={{ width: shown ? `${s.level * 100}%` : "0%" }}
                />
              </div>
            </li>
          ))}
        </ul>
        <button onClick={onClose} className="mt-7 w-full rounded-full bg-white py-2.5 text-sm font-medium text-black hover:bg-white/90">
          Back to the conversation
        </button>
      </div>
    </div>
  );
}
