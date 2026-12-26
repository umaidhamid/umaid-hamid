"use client";

import { useEffect, useState } from "react";
import { sound } from "@/lib/sound";
import { ui, useUI } from "@/lib/ui";

/**
 * The music starts off. Once the visitor is inside and Umaid has asked his first question, a small notification
 * offers it: one tap puts the record on (switching the sound on too if needed). Shown once a visit; it waits
 * while a diary or card is open, and goes away by itself if ignored.
 */
export default function MusicToast() {
  const talking = useUI((s) => !!s.talk);
  const music = useUI((s) => s.music);
  const busy = useUI((s) => !!s.panel || !!s.inspect);
  const [due, setDue] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!talking || due) return;
    const id = window.setTimeout(() => setDue(true), 4500);
    return () => window.clearTimeout(id);
  }, [talking, due]);

  const show = due && !done && !music && !busy;
  useEffect(() => {
    if (!show) return;
    const id = window.setTimeout(() => setDone(true), 14000);
    return () => window.clearTimeout(id);
  }, [show]);

  if (!show) return null;

  const play = () => {
    if (!ui.get().sound) {
      sound.enable();
      ui.set({ sound: true });
    }
    sound.setMusic(true);
    ui.set({ music: true });
    sound.click();
    setDone(true);
  };

  return (
    <div
      role="status"
      className="toast-in pointer-events-auto absolute inset-x-4 top-16 flex items-center gap-3 rounded-2xl border border-white/15 bg-black/75 py-3 pr-3 pl-3.5 text-white shadow-2xl sm:inset-x-auto sm:top-5 sm:right-5 sm:w-[22rem] pointer-fine:bg-black/60 pointer-fine:backdrop-blur-md"
    >
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-amber-300/15 text-lg text-amber-200">
        ♫
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">Some music while you look around?</p>
        <p className="mt-0.5 text-xs text-white/60">Soft jazz from the record player.</p>
      </div>
      <button
        onClick={play}
        className="shrink-0 rounded-full bg-white px-4 py-1.5 text-sm font-medium text-black transition hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-white"
      >
        Play
      </button>
      <button
        onClick={() => setDone(true)}
        aria-label="No music, thanks"
        className="grid size-8 shrink-0 place-items-center rounded-full text-white/60 transition hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
      >
        ✕
      </button>
    </div>
  );
}
