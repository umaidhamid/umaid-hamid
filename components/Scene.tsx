"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, PerformanceMonitor, Sparkles, useProgress } from "@react-three/drei";
import { Bloom, EffectComposer, FXAA, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { EffectPass, ToneMappingMode, type EffectComposer as Composer } from "postprocessing";
import { Suspense, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { PROJECTS } from "@/lib/content";
import { ABOUT_Z, CAMERA, T, TALK, bookZ, live, range, smooth, type V3 } from "@/lib/story";
import { ui, useUI, type Shot } from "@/lib/ui";
import Hallway from "./scene/Hallway";
import { MOBILE, roomHidden, warmup } from "./scene/kit";
import Room from "./scene/Room";
import Umaid from "./scene/Umaid";
import { beach } from "./scene/Outside";
import VisitorHand from "./scene/VisitorHand";

// Lit by a sunrise over the sea (Umhlanga beach, Poly Haven, CC0): the low sun sits on the window side.
export default function Scene() {
  // Quality steps down while the frame rate is low: 2 = sharp + ambient occlusion, 1 = plain, 0 = fewer pixels (slow laptops).
  // Phones skip the effects pass altogether (full-screen passes on high-precision buffers are what phone GPUs
  // are slowest at) and spend that on pixels instead: tone mapping comes from the renderer, edges from the GPU's
  // own cheap multisampling, the vignette from CSS; their steps are only the resolution.
  const [tier, setTier] = useState(2);
  return (
    <Canvas
      shadows
      camera={{ fov: 55, near: 0.1, far: 600, position: CAMERA[0].pos }}
      dpr={MOBILE ? [0.85, 1, 1.25][tier] : tier === 2 ? [1, 1.5] : tier === 1 ? 1 : 0.75}
      gl={{ powerPreference: "high-performance", antialias: MOBILE }}
      onCreated={({ gl }) => setTier(startTier(gl.getContext()))}
    >
      {/* only judge the frame rate once loading and shader compiling are over */}
      <Monitor onDecline={() => setTier((t) => Math.max(0, t - 1))} />
      <PauseBehindPanels />
      <LoadProgress />
      <ShadowUpdates />
      <Daylight />
      <color attach="background" args={["#2a1a10"]} />
      {/* everything loads together behind the loading screen, then the GPU is warmed up before it lifts */}
      <Suspense fallback={null}>
        <Environment files="/hdri/umhlanga_sunrise_1k.hdr" environmentIntensity={0.5} />
        <Hallway />
        <Room />
        <Umaid />
        <VisitorHand />
        <Sparkles count={40} scale={[5.6, 2.6, 6.6]} position={[0, 1.5, -3.5]} size={1.2} speed={0.15} opacity={0.25} color="#ffe2b8" noise={0.6} />
        <Warmup />
      </Suspense>
      <CameraRig />
      {/* film look: contact shadows in corners and between objects, glow on lights, soft vignette (not on phones, see above) */}
      {!MOBILE && <DitherOutput />}
      {!MOBILE && (
        <EffectComposer ref={(c) => void (pipeline.composer = c)} multisampling={0}>
          {tier === 2 ? <N8AO halfRes aoRadius={0.45} distanceFalloff={0.8} intensity={1.8} quality="performance" /> : <></>}
          <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.55} />
          <Vignette offset={0.25} darkness={0.5} />
          <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          {tier === 0 ? <FXAA /> : <SMAA />}
        </EffectComposer>
      )}
    </Canvas>
  );
}

/**
 * Where quality starts: integrated laptop graphics begin a step or two lower, so the frame-rate monitor doesn't
 * have to step down (and stutter) right as the visit begins. Phones (their own path, see above) start sharpest
 * only on flagship graphics chips, and one step lower (plain screen resolution) on everything else.
 */
function startTier(ctx: WebGLRenderingContext | WebGL2RenderingContext) {
  const info = ctx.getExtension("WEBGL_debug_renderer_info");
  const gpu = String(info ? ctx.getParameter(info.UNMASKED_RENDERER_WEBGL) : ctx.getParameter(ctx.RENDERER)).toLowerCase();
  if (MOBILE) return /apple gpu|adreno \(tm\) [7-9]\d\d|xclipse|immortalis/.test(gpu) ? 2 : 1;
  if (/mali|adreno|powervr|apple gpu|swiftshader|llvmpipe/.test(gpu)) return 0;
  if (/intel|uhd|iris|hd graphics|radeon\(tm\) graphics|vega \d graphics/.test(gpu)) return 0; // laptop graphics: smooth first
  return 2;
}

/**
 * Judges the frame rate once loading and warming up are over, and only ever steps quality down (stepping back
 * up and down again mid-visit was itself a stutter). Its own component, so the scene doesn't re-render then.
 */
function Monitor({ onDecline }: { onDecline: () => void }) {
  const ready = useUI((s) => s.ready);
  const paused = useUI(covered);
  return ready && !paused ? <PerformanceMonitor onDecline={onDecline} /> : null; // restarts fresh after a pause
}

/** A diary or a card covers the view (the skills panel doesn't count: it drives the wall TV, which shows). */
const covered = (s: { panel: string | null }) => !!s.panel && s.panel !== "skills";

/**
 * While a diary or card is open the 3D scene stops drawing: it's held still behind the panel anyway, and the
 * GPU is left to the panel, so its page turns stay smooth on phones. Drawing picks up again when it closes.
 */
function PauseBehindPanels() {
  const setFrameloop = useThree((s) => s.setFrameloop);
  const paused = useUI(covered);
  useEffect(() => setFrameloop(paused ? "never" : "always"), [paused, setFrameloop]);
  return null;
}

/**
 * The effects pipeline writes its final picture dithered: on 8-bit screens, light falling off across a plain wall
 * or ceiling otherwise shows as rings. (The passes are made inside EffectComposer, so it's switched on as they appear.)
 */
const pipeline: { composer: Composer | null } = { composer: null };
function DitherOutput() {
  useFrame(() => {
    for (const pass of pipeline.composer?.passes ?? []) if (pass instanceof EffectPass && !pass.dithering) pass.dithering = true;
  });
  return null;
}

/** Download progress (models, textures, the HDRI) for the loading screen. */
function LoadProgress() {
  useEffect(() => {
    // loaders report while other components render, so pass it on a frame later
    let raf = 0;
    const report = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => ui.set({ loaded: Math.round(useProgress.getState().progress) }));
    };
    report();
    const unsubscribe = useProgress.subscribe(report);
    return () => {
      unsubscribe();
      cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}

/**
 * Runs once everything has loaded, under the loading screen: uploads every texture, compiles every shader,
 * then draws a few real frames with the whole scene shown and nothing culled, so every mesh, shader variant
 * (the effects pipeline's offscreen ones, the shadows', the video's) and buffer is ready before the visit.
 * Otherwise each one stalls a frame the first time it comes into view, e.g. the moment the door opens.
 */
function Warmup() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let alive = true;
    const offscreen = new THREE.WebGLRenderTarget(64, 64, { type: THREE.HalfFloatType });
    const target = MOBILE ? null : offscreen; // phones draw straight to the screen (no effects pipeline)
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (!m) return;
      for (const mat of Array.isArray(m) ? m : [m]) {
        // phones draw straight to the 8-bit screen: dither, so soft light falloff doesn't band (compiled just below)
        if (MOBILE && !mat.dithering) [mat.dithering, mat.needsUpdate] = [true, true];
        for (const v of Object.values(mat)) if (v instanceof THREE.Texture && !(v instanceof THREE.VideoTexture)) gl.initTexture(v);
      }
    });
    const frames = (n: number) => new Promise<void>((resolve) => {
      const step = () => (--n <= 0 ? resolve() : requestAnimationFrame(step));
      requestAnimationFrame(step);
    });
    const done = async () => {
      await beach.primed; // the window's video has its first frame on the GPU (or gave up waiting)
      if (!alive) return;
      const unculled: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (o.frustumCulled) {
          o.frustumCulled = false;
          unculled.push(o);
        }
      });
      warmup.all = true;
      await frames(4);
      // shadows are drawn before the lights are counted each frame, so draw twice in a row: the second shadow
      // pass sees the real light setup and compiles the shadow shader the visit will actually use
      gl.setRenderTarget(target);
      for (let i = 0; i < 2; i++) {
        gl.shadowMap.needsUpdate = true;
        gl.render(scene, camera);
      }
      gl.setRenderTarget(null);
      await frames(2);
      warmup.all = false;
      for (const o of unculled) o.frustumCulled = true;
      await frames(3);
      if (alive) ui.set({ ready: true });
    };
    gl.setRenderTarget(target); // compile the variants the visit draws with: offscreen for the effects pipeline
    const compiling = gl.compileAsync(scene, camera);
    gl.setRenderTarget(null);
    compiling.then(done, done);
    return () => {
      alive = false;
      offscreen.dispose();
    };
  }, [gl, scene, camera]);
  return null;
}

/** Daylight from outside fades when the curtains close or the lights go off. */
function Daylight() {
  useFrame(({ scene }, dt) => {
    const { curtains, lights } = ui.get();
    // ambient = daylight through the window + bounce from the room's own lights; both off is properly dim
    const lit = (lights.ceiling ? 0.6 : 0) + (lights.pendants ? 0.25 : 0) + (lights.lamp ? 0.15 : 0);
    const target = 0.5 * ((curtains ? 1 : 0.15) * 0.55 + lit * 0.55);
    scene.environmentIntensity = THREE.MathUtils.damp(scene.environmentIntensity, target, 3, dt);
  });
  return null;
}

/**
 * The only shadow-casting light is the sun in the room. While the room is in view its shadows are redrawn
 * every frame, so Umaid's shadow follows every move he makes (typing, turning, talking with his hands);
 * a small shadow map and only big things casting keep that cheap. Out in the hallway: no shadow work.
 */
function ShadowUpdates() {
  const was = useRef(true);
  const frame = useRef(0);
  useFrame(({ gl }) => {
    gl.shadowMap.autoUpdate = false;
    if (warmup.all) return void (gl.shadowMap.needsUpdate = true); // warming up: draw every shadow once
    const hidden = roomHidden();
    const p = live.current;
    // once as the door opens (from the doorway the sun's shadows are far off); inside, every third frame while
    // he only types, and every other frame once he turns to you and talks with his hands
    // (phones half as often: each update draws everything that casts a shadow once more)
    const n = ++frame.current;
    const moving = (!!ui.get().talk || p > T.turn[0] - 0.01) && n % (MOBILE ? 4 : 2) === 0; // 30 a second: looks the same as every frame
    const inside = p > T.doorOpen[1] && n % (MOBILE ? 8 : 3) === 0;
    if ((!hidden && was.current) || moving || inside) gl.shadowMap.needsUpdate = true;
    was.current = hidden;
  });
  return null;
}

/** Where the camera goes for each part of the conversation ("look" stays where it is). */
const DIARIES_Z = (bookZ(0) + bookZ(PROJECTS.length - 1)) / 2; // the middle of the project diaries on the shelf
const SHOTS: Record<Exclude<Shot, "look">, { pos: V3; look: V3 }> = {
  talk: TALK,
  about: { pos: [-1.62, 1.58, ABOUT_Z + 0.02], look: [-2.8, 1.56, ABOUT_Z] },
  projects: { pos: [-1.4, 1.3, DIARIES_Z], look: [-2.8, 1.08, DIARIES_Z] }, // far enough back for all 7 on a laptop screen
  skills: { pos: [1.15, 1.62, -3.95], look: [1.85, 1.62, -6.97] }, // Umaid pointing up at the screen, room on the right for the panel
  contact: { pos: [1.2, 1.45, -4.3], look: [1.5, 1.18, -5.45] },
  chess: { pos: [1.6, 1.25, -3.6], look: [0.95, 0.38, -2.6] }, // over the chess game on the coffee table (left of the card)
};
const MOVE_MS = 1600;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const pos = new THREE.Vector3();
const look = new THREE.Vector3();
const tmp = new THREE.Vector3();
const tPos = new THREE.Vector3();
const tLook = new THREE.Vector3();
const TAN_30 = Math.tan(THREE.MathUtils.degToRad(30));
const UP = new THREE.Vector3(0, 1, 0);
const dir = new THREE.Vector3();

/** The camera on the arrival path for scroll progress p. */
function arrival(p: number, outPos: THREE.Vector3, outLook: THREE.Vector3) {
  let i = 0;
  while (i < CAMERA.length - 2 && p > CAMERA[i + 1].p) i++;
  const a = CAMERA[i];
  const b = CAMERA[i + 1];
  const t = smooth(range(p, a.p, b.p));
  outPos.set(...a.pos).lerp(tmp.set(...b.pos), t);
  outLook.set(...a.look).lerp(tmp.set(...b.look), t);
  for (const [from, to, steps] of T.walks) {
    const w = range(p, from, to);
    if (w > 0 && w < 1) outPos.y -= Math.abs(Math.sin(w * Math.PI * steps)) * 0.03; // head bob
  }
}

function CameraRig() {
  const gl = useThree((s) => s.gl);
  const events = useThree((s) => s.events);
  const frame = useRef(0);
  const inside = useRef(true); // pointer over the 3D view (not over the nav, a diary, a card…)
  // click-and-drag to look around (eases back afterwards, unless in "look around" mode)
  const drag = useRef({ yaw: 0, pitch: 0, from: null as null | { x: number; y: number } });
  // smooth moves between camera spots: start pose, start time, and what we're moving toward
  const move = useRef({ key: "", start: 0, pos: new THREE.Vector3(), look: new THREE.Vector3(), base: new THREE.Vector3(), baseLook: new THREE.Vector3() });

  useEffect(() => {
    const d = drag.current;
    const onDown = (e: PointerEvent) => void (!ui.get().inspect && (d.from = { x: e.clientX, y: e.clientY }));
    const onMove = (e: PointerEvent) => {
      if (!d.from || ui.get().inspect) return;
      const turn = ui.get().shot === "look" ? Math.PI : 1.4; // in "look around" you can turn all the way round
      d.yaw = THREE.MathUtils.clamp(d.yaw + (e.clientX - d.from.x) * 0.004, -turn, turn);
      d.pitch = THREE.MathUtils.clamp(d.pitch + (e.clientY - d.from.y) * 0.003, -0.6, 0.6);
      d.from = { x: e.clientX, y: e.clientY };
    };
    const onUp = () => void (d.from = null);
    // leaving the 3D view (e.g. onto a diary) clears any hover label
    const onLeave = () => {
      inside.current = false;
      ui.set({ hover: null });
      document.body.style.cursor = "";
    };
    const onEnter = () => void (inside.current = true);
    gl.domElement.addEventListener("pointerleave", onLeave);
    gl.domElement.addEventListener("pointerenter", onEnter);
    gl.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      gl.domElement.removeEventListener("pointerleave", onLeave);
      gl.domElement.removeEventListener("pointerenter", onEnter);
      gl.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [gl]);

  useFrame(({ camera, size }, dt) => {
    const { talk, shot, shotAt } = ui.get();
    const m = move.current;
    const now = performance.now();

    // where the camera should be: on the arrival path, or at the conversation's current spot
    if (!talk) arrival(live.current, tPos, tLook);
    else if (shot === "look") {
      tPos.copy(m.pos);
      tLook.copy(m.look);
    } else {
      tPos.set(...SHOTS[shot].pos);
      tLook.set(...SHOTS[shot].look);
    }

    // a new destination: glide from wherever the camera is now
    const key = talk ? `${shot}:${shotAt}` : "arrival";
    if (key !== m.key) {
      if (!m.key) {
        m.base.copy(tPos); // first frame: no glide
        m.baseLook.copy(tLook);
      }
      m.key = key;
      m.start = now;
      m.pos.copy(m.base);
      m.look.copy(m.baseLook);
    }
    const k = ease(Math.min(1, (now - m.start) / MOVE_MS));
    pos.lerpVectors(m.pos, tPos, k);
    look.lerpVectors(m.look, tLook, k);
    pos.y += Math.sin(Math.PI * k) * Math.min(0.12, m.pos.distanceTo(tPos) * 0.04); // a gentle arc
    m.base.copy(pos);
    m.baseLook.copy(look);

    const d = drag.current;
    if (!d.from && shot !== "look") {
      d.yaw = THREE.MathUtils.damp(d.yaw, 0, 1.6, dt);
      d.pitch = THREE.MathUtils.damp(d.pitch, 0, 1.6, dt);
    }
    camera.position.copy(pos);
    // drag, plus a gentle look-around with the mouse; turning around the world's up axis keeps the horizon level
    dir.subVectors(look, pos).applyAxisAngle(UP, d.yaw - live.px * 0.05);
    camera.lookAt(dir.add(pos));
    camera.rotateX(d.pitch + live.py * 0.035);
    // the camera moves without the pointer moving: re-check what's under the cursor now and then
    if (!MOBILE && inside.current && ++frame.current % 4 === 0) events.update?.(); // touch screens have no hover
    // keep at least ~60° of width on tall phone screens
    const cam = camera as THREE.PerspectiveCamera;
    const fov = THREE.MathUtils.clamp(2 * THREE.MathUtils.radToDeg(Math.atan(TAN_30 / (size.width / size.height))), 55, 85);
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov = fov;
      cam.updateProjectionMatrix();
    }
  });
  return null;
}
