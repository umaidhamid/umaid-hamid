"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { PROFILE } from "@/lib/content";
import { sound } from "@/lib/sound";
import { ui, useUI } from "@/lib/ui";
import { Interactive } from "./Interactive";
import { LED, Static, WALNUT, blackMetal, brass, motion, usePBR } from "./kit";


type GroupProps = ThreeElements["group"];
const ALUMINIUM = { color: "#b8bcc4", metalness: 1, roughness: 0.35 } as const;

/** Deterministic random numbers, so procedural details look the same on every visit. */
export function seeded(seed: number) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

export function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

export function texture(c: HTMLCanvasElement, color = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

// ---------- laptop ----------

const C = { kw: "#c586c0", fn: "#dcdcaa", str: "#ce9178", v: "#9cdcfe", tag: "#4ec9b0", p: "#d4d4d4", cm: "#6a9955" };
const CODE: [string, string][][] = [
  [["import", C.kw], [" { Room } ", C.v], ["from", C.kw], [' "./room"', C.str], [";", C.p]],
  [],
  [["// knock knock. come in!", C.cm]],
  [["export default function ", C.kw], ["Portfolio", C.fn], ["() {", C.p]],
  [["  const ", C.kw], ["me", C.v], [" = {", C.p]],
  [["    name: ", C.v], [`"${PROFILE.name}"`, C.str], [",", C.p]],
  [["    role: ", C.v], ['"Developer"', C.str], [",", C.p]],
  [["    loves: ", C.v], ["[", C.p], ['"clean code"', C.str], [", ", C.p], ['"3D"', C.str], [", ", C.p], ['"design"', C.str], ["],", C.p]],
  [["  };", C.p]],
  [],
  [["  return ", C.kw], ["(", C.p]],
  [["    <", C.p], ["Room", C.tag], [" owner", C.v], ["={", C.p], ["me", C.v], [".", C.p], ["name", C.v], ["}>", C.p]],
  [["      <", C.p], ["Shelf", C.tag], [" diaries", C.v], ["={", C.p], ["projects", C.v], ["} />", C.p]],
  [["    </", C.p], ["Room", C.tag], [">", C.p]],
  [["  );", C.p]],
  [["}", C.p]],
];

function codeTexture() {
  const [c, ctx] = canvas(1024, 640);
  ctx.fillStyle = "#1e1e1e";
  ctx.fillRect(0, 0, 1024, 640);
  ctx.fillStyle = "#252526";
  ctx.fillRect(0, 0, 1024, 44);
  ctx.fillStyle = "#1e1e1e";
  ctx.fillRect(16, 6, 190, 38);
  ctx.font = "20px Consolas, 'Courier New', monospace";
  ctx.fillStyle = "#e8e8e8";
  ctx.fillText("portfolio.tsx", 36, 32);
  CODE.forEach((line, i) => {
    const y = 84 + i * 33;
    ctx.fillStyle = "#6e7681";
    ctx.font = "22px Consolas, 'Courier New', monospace";
    ctx.fillText(String(i + 1).padStart(2, " "), 18, y);
    let x = 72;
    for (const [text, color] of line) {
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
      x += ctx.measureText(text).width;
    }
  });
  ctx.fillStyle = "#aeafad";
  ctx.fillRect(74, 84 + 15 * 33 - 22, 3, 26);
  return texture(c);
}

/** Modern aluminium laptop, lid open, showing code. Faces +z (toward the chair). */
export function Laptop(props: GroupProps) {
  const screen = useMemo(() => codeTexture(), []);
  return (
    <group {...props}>
      <mesh position-y={0.006} castShadow receiveShadow>
        <boxGeometry args={[0.31, 0.012, 0.215]} />
        <meshStandardMaterial {...ALUMINIUM} />
      </mesh>
      <mesh position={[0, 0.0125, -0.03]}>
        <boxGeometry args={[0.27, 0.002, 0.105]} />
        <meshStandardMaterial color="#1b1c20" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.0125, 0.065]}>
        <boxGeometry args={[0.11, 0.0015, 0.07]} />
        <meshStandardMaterial color="#a9adb5" metalness={0.6} roughness={0.4} />
      </mesh>
      <group position={[0, 0.012, -0.1075]} rotation-x={-0.32}>
        <mesh position-y={0.1025} castShadow>
          <boxGeometry args={[0.31, 0.205, 0.006]} />
          <meshStandardMaterial {...ALUMINIUM} />
        </mesh>
        <mesh position={[0, 0.1025, 0.0031]}>
          <planeGeometry args={[0.302, 0.197]} />
          <meshStandardMaterial color="#050505" roughness={0.15} />
        </mesh>
        <mesh position={[0, 0.104, 0.0034]}>
          <planeGeometry args={[0.286, 0.179]} />
          <meshStandardMaterial color="#000000" emissive="#ffffff" emissiveMap={screen} emissiveIntensity={0.9} roughness={0.35} />
        </mesh>
      </group>
    </group>
  );
}

// ---------- rug, art, fluted panels ----------

function rugTexture() {
  const w = 1024;
  const h = 768;
  const [c, ctx] = canvas(w, h);
  ctx.fillStyle = "#c8bdad"; // a shade darker than it looks, so the sun patch doesn't blow it out
  ctx.fillRect(0, 0, w, h);
  const rand = seeded(11);
  for (let i = 0; i < 110000; i++) {
    ctx.fillStyle = rand() < 0.5 ? "rgba(70,60,50,0.07)" : "rgba(255,250,240,0.08)";
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }
  ctx.strokeStyle = "#5b5249";
  ctx.lineWidth = 7;
  ctx.strokeRect(56, 56, w - 112, h - 112);
  ctx.lineWidth = 2;
  ctx.strokeRect(78, 78, w - 156, h - 156);
  return texture(c);
}

/** Large, soft wool rug in warm greige with a thin dark border. */
export function Rug({ size, ...props }: { size: [number, number] } & GroupProps) {
  const pattern = useMemo(() => rugTexture(), []);
  const fabric = usePBR("quatrefoil_jacquard_fabric", 10, 8); // woven bump
  return (
    <group {...props}>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={size} />
        <meshStandardMaterial map={pattern} normalMap={fabric.normalMap} roughness={1} />
      </mesh>
    </group>
  );
}

// two colorways of the same mid-century composition
const ART = [
  { paper: "#efe7da", sun: "#c0683f", half: "#8c9a7e", block: "#2b3550", dot: "#c99a4a" },
  { paper: "#e9e4dc", sun: "#2b3550", half: "#c99a4a", block: "#b0583a", dot: "#7d8c74" },
  { paper: "#f1e9dc", sun: "#d9893f", half: "#3d5a6c", block: "#c7b299", dot: "#a23b2a" }, // sunset over the sea
];

function artTexture(variant: number) {
  const w = 900;
  const h = 1200;
  const a = ART[variant % ART.length];
  const [c, ctx] = canvas(w, h);
  ctx.fillStyle = a.paper;
  ctx.fillRect(0, 0, w, h);
  const rand = seeded(5 + variant);
  for (let i = 0; i < 40000; i++) {
    ctx.fillStyle = `rgba(90,70,50,${rand() * 0.05})`;
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }
  const circle = (x: number, y: number, r: number, color: string, from = 0, to = Math.PI * 2) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, r, from, to);
    ctx.fill();
  };
  circle(560, 470, 260, a.sun);
  circle(330, 760, 210, a.half, Math.PI, Math.PI * 2);
  ctx.fillStyle = a.block;
  ctx.fillRect(120, 760, 420, 260);
  circle(690, 860, 70, a.dot);
  ctx.strokeStyle = "#1f1f1f";
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(450, 1020, 300, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(140, 300);
  ctx.lineTo(780, 300);
  ctx.stroke();
  return texture(c);
}

/** Big abstract canvas in a thin black frame (mid-century colors). */
export function Art({ width = 0.9, height = 1.2, variant = 0, ...props }: { width?: number; height?: number; variant?: number } & GroupProps) {
  const paint = useMemo(() => artTexture(variant), [variant]);
  return (
    <group {...props}>
      <mesh castShadow>
        <boxGeometry args={[width + 0.05, height + 0.05, 0.035]} />
        <meshStandardMaterial {...blackMetal} roughness={0.6} />
      </mesh>
      <mesh position-z={0.024}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial map={paint} roughness={0.9} />
      </mesh>
    </group>
  );
}

/** One rounded flute per texture repeat: a normal map plus soft shading in the grooves. */
function fluteMaps() {
  const w = 64;
  const [n, nctx] = canvas(w, 4);
  const [a, actx] = canvas(w, 4);
  const ni = nctx.createImageData(w, 4);
  const ai = actx.createImageData(w, 4);
  for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w;
    const nx = (u - 0.5) * 1.7;
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx));
    const ao = 0.55 + 0.45 * Math.sin(Math.PI * u);
    for (let y = 0; y < 4; y++) {
      const i = (y * w + x) * 4;
      ni.data.set([(nx * 0.5 + 0.5) * 255, 128, nz * 255, 255], i);
      ai.data.set([ao * 255, ao * 255, ao * 255, 255], i);
    }
  }
  nctx.putImageData(ni, 0, 0);
  actx.putImageData(ai, 0, 0);
  return { normal: texture(n, false), ao: texture(a, false) };
}

/** Fluted (vertically slatted) walnut panel, flutes ~4 cm wide. Lies in its XY plane, facing +z. */
export function Fluted({ width, height, ...props }: { width: number; height: number } & GroupProps) {
  // the veneer turned so its grain runs up the flutes, as on a real panel (across them it broke up their highlights);
  // turned, the repeats apply along the texture's own axes: along the grain, then across
  const walnut = usePBR("black_walnut_veneer_01", height / 2, width / 1.2, Math.PI / 2);
  const maps = useMemo(() => {
    const m = fluteMaps();
    for (const t of [m.normal, m.ao]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(Math.round(width / 0.04), 1);
    }
    return m;
  }, [width]);
  return (
    <group {...props}>
      <mesh receiveShadow>
        <planeGeometry args={[width, height]} />
        {/* an even satin sheen (oiled walnut): the veneer's glossy flecks broke each flute's highlight into glints */}
        <meshStandardMaterial map={walnut.map} color={WALNUT} roughness={0.58} normalMap={maps.normal} normalScale={new THREE.Vector2(1.05, 1.05)} aoMap={maps.ao} />
      </mesh>
    </group>
  );
}

/** Thin glowing LED strip; with `on` it follows a wall switch (main or accent lights). */
export function LedStrip({ size, on, ...props }: { size: [number, number, number]; on?: "ceiling" | "pendants" } & GroupProps) {
  const mat = useRef<THREE.MeshStandardMaterial>(null!);
  useFrame((_, dt) => {
    if (!on) return;
    mat.current.emissiveIntensity = THREE.MathUtils.damp(mat.current.emissiveIntensity, ui.get().lights[on] ? 2.4 : 0, 6, dt);
  });
  return (
    <group {...props} userData={{ noMerge: true }}>
      <mesh>
        <boxGeometry args={size} />
        <meshStandardMaterial ref={mat} color="#fff3e0" emissive={LED} emissiveIntensity={2.4} />
      </mesh>
    </group>
  );
}

// ---------- furniture & lights ----------

/** Modern office chair: black leather on a polished five-star base. Faces -z. */
export function OfficeChair(props: GroupProps) {
  const leather = <meshStandardMaterial color="#1f1f22" roughness={0.45} />;
  const chrome = <meshStandardMaterial color="#c8ccd2" metalness={1} roughness={0.22} />;
  return (
    <Static>
    <group {...props}>
      <RoundedBox args={[0.5, 0.08, 0.5]} radius={0.035} position-y={0.46} castShadow receiveShadow>
        {leather}
      </RoundedBox>
      <RoundedBox args={[0.47, 0.6, 0.07]} radius={0.035} position={[0, 0.84, 0.25]} rotation-x={-0.1} castShadow>
        {leather}
      </RoundedBox>
      <mesh position-y={0.3}>
        <cylinderGeometry args={[0.025, 0.03, 0.28, 16]} />
        {chrome}
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <group key={i} rotation-y={(i / 5) * Math.PI * 2}>
          <mesh position={[0, 0.08, 0.16]} rotation-x={0.12}>
            <boxGeometry args={[0.04, 0.025, 0.33]} />
            {chrome}
          </mesh>
          <mesh position={[0, 0.03, 0.31]}>
            <sphereGeometry args={[0.028, 12, 8]} />
            <meshStandardMaterial color="#111" roughness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
    </Static>
  );
}

/** Opal glass globe pendants hanging from the ceiling (y = 3), sharing one light; on the accent-lights switch. */
export function Pendants({ at, drops }: { at: [number, number]; drops: [number, number, number][] }) {
  const glasses = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  const light = useRef<THREE.PointLight>(null!);
  useFrame((_, dt) => {
    const on = ui.get().lights.pendants;
    for (const g of glasses.current) if (g) g.emissiveIntensity = THREE.MathUtils.damp(g.emissiveIntensity, on ? 0.85 : 0, 6, dt);
    light.current.intensity = THREE.MathUtils.damp(light.current.intensity, on ? 3.2 : 0, 6, dt);
  });
  return (
    <group position={[at[0], 3, at[1]]}>
      {drops.map(([x, z, drop], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position-y={-0.01}>
            <cylinderGeometry args={[0.05, 0.05, 0.02, 20]} />
            <meshStandardMaterial {...brass} />
          </mesh>
          <mesh position-y={-drop / 2}>
            <cylinderGeometry args={[0.004, 0.004, drop, 6]} />
            <meshStandardMaterial {...blackMetal} />
          </mesh>
          <mesh position-y={-drop - 0.11}>
            <sphereGeometry args={[0.12, 32, 20]} />
            <meshStandardMaterial ref={(m) => void (glasses.current[i] = m)} color="#fff8ee" emissive="#ffe2bd" emissiveIntensity={0.85} roughness={0.4} />
          </mesh>
        </group>
      ))}
      <pointLight ref={light} position={[0, -1.1, 0]} intensity={3.2} distance={7} color="#ffdcb0" />
    </group>
  );
}

/** Brass desk lamp with a linen drum shade. Click to switch it. */
export function TableLamp(props: GroupProps) {
  const on = useUI((s) => s.lights.lamp);
  return (
    <Interactive
      {...props}
      label={on ? "Desk lamp · click to switch off" : "Desk lamp · click to switch on"}
      onSelect={() => {
        const { lights } = ui.get();
        ui.set({ lights: { ...lights, lamp: !lights.lamp } });
        sound.click();
      }}
    >
      <mesh position-y={0.01} castShadow>
        <cylinderGeometry args={[0.07, 0.075, 0.02, 32]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      <mesh position-y={0.18}>
        <cylinderGeometry args={[0.008, 0.008, 0.34, 12]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      <mesh position-y={0.4}>
        <cylinderGeometry args={[0.11, 0.14, 0.17, 40, 1, true]} />
        <meshStandardMaterial color="#efe6d6" emissive={LED} emissiveIntensity={on ? 1.1 : 0} side={THREE.DoubleSide} roughness={1} />
      </mesh>
      <pointLight position-y={0.36} intensity={on ? 2.2 : 0} distance={3.2} color="#ffd29a" />
    </Interactive>
  );
}

/** Walnut record player; click to play or stop the music (switches sound on if needed). */
export function Turntable(props: GroupProps) {
  const playing = useUI((s) => s.music);
  const record = useRef<THREE.Group>(null!);
  useFrame((_, dt) => {
    if (ui.get().music) record.current.rotation.y -= dt * 3.5;
  });
  const walnut = usePBR("black_walnut_veneer_01", 0.6, 0.4);
  return (
    <Interactive
      {...props}
      label={playing ? "Record player · click to stop the music" : "Record player · click to play music"}
      onSelect={() => {
        if (!ui.get().sound) {
          sound.enable();
          ui.set({ sound: true });
        }
        const next = !ui.get().music;
        ui.set({ music: next });
        sound.setMusic(next);
        sound.click();
      }}
    >
      <mesh position-y={0.04} castShadow>
        <boxGeometry args={[0.45, 0.08, 0.35]} />
        <meshStandardMaterial {...walnut} color={WALNUT} />
      </mesh>
      <mesh position={[-0.05, 0.088, 0]}>
        <cylinderGeometry args={[0.15, 0.15, 0.015, 48]} />
        <meshStandardMaterial {...ALUMINIUM} />
      </mesh>
      <group ref={record} position={[-0.05, 0.098, 0]}>
        <mesh>
          <cylinderGeometry args={[0.148, 0.148, 0.004, 48]} />
          <meshStandardMaterial color="#0d0d0f" roughness={0.25} />
        </mesh>
        <mesh position-y={0.0025}>
          <cylinderGeometry args={[0.05, 0.05, 0.002, 32]} />
          <meshStandardMaterial color="#c0683f" roughness={0.8} />
        </mesh>
        <mesh position={[0.02, 0.0036, 0]}>
          <boxGeometry args={[0.03, 0.001, 0.008]} />
          <meshStandardMaterial color="#efe7da" />
        </mesh>
      </group>
      <group position={[0.16, 0.095, -0.12]} rotation-y={playing ? 0.55 : 0.15}>
        <mesh position={[0, 0.015, 0.1]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.004, 0.004, 0.22, 8]} />
          <meshStandardMaterial {...ALUMINIUM} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.018, 0.018, 0.03, 16]} />
          <meshStandardMaterial {...blackMetal} />
        </mesh>
      </group>
      <mesh position={[0.18, 0.082, 0.15]}>
        <sphereGeometry args={[0.006, 10, 8]} />
        <meshStandardMaterial color="#111" emissive={playing ? "#7dff9a" : "#000000"} emissiveIntensity={2} />
      </mesh>
    </Interactive>
  );
}

/** Ceramic coffee mug (pick it up: wrap it in Inspectable). */
export function Mug(props: GroupProps) {
  return (
    <group {...props}>
      <mesh position-y={0.045} castShadow>
        <cylinderGeometry args={[0.04, 0.037, 0.09, 32, 1, true]} />
        <meshStandardMaterial color="#f1ede6" roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={0.002}>
        <cylinderGeometry args={[0.037, 0.037, 0.004, 32]} />
        <meshStandardMaterial color="#f1ede6" roughness={0.35} />
      </mesh>
      <mesh position-y={0.075}>
        <circleGeometry args={[0.038, 32]} />
        <meshStandardMaterial color="#3b2416" roughness={0.15} />
      </mesh>
      <mesh position={[0.046, 0.048, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.022, 0.006, 10, 24]} />
        <meshStandardMaterial color="#f1ede6" roughness={0.35} />
      </mesh>
    </group>
  );
}

// ---------- books ----------

const TITLES = [
  "Clean Code",
  "The Pragmatic Programmer",
  "Refactoring",
  "Eloquent JavaScript",
  "Design Patterns",
  "You Don't Know JS",
  "Don't Make Me Think",
  "The Design of Everyday Things",
  "Designing Data-Intensive Applications",
  "Code Complete",
  "Grokking Algorithms",
  "Atomic Habits",
  "Deep Work",
  "Show Your Work!",
  "Steal Like an Artist",
  "Thinking, Fast and Slow",
];
const BOOK_COLORS = ["#e8e1d3", "#1f1f22", "#b0583a", "#7d8c74", "#2a3550", "#c9a25c", "#d6cdbf", "#8a3b33", "#ece6da", "#3d4a3a", "#5b6b7a"];

type BookRow = { y: number; z0: number; z1: number };
const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _rq = new THREE.Quaternion();

/**
 * Modern hardcovers along shelf rows (spines face +x, the room), drawn as one instanced mesh.
 * Hover shows the title; click slides the book out and back.
 */
export function Books({ rows, seed = 3 }: { rows: BookRow[]; seed?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null!);
  const books = useMemo(() => {
    const rand = seeded(seed);
    const out: { pos: THREE.Vector3; size: THREE.Vector3; color: string; title: string }[] = [];
    for (const { y, z0, z1 } of rows) {
      let z = z0;
      while (z - 0.06 > z1) {
        const t = 0.022 + rand() * 0.03;
        const h = 0.19 + rand() * 0.09;
        const d = 0.15 + rand() * 0.05;
        out.push({
          pos: new THREE.Vector3(0.19 - d / 2, y + h / 2, z - t / 2),
          size: new THREE.Vector3(d, h, t),
          color: BOOK_COLORS[Math.floor(rand() * BOOK_COLORS.length)],
          title: TITLES[Math.floor(rand() * TITLES.length)],
        });
        z -= t + 0.002;
        if (rand() < 0.08) z -= 0.05; // a little gap now and then
      }
    }
    return out;
  }, [rows, seed]);
  const slides = useRef(new Map<number, number>()); // book index → time the slide started

  const place = (i: number, out: number) => {
    const b = books[i];
    _m.compose(_p.copy(b.pos).setX(b.pos.x + out), _rq.identity(), _s.copy(b.size));
    mesh.current.setMatrixAt(i, _m);
  };

  useFrame(() => {
    if (!mesh.current) return;
    if (!mesh.current.userData.ready) {
      books.forEach((b, i) => {
        place(i, 0);
        mesh.current.setColorAt(i, new THREE.Color(b.color));
      });
      mesh.current.instanceMatrix.needsUpdate = true;
      if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
      mesh.current.computeBoundingSphere();
      mesh.current.userData.ready = true;
    }
    if (!slides.current.size) return;
    const now = performance.now();
    for (const [i, start] of slides.current) {
      const t = (now - start) / 1400;
      place(i, t >= 1 ? 0 : Math.sin(Math.PI * Math.min(1, t)) * 0.08);
      if (t >= 1) slides.current.delete(i);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh
      ref={mesh}
      args={[undefined, undefined, books.length]}
      castShadow={false}
      receiveShadow
      onPointerMove={(e) => {
        e.stopPropagation();
        if (e.instanceId === undefined) return;
        const title = `“${books[e.instanceId].title}” · click to pull it out`;
        if (ui.get().hover !== title) ui.set({ hover: title });
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        ui.set({ hover: null });
        document.body.style.cursor = "";
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.delta > 6 || e.instanceId === undefined || ui.get().inspect) return;
        slides.current.set(e.instanceId, performance.now());
        sound.flip();
      }}
    >
      <boxGeometry />
      <meshStandardMaterial roughness={0.7} />
    </instancedMesh>
  );
}

// ---------- window wall ----------

/** How far open the curtains are right now (0 closed … 1 open). The daylight in the room follows it. */
export const curtain = { open: 1, from: 1, to: 1, start: 0, ms: 1 };
const CURTAIN_MS = 2600; // a full open or close: a slow, motorised glide
const glide = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2); // eases out of rest and into it

/** Pleated sheer curtain: a plane with gentle folds. */
function useDrape(width: number, height: number) {
  return useMemo(() => {
    const g = new THREE.PlaneGeometry(width, height, 80, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / width) * Math.PI * 14) * 0.03);
    g.computeVertexNormals();
    return g;
  }, [width, height]);
}

/**
 * Floor-to-ceiling glass in the wall at x, from z0 to z1 (z0 > z1), with slim black frames
 * and sheer linen curtains that open and close on click. The sea outside is BeachView (Outside.tsx).
 */
export function GlassWall({ x, z0, z1, height = 3 }: { x: number; z0: number; z1: number; height?: number }) {
  const open = useUI((s) => s.curtains);
  const fabric = usePBR("quatrefoil_jacquard_fabric", 4, 6);
  const drape = useDrape(1.0, height - 0.12);
  const left = useRef<THREE.Group>(null!);
  const right = useRef<THREE.Group>(null!);
  const width = z0 - z1;
  const mid = (z0 + z1) / 2;
  useFrame(() => {
    // they glide along the track: easing out of rest and into it, taking as long as the distance needs
    // (open: gathered at the ends; closed: each covers half of the glass)
    const c = curtain;
    const to = ui.get().curtains ? 1 : 0;
    const now = performance.now();
    if (to !== c.to) [c.from, c.to, c.start, c.ms] = [c.open, to, now, CURTAIN_MS * Math.max(0.3, Math.abs(to - c.open))];
    const k = Math.min(1, (now - c.start) / c.ms);
    c.open = c.from + (c.to - c.from) * glide(k);
    if (k < 1) motion.until = Math.max(motion.until, now + 100);
    const span = THREE.MathUtils.lerp(width / 2 + 0.1, 0.55, c.open);
    for (const [g, end, dir] of [
      [left.current, z0, -1],
      [right.current, z1, 1],
    ] as const) {
      g.scale.x = span;
      g.position.z = end + (dir * span) / 2;
    }
  });
  const mullions = Math.max(2, Math.round(width / 1.15));
  const sheer = <meshStandardMaterial color="#f4efe6" normalMap={fabric.normalMap} transparent opacity={0.8} roughness={1} side={THREE.DoubleSide} />;
  return (
    <group>
      {Array.from({ length: mullions + 1 }, (_, i) => (
        <mesh key={i} position={[x, height / 2, z0 - (i / mullions) * width]} castShadow>
          <boxGeometry args={[0.06, height, 0.04]} />
          <meshStandardMaterial {...blackMetal} />
        </mesh>
      ))}
      {[0.03, height - 0.03].map((y) => (
        <mesh key={y} position={[x, y, mid]} castShadow>
          <boxGeometry args={[0.07, 0.06, width]} />
          <meshStandardMaterial {...blackMetal} />
        </mesh>
      ))}
      <mesh position={[x + 0.01, height / 2, mid]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[width, height]} />
        {/* a little rough, so the room's lamps reflect as soft glints instead of extra suns over the sea */}
        <meshStandardMaterial color="#b9c7d8" transparent opacity={0.08} roughness={0.25} depthWrite={false} />
      </mesh>
      <Interactive
        name="curtains"
        label={open ? "Curtains · click to close" : "Curtains · click to open"}
        onSelect={() => {
          ui.set({ curtains: !ui.get().curtains });
          sound.curtain();
        }}
        pop={1.0}
      >
        {/* turned to face the room, so each group's x (its width) runs along the wall */}
        <group ref={left} position={[x - 0.16, height / 2 - 0.02, z0]} rotation-y={-Math.PI / 2} scale-x={0.55}>
          <mesh geometry={drape}>{sheer}</mesh>
        </group>
        <group ref={right} position={[x - 0.16, height / 2 - 0.02, z1]} rotation-y={-Math.PI / 2} scale-x={0.55}>
          <mesh geometry={drape}>{sheer}</mesh>
        </group>
      </Interactive>
      <mesh position={[x - 0.16, height - 0.06, mid]}>
        <boxGeometry args={[0.03, 0.03, width + 0.3]} />
        <meshStandardMaterial {...blackMetal} />
      </mesh>
      {/* soft daylight pouring in through the glass */}
      <WindowLight x={x} z={mid} width={width} height={height} />
    </group>
  );
}

/**
 * Soft daylight spilling in through the glass. (A wide spotlight from just outside: an area light looked
 * the same here but cost several times more for every pixel on laptop graphics.)
 */
function WindowLight({ x, z, height }: { x: number; z: number; width: number; height: number }) {
  const ref = useRef<THREE.SpotLight>(null!);
  const target = useMemo(() => new THREE.Object3D(), []);
  useFrame(() => void (ref.current.intensity = 4 + 41 * curtain.open)); // the sheers soften the daylight as they close
  return (
    <>
      <primitive object={target} position={[x - 3, 0.6, z]} />
      <spotLight ref={ref} position={[x + 1.5, height * 0.75, z]} target={target} angle={1.1} penumbra={1} decay={2} intensity={45} color="#ffd8b0" />
    </>
  );
}
