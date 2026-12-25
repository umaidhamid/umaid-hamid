"use client";

import { useFrame, type ThreeElements } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { SKILL_GROUPS } from "@/lib/content";
import { sound } from "@/lib/sound";
import { go } from "@/lib/talk";
import { ui, useUI, type UIState } from "@/lib/ui";
import { Interactive } from "./Interactive";
import { Label, blackMetal, brass, roomHidden } from "./kit";

// Working things around the room: the skills screen, the light switches, the watering can, the clock.

type GroupProps = ThreeElements["group"];

// ---------- wall-mounted skills screen ----------

function useSkillsScreen() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1280;
    c.height = 720;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    // `grow` 0..1 fills the bars up (when Umaid points at the screen); `focus` = group picked in the panel, or -1
    const draw = (grow: number, focus: number) => {
      const ctx = c.getContext("2d")!;
      const bg = ctx.createLinearGradient(0, 0, 1280, 720);
      bg.addColorStop(0, "#14151a");
      bg.addColorStop(1, "#1d1a17");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = "#f2c57c";
      ctx.font = "600 26px Arial, sans-serif";
      ctx.fillText("W H A T   I   W O R K   W I T H", 80, 92);
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 72px Arial, sans-serif";
      ctx.fillText("Skills", 80, 170);
      const colW = 1120 / SKILL_GROUPS.length;
      let n = 0;
      SKILL_GROUPS.forEach((g, gi) => {
        const x = 80 + gi * colW;
        ctx.globalAlpha = focus < 0 || focus === gi ? 1 : 0.3;
        if (focus === gi) {
          ctx.strokeStyle = "rgba(242,197,124,0.7)";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(x - 26, 214, colW - 22, 400, 18);
          ctx.stroke();
          ctx.fillStyle = "rgba(242,197,124,0.06)";
          ctx.fill();
        }
        ctx.fillStyle = "#f2c57c";
        ctx.font = "600 30px Arial, sans-serif";
        ctx.fillText(g.name, x, 260);
        const gap = Math.min(92, 310 / Math.max(1, ...SKILL_GROUPS.map((x) => x.items.length - 1))); // fits up to ~5 rows
        g.items.forEach((s, i) => {
          const y = 310 + i * gap;
          const k = THREE.MathUtils.smootherstep(grow * 1.8 - n++ * 0.1, 0, 1); // one after another
          ctx.fillStyle = "#e8e8ea";
          ctx.font = "26px Arial, sans-serif";
          ctx.fillText(s.name, x, y);
          ctx.fillStyle = "rgba(255,255,255,0.12)";
          ctx.fillRect(x, y + 18, colW - 70, 12);
          const level = s.level * k;
          const bar = ctx.createLinearGradient(x, 0, x + colW - 70, 0);
          bar.addColorStop(0, "#f2c57c");
          bar.addColorStop(1, "#e0773a");
          ctx.fillStyle = bar;
          ctx.fillRect(x, y + 18, (colW - 70) * level, 12);
          ctx.fillStyle = "rgba(255,255,255,0.55)";
          ctx.font = "22px Arial, sans-serif";
          ctx.textAlign = "right";
          ctx.fillText(`${Math.round(level * 100)}%`, x + colW - 70, y);
          ctx.textAlign = "left";
        });
      });
      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.font = "22px Arial, sans-serif";
      ctx.fillText("Click the screen to explore →", 80, 670);
      tex.needsUpdate = true;
    };
    draw(1, -1); // drawn once up front, so the loading screen's warm-up uploads it (not the moment the door opens)
    return { tex, draw };
  }, []);
}

/** Large slim TV on the fluted wall, showing skills. Click it to talk about skills. */
export function SkillsScreen(props: GroupProps) {
  const screen = useSkillsScreen();
  const last = useRef("30|-1"); // what the first drawing shows
  useFrame(() => {
    if (roomHidden()) return;
    const s = ui.get();
    // the bars fill up again as the camera arrives at the screen
    const grow = s.shot === "skills" ? THREE.MathUtils.clamp((performance.now() - s.shotAt - 700) / 1400, 0, 1) : 1;
    const focus = s.panel === "skills" ? s.skillTab : -1;
    const key = `${Math.round(grow * 30)}|${focus}`;
    if (key === last.current) return; // redraw (and re-upload) only when something on it changes
    last.current = key;
    screen.draw(grow, focus);
  });
  return (
    <Interactive name="skills-screen" label="Skills screen · take a look" pop={1.01} onSelect={() => go("skills")} {...props}>
      <mesh castShadow>
        <boxGeometry args={[1.72, 0.99, 0.035]} />
        <meshStandardMaterial color="#0b0b0d" roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position-z={0.0181}>
        <planeGeometry args={[1.66, 0.935]} />
        <meshStandardMaterial color="#000000" emissive="#ffffff" emissiveMap={screen.tex} emissiveIntensity={0.9} roughness={0.25} />
      </mesh>
    </Interactive>
  );
}

// ---------- light switches ----------

type LightKey = keyof UIState["lights"];
const SWITCHES: { key: LightKey; name: string; tag: string }[] = [
  { key: "ceiling", name: "Main lights", tag: "MAIN" },
  { key: "lamp", name: "Desk lamp", tag: "LAMP" },
  { key: "pendants", name: "Accent lights", tag: "ACCENT" },
];

function Rocker({ k, name, tag, x }: { k: LightKey; name: string; tag: string; x: number }) {
  const on = useUI((s) => s.lights[k]);
  const rocker = useRef<THREE.Mesh>(null!);
  useFrame((_, dt) => (rocker.current.rotation.x = THREE.MathUtils.damp(rocker.current.rotation.x, ui.get().lights[k] ? -0.22 : 0.22, 18, dt)));
  return (
    <group position-x={x}>
      <Interactive
        label={`${name} · click to switch ${on ? "off" : "on"}`}
        pop={1.08}
        onSelect={() => {
          const lights = ui.get().lights;
          ui.set({ lights: { ...lights, [k]: !lights[k] } });
          sound.click();
        }}
      >
        <mesh position-z={0.006}>
          <boxGeometry args={[0.058, 0.082, 0.008]} />
          <meshStandardMaterial color="#e9e4da" roughness={0.5} />
        </mesh>
        <mesh ref={rocker} position-z={0.014}>
          <boxGeometry args={[0.046, 0.07, 0.01]} />
          <meshStandardMaterial color="#f5f2ec" roughness={0.35} />
        </mesh>
      </Interactive>
      <mesh position={[0, 0.052, 0.009]}>
        <sphereGeometry args={[0.004, 10, 8]} />
        <meshStandardMaterial color="#222" emissive={on ? "#ffb347" : "#000000"} emissiveIntensity={2.5} />
      </mesh>
      <Label position={[0, -0.058, 0.007]} fontSize={0.0095} color="#4a3520" letterSpacing={0.12}>
        {tag}
      </Label>
    </group>
  );
}

/** Three-gang brass switch plate: main lights, desk lamp, accent lights. Faces +z. */
export function SwitchPanel(props: GroupProps) {
  return (
    <group {...props}>
      <mesh>
        <boxGeometry args={[0.24, 0.14, 0.008]} />
        <meshStandardMaterial {...brass} roughness={0.35} />
      </mesh>
      {SWITCHES.map((s, i) => (
        <Rocker key={s.key} k={s.key} name={s.name} tag={s.tag} x={(i - 1) * 0.072} />
      ))}
    </group>
  );
}

// ---------- watering can ----------

const POUR_MS = 3400;
const _tip = new THREE.Vector3();
const _to = new THREE.Vector3();
const _d = new THREE.Vector3();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const DROPS = 18;

/**
 * Copper watering can on the floor. Click: it lifts, tilts and pours into the pot at `target`
 * (world position of the soil), then goes back. The plant itself reacts through `ui.watered`.
 */
export function WateringCan({ target, ...props }: { target: [number, number, number] } & GroupProps) {
  const can = useRef<THREE.Group>(null!);
  const spout = useRef<THREE.Object3D>(null!);
  const drops = useRef<THREE.InstancedMesh>(null!);
  const goal = useMemo(() => new THREE.Vector3(...target), [target]);
  useFrame(() => {
    const t = (performance.now() - ui.get().watered) / POUR_MS;
    const lift = t < 0 || t > 1 ? 0 : Math.min(1, t / 0.18, (1 - t) / 0.18);
    const pouring = t > 0.2 && t < 0.78;
    const g = can.current;
    g.position.set(lift * 0.28, lift * 0.62, lift * 0.06);
    g.rotation.z = -lift * (pouring ? 0.75 : 0.35);
    // water: droplets fall from the spout tip toward the soil along a little arc
    spout.current.getWorldPosition(_tip);
    for (let i = 0; i < DROPS; i++) {
      const k = ((performance.now() / 600 + i / DROPS) % 1);
      if (!pouring) _s.setScalar(0);
      else _s.setScalar(1 - k * 0.4);
      _d.lerpVectors(_tip, goal, k);
      _d.y += Math.sin(Math.PI * k) * 0.04 - k * k * 0.02;
      _to.copy(_d);
      drops.current.parent!.worldToLocal(_to);
      _m.compose(_to, _q, _s);
      drops.current.setMatrixAt(i, _m);
    }
    drops.current.instanceMatrix.needsUpdate = true;
  });
  const copper = <meshStandardMaterial color="#b87333" metalness={1} roughness={0.32} />;
  return (
    <group {...props}>
      <Interactive
        name="watering-can"
        label="Watering can · water the plant"
        onSelect={() => {
          if (performance.now() - ui.get().watered < POUR_MS) return;
          ui.set({ watered: performance.now() });
          sound.pour();
        }}
      >
        <group ref={can}>
          <mesh position-y={0.11} castShadow>
            <cylinderGeometry args={[0.075, 0.085, 0.22, 28]} />
            {copper}
          </mesh>
          <mesh position={[0.14, 0.17, 0]} rotation-z={-0.95}>
            <cylinderGeometry args={[0.009, 0.014, 0.26, 12]} />
            {copper}
          </mesh>
          <object3D ref={spout} position={[0.245, 0.245, 0]} />
          <mesh position={[-0.05, 0.25, 0]} rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.065, 0.009, 10, 28, Math.PI]} />
            {copper}
          </mesh>
        </group>
      </Interactive>
      <instancedMesh ref={drops} args={[undefined, undefined, DROPS]}>
        <sphereGeometry args={[0.008, 8, 6]} />
        <meshStandardMaterial color="#cfe8ff" transparent opacity={0.75} roughness={0.05} metalness={0.1} />
      </instancedMesh>
    </group>
  );
}

// ---------- clock ----------

/** Minimal wall clock that shows the visitor's real time. Faces +z. */
export function WallClock(props: GroupProps) {
  const hour = useRef<THREE.Group>(null!);
  const minute = useRef<THREE.Group>(null!);
  const second = useRef<THREE.Group>(null!);
  useFrame(() => {
    const d = new Date();
    const s = d.getSeconds() + d.getMilliseconds() / 1000;
    const m = d.getMinutes() + s / 60;
    const h = (d.getHours() % 12) + m / 60;
    second.current.rotation.z = -(s / 60) * Math.PI * 2;
    minute.current.rotation.z = -(m / 60) * Math.PI * 2;
    hour.current.rotation.z = -(h / 12) * Math.PI * 2;
  });
  const hand = (len: number, w: number, color: string, z: number) => (
    <mesh position={[0, len / 2 - 0.02, z]}>
      <boxGeometry args={[w, len, 0.003]} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
  return (
    <group {...props}>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.2, 0.2, 0.03, 48]} />
        <meshStandardMaterial {...blackMetal} />
      </mesh>
      <mesh position-z={0.016}>
        <circleGeometry args={[0.185, 48]} />
        <meshStandardMaterial color="#f3efe8" roughness={0.8} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[Math.sin((i / 12) * Math.PI * 2) * 0.16, Math.cos((i / 12) * Math.PI * 2) * 0.16, 0.018]} rotation-z={-(i / 12) * Math.PI * 2}>
          <boxGeometry args={[0.006, i % 3 === 0 ? 0.03 : 0.015, 0.002]} />
          <meshStandardMaterial color="#1c1c1e" />
        </mesh>
      ))}
      <group ref={hour}>{hand(0.1, 0.012, "#1c1c1e", 0.02)}</group>
      <group ref={minute}>{hand(0.15, 0.008, "#1c1c1e", 0.022)}</group>
      <group ref={second}>{hand(0.16, 0.003, "#c0683f", 0.024)}</group>
      <mesh position-z={0.026}>
        <circleGeometry args={[0.008, 16]} />
        <meshStandardMaterial {...brass} />
      </mesh>
    </group>
  );
}
