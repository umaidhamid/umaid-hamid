"use client";

import { useFrame, useThree, type ThreeElements, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { sound } from "@/lib/sound";
import { ui } from "@/lib/ui";

const setCursor = (c: string) => void (document.body.style.cursor = c);

type GroupProps = Omit<ThreeElements["group"], "children">;

/** Anything the visitor can point at and click: it grows a little on hover and shows a label. */
export function Interactive({
  label,
  onSelect,
  children,
  pop = 1.06,
  ...props
}: { label: string; onSelect: () => void; children: ReactNode; pop?: number } & GroupProps) {
  const inner = useRef<THREE.Group>(null!);
  const over = useRef(false);
  const shown = useRef<string | null>(null); // the label this object put up (labels change after a click)
  useFrame((_, dt) => inner.current.scale.setScalar(THREE.MathUtils.damp(inner.current.scale.x, over.current ? pop : 1, 14, dt)));
  useEffect(() => {
    // e.g. "click to switch off" → "click to switch on" while the cursor is still on it
    if (over.current && shown.current !== label) {
      shown.current = label;
      ui.set({ hover: label });
    }
  }, [label]);
  return (
    <group
      {...props}
      userData={{ noMerge: true }} // its meshes pop on hover: never merged into static batches
      onPointerOver={(e) => {
        e.stopPropagation();
        over.current = true;
        shown.current = label;
        ui.set({ hover: label });
        setCursor("pointer");
      }}
      onPointerOut={() => {
        over.current = false;
        if (ui.get().hover === shown.current) ui.set({ hover: null });
        shown.current = null;
        setCursor("");
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 6 || ui.get().inspect) return; // a drag to look around, or already holding something
        onSelect();
      }}
    >
      <group ref={inner}>{children}</group>
    </group>
  );
}

const stop = (e: ThreeEvent<MouseEvent>) => e.stopPropagation();

/** Walls and doors: you can't point at or click things through them (R3F otherwise only tests objects with handlers). */
export function Occluder({ children, ...props }: { children: ReactNode } & GroupProps) {
  return (
    <group {...props} onPointerOver={stop} onPointerMove={stop} onClick={stop}>
      {children}
    </group>
  );
}

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _pq = new THREE.Quaternion();
const _e = new THREE.Euler();
const NONE = new THREE.Quaternion();

/**
 * A small object the visitor can pick up: it flies in front of the camera, turns with a drag,
 * and goes back to its place when released (click again or press Esc).
 * `lift` is the height of the object's middle above its origin, so it turns around its center.
 */
export function Inspectable({
  item: id,
  label,
  lift = 0.1,
  distance = 0.55,
  children,
  ...props
}: { item: string; label: string; lift?: number; distance?: number; children: ReactNode } & GroupProps) {
  const outer = useRef<THREE.Group>(null!);
  const obj = useRef<THREE.Group>(null!);
  const spin = useRef({ x: 0.25, y: 0 });
  const camera = useThree((s) => s.camera);

  useFrame((_, dt) => {
    const held = ui.get().inspect === id;
    const o = obj.current;
    const k = 1 - Math.exp(-dt * 9);
    if (held) {
      _v.set(0, -0.02, -distance).applyQuaternion(camera.quaternion).add(camera.position);
      outer.current.worldToLocal(_v);
      o.position.lerp(_v, k);
      outer.current.getWorldQuaternion(_pq).invert();
      _q.copy(_pq).multiply(camera.quaternion).multiply(NONE.clone().setFromEuler(_e.set(spin.current.x, spin.current.y, 0)));
      o.quaternion.slerp(_q, k);
    } else {
      o.position.lerp(_v.set(0, lift, 0), k);
      o.quaternion.slerp(NONE, k);
    }
  });

  // while held: drag turns it; a click (or Esc) puts it back
  useEffect(() => {
    let start: { x: number; y: number } | null = null; // where the press began (to tell a click from a drag)
    let last: { x: number; y: number } | null = null; // previous pointer position while dragging
    let pickedAt = 0;
    const unsub = ui.subscribe(() => {
      if (ui.get().inspect === id && !pickedAt) pickedAt = performance.now();
      if (ui.get().inspect !== id) pickedAt = 0;
    });
    const release = () => {
      if (ui.get().inspect !== id) return;
      ui.set({ inspect: null });
      sound.pick();
    };
    const onDown = (e: PointerEvent) => void (start = last = { x: e.clientX, y: e.clientY });
    const onMove = (e: PointerEvent) => {
      if (!last || ui.get().inspect !== id) return;
      spin.current.y += (e.clientX - last.x) * 0.012;
      spin.current.x += (e.clientY - last.y) * 0.012;
      last = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      const moved = start ? Math.hypot(e.clientX - start.x, e.clientY - start.y) : 0;
      start = last = null;
      const target = e.target as HTMLElement | null;
      if (target?.closest("button, a")) return; // overlay buttons handle themselves
      if (moved < 6 && pickedAt && performance.now() - pickedAt > 300) release();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && release();
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("keydown", onKey);
    return () => {
      unsub();
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("keydown", onKey);
    };
  }, [id]);

  return (
    <group ref={outer} {...props}>
      <group ref={obj} position-y={lift}>
        <Interactive
          label={label}
          onSelect={() => {
            spin.current = { x: 0.25, y: 0 };
            ui.set({ inspect: id, hover: null });
            setCursor("");
            sound.pick();
          }}
        >
          <group position-y={-lift}>{children}</group>
        </Interactive>
      </group>
    </group>
  );
}
