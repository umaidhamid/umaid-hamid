"use client";

import dynamic from "next/dynamic";
import { useEffect } from "react";
import { sound } from "@/lib/sound";
import { INTRO_END, SCROLL_SCREENS, live } from "@/lib/story";
import { go } from "@/lib/talk";
import { ui } from "@/lib/ui";
import Overlay from "./Overlay";
import Loading from "./ui/Loading";

// The 3D scene only runs in the browser and is the heaviest part, so it loads on its own.
const Scene = dynamic(() => import("./Scene"), { ssr: false });

// This component never re-renders while scrolling: progress lives outside React (in `live`),
// so the 3D scene isn't rebuilt every frame. The overlay subscribes to progress by itself.
export default function Experience() {
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      live.target = max > 0 ? (window.scrollY / max) * INTRO_END : 0; // the whole page is the arrival
    };
    const onPointer = (e: PointerEvent) => {
      live.mx = (e.clientX / window.innerWidth) * 2 - 1;
      live.my = 1 - (e.clientY / window.innerHeight) * 2;
    };
    // every visit starts at the door: a reload or a swipe made while the page was loading doesn't skip ahead
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    onScroll();
    live.current = live.target;

    // One loop eases progress toward the scroll position; the scene, overlay and sound all read it.
    // Touch scrolling already glides on its own, so it gets less easing on top (more felt as lag than as smoothness).
    const rate = window.matchMedia("(pointer: coarse)").matches ? 10 : 6;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const k = 1 - Math.exp(-((now - last) / 1000) * rate);
      last = now;
      live.current += (live.target - live.current) * k;
      live.px += (live.mx - live.px) * k;
      live.py += (live.my - live.py) * k;
      sound.update(live.current);
      // arrival over: start the conversation; scrolling back up leaves it
      const { talk: talking, ready } = ui.get();
      if (!talking && ready && live.current > INTRO_END - 0.004) go("hub"); // not behind the loading screen
      else if (talking && live.target < INTRO_END - 0.03) ui.set({ talk: null, panel: null, heard: null, say: null, act: null, shot: "talk" });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("pointermove", onPointer);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <main style={{ height: `${SCROLL_SCREENS * 100}vh` }}>
      {/* 100vh, the tallest the screen gets: on phones the 3D view reaches behind the browser's bars (no dark band
          under them), and the canvas isn't resized and re-allocated each time they slide in or out while scrolling */}
      <div className="fixed inset-x-0 top-0 h-screen">
        <Scene />
        <div className="screen-vignette" aria-hidden />
      </div>
      <Overlay />
      <Loading />
    </main>
  );
}
