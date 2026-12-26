"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { sound } from "@/lib/sound";
import { INTRO_END, SCROLL_SCREENS, live, pace } from "@/lib/story";
import { go } from "@/lib/talk";
import { ui } from "@/lib/ui";
import Overlay from "./Overlay";
import Loading from "./ui/Loading";

// The 3D scene only runs in the browser and is the heaviest part, so it loads on its own.
const Scene = dynamic(() => import("./Scene"), { ssr: false });

// Can this browser draw 3D? Checked once, with a throwaway context that's released straight away.
let webglOk: boolean | undefined;
function hasWebGL() {
  if (webglOk === undefined) {
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") ?? c.getContext("webgl");
      webglOk = !!gl;
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      webglOk = false;
    }
  }
  return webglOk;
}
const once = () => () => {};

/** If the room fails to start (a model that won't load, a graphics driver that gives up), the visitor gets the
 * plain page (Profile) instead of a loading screen that never ends. */
class Fallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    document.documentElement.classList.add("no-webgl");
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

// This component never re-renders while scrolling: progress lives outside React (in `live`),
// so the 3D scene isn't rebuilt every frame. The overlay subscribes to progress by itself.
export default function Experience() {
  const webgl = useSyncExternalStore(once, hasWebGL, () => true); // the server assumes 3D; the browser checks
  useEffect(() => void document.documentElement.classList.toggle("no-webgl", !webgl), [webgl]);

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
      const dt = Math.min(0.1, (now - last) / 1000); // (back from a hidden tab: no jump)
      const k = 1 - Math.exp(-dt * rate);
      last = now;
      // the story never plays faster than its own pace, however fast the page is flicked (rewinding: up to 3× that)
      const top = pace(live.current) * dt;
      live.current += Math.min(top, Math.max(-3 * top, (live.target - live.current) * k));
      live.px += (live.mx - live.px) * k;
      live.py += (live.my - live.py) * k;
      sound.update(live.current);
      // arrival over: start the conversation; scrolling back up leaves it
      const { talk: talking, ready } = ui.get();
      if (!talking && ready && live.current > INTRO_END - 0.004) go("hub"); // not behind the loading screen
      else if (talking && live.target < INTRO_END - 0.03) ui.set({ talk: null, panel: null, heard: null, say: null, act: null, shot: "talk", door: "open" });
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

  if (!webgl) return null; // no 3D here: the plain page shows instead (see Profile)
  return (
    <Fallback>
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
    </Fallback>
  );
}
