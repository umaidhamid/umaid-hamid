"use client";

import { useTexture } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { MOBILE, roomHidden } from "./kit";

// What you see through the glass wall: a sunset beach with waves rolling in and a palm swaying
// (free Mixkit stock clip #44499, cut into a seamless 9 s loop). It plays on a huge screen far outside
// the window, so it barely shifts as you move around the room, just like a real view would.

// phones get a 360p copy: a seventh of the download, and far less to decode and send to the GPU every frame
const SRC = MOBILE ? "/views/beach-loop-360.mp4" : "/views/beach-loop.mp4";
const POSTER = "/views/beach-poster.webp";
const DIST = 60; // meters beyond the glass
const VW = 180; // the clip's width on that screen (m); its height follows its 16:9 shape
const VH = (VW * 9) / 16;
const HORIZON = 0.66; // the sea's horizon sits this far down the clip
const EYE = 1.55; // ...and lines up with eye level
const EXTEND = 3; // the screen is this much bigger than the clip; the clip's edge colours continue past it

// Resolves once the clip's first frame has been uploaded to the GPU (that first upload is slow), or a few
// seconds after the window mounts if the video can't load: the loading screen waits on it.
let primedDone: () => void = () => {};
export const beach = { primed: new Promise<void>((resolve) => (primedDone = resolve)) };

function attach(v: HTMLVideoElement) {
  v.src = SRC;
  v.load();
}
function detach(v: HTMLVideoElement) {
  v.pause();
  v.removeAttribute("src");
  v.load();
}

export default function BeachView({ glassX, centerZ }: { glassX: number; centerZ: number }) {
  const gl = useThree((s) => s.gl);
  const poster = useTexture(POSTER);
  const mat = useRef<THREE.MeshBasicMaterial>(null!);
  const nextTry = useRef(0);
  const primed = useRef(false);

  const video = useMemo(() => {
    const v = document.createElement("video");
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.preload = "auto";
    v.setAttribute("playsinline", "");
    return v;
  }, []);

  // both textures show the clip mirrored (so the sun glow is on the side the sunlight comes from), centred, edges clamped
  const [still, moving] = useMemo(() => {
    const fit = (t: THREE.Texture) => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
      t.repeat.set(-EXTEND, EXTEND);
      t.offset.set(0.5 + EXTEND / 2, 0.5 - EXTEND / 2);
      t.needsUpdate = true;
      return t;
    };
    return [fit(poster.clone()), fit(new THREE.VideoTexture(video))];
  }, [poster, video]);

  // the source is attached here (not when the element is made) so a development remount can't leave it empty
  useEffect(() => {
    attach(video);
    const giveUp = window.setTimeout(primedDone, 6000);
    return () => {
      window.clearTimeout(giveUp);
      detach(video);
    };
  }, [video]);

  useFrame(() => {
    // plays from the start (behind the loading screen), so starting the decoder doesn't stall the moment the door opens;
    // while the room is hidden nothing is drawn, so the playing video costs next to nothing out in the hallway
    if (video.paused && performance.now() > nextTry.current) {
      nextTry.current = performance.now() + 2000; // if the browser blocks autoplay, try again in a bit (the still shows meanwhile)
      video.play().catch(() => {});
    }
    const playing = !video.paused && video.readyState >= 2;
    if (playing && !primed.current) {
      primed.current = true;
      gl.initTexture(moving); // the first video upload, done now (usually still under the loading screen)
      primedDone();
    }
    // the video's material is the one warmed up; the still is only a fallback if the video can't play
    const want = playing || roomHidden() ? moving : still;
    if (mat.current.map !== want) {
      mat.current.map = want;
      mat.current.needsUpdate = true;
    }
  });

  const w = VW * EXTEND;
  const h = VH * EXTEND;
  const centerY = EYE + (HORIZON - 0.5) * VH;
  return (
    <mesh position={[glassX + DIST, centerY, centerZ]} rotation-y={-Math.PI / 2}>
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial ref={mat} map={moving} color={[1.18, 1.12, 1.08]} fog={false} />
    </mesh>
  );
}
