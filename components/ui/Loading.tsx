"use client";

import { useEffect, useState } from "react";
import { PROFILE } from "@/lib/content";
import { useUI } from "@/lib/ui";

/**
 * Covers the page until every model and texture is downloaded and the GPU has compiled everything,
 * so the first scroll is already smooth (instead of stuttering while things load and compile).
 */
export default function Loading() {
  const ready = useUI((s) => s.ready);
  const loaded = useUI((s) => s.loaded);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const id = window.setTimeout(() => setGone(true), 1100);
    return () => window.clearTimeout(id);
  }, [ready]);

  if (gone) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={!ready}
      // it keeps catching taps while it fades out too, so a tap meant for the loading screen can't land on the room
      // as tall as the 3D view behind it (100vh), so it covers the part under a phone browser's bars too
      className={`loading-screen fixed inset-x-0 top-0 z-50 grid h-screen place-items-center bg-[#0b0a09] transition-opacity duration-1000 ${ready ? "opacity-0" : "opacity-100"}`}
    >
      <div className="loading-glow pointer-events-none absolute inset-0" />
      <div className="relative text-center">
        <p className="text-[10px] tracking-[0.4em] text-amber-200/70 uppercase sm:text-[11px] sm:tracking-[0.55em]">Welcome to the studio of</p>
        <h1 className="mt-4 text-2xl font-light tracking-[0.22em] text-white sm:text-5xl sm:tracking-[0.32em]">{PROFILE.name.toUpperCase()}</h1>
        <div className="mx-auto mt-10 h-px w-64 overflow-hidden bg-white/10">
          <div className="h-full bg-gradient-to-r from-amber-100 via-amber-300 to-amber-500 transition-[width] duration-500 ease-out" style={{ width: `${Math.max(3, loaded)}%` }} />
        </div>
        <p className="mt-4 text-xs tracking-widest text-white/45 tabular-nums uppercase">
          {ready ? "Come in" : loaded < 100 ? `Preparing the room · ${loaded}%` : "Turning on the lights…"}
        </p>
      </div>
    </div>
  );
}
