"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type Ref } from "react";
import * as THREE from "three";
import { PROFILE } from "@/lib/content";
import { sound } from "@/lib/sound";
import { T, live, range, smooth } from "@/lib/story";
import { ui, useUI } from "@/lib/ui";
import { Art, Fluted, LedStrip, canvas, seeded, texture } from "./Details";
import { Interactive } from "./Interactive";
import { CEILING, LED, Label, MODELS, Model, Static, WALNUT, blackMetal, brass, hallHidden, motion, useCull, usePBR } from "./kit";

// The corridor outside Umaid's door (z 0..5, x -1.5..1.5, ceiling 2.6): a penthouse entrance in marble, walnut and
// brass. The door is in the front wall (z = 0, opening x -0.5..0.5, y 0..2.1). A phone held upright sees little more
// than the door wall, the floor in front of it and the ceiling, so that's where most of the detail is.

type GroupProps = ThreeElements["group"];
const H = 2.6;
const BRONZE = { color: "#2b241f", metalness: 0.65, roughness: 0.42 } as const; // the door's surround

export default function Hallway() {
  const stone = usePBR("marble_01", 1.5, 2.5);
  const darkStone = usePBR("marble_01", 0.08, 2.5);
  const plaster = usePBR("plastered_wall_04", 2.5, 1.3);
  const wash = useMemo(() => washTexture(), []);
  const root = useRef<THREE.Group>(null);
  const aim = useMemo(() => new THREE.Object3D(), []);
  useCull(root, hallHidden);

  return (
    <group ref={root}>
      <Static>
      {/* marble floor, bordered in dark marble with a brass line along each wall */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 2.5]} receiveShadow>
        <planeGeometry args={[3, 5]} />
        <meshStandardMaterial {...stone} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh rotation-x={-Math.PI / 2} position={[side * 1.42, 0.005, 2.5]} receiveShadow>
            <planeGeometry args={[0.16, 5]} />
            <meshStandardMaterial {...darkStone} color="#5a524a" />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position={[side * 1.336, 0.006, 2.5]}>
            <planeGeometry args={[0.008, 5]} />
            <meshStandardMaterial {...brass} />
          </mesh>
        </group>
      ))}
      {/* dark marble threshold under the door, and a runner leading up to it */}
      <mesh position={[0, 0.006, 0.03]} receiveShadow>
        <boxGeometry args={[1.1, 0.012, 0.14]} />
        <meshStandardMaterial color="#2f2a25" roughness={0.25} />
      </mesh>
      <Runner position={[0, 0.006, 2.45]} />

      {/* ceiling: a recessed middle between two dropped soffits, washed by hidden LED coves, with trimmed downlights */}
      <mesh rotation-x={Math.PI / 2} position={[0, H, 2.5]}>
        <planeGeometry args={[3, 5]} />
        <meshStandardMaterial {...CEILING} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * 1.33, H - 0.08, 2.5]}>
            <boxGeometry args={[0.34, 0.16, 5]} />
            <meshStandardMaterial {...CEILING} />
          </mesh>
          <LedStrip size={[0.012, 0.012, 5]} position={[side * 1.155, H - 0.008, 2.5]} />
          {/* the cove's glow across the ceiling, brightest by the soffit */}
          <mesh position={[side * 0.58, H - 0.006, 2.5]} rotation={[Math.PI / 2, 0, side === 1 ? Math.PI : 0]}>
            <planeGeometry args={[1.16, 5]} />
            <meshBasicMaterial map={wash} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      ))}
      {[0.9, 2.3, 3.7].map((z) => (
        <group key={z} position={[0, H - 0.006, z]} rotation-x={Math.PI / 2}>
          <mesh>
            <circleGeometry args={[0.045, 24]} />
            <meshStandardMaterial color="#ffffff" emissive="#fff0dc" emissiveIntensity={2.5} side={THREE.DoubleSide} />
          </mesh>
          <mesh>
            <ringGeometry args={[0.045, 0.062, 32]} />
            <meshStandardMaterial {...brass} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}

      {/* side walls: plaster over a painted skirting */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.5, 0, 2.5]} rotation-y={(-side * Math.PI) / 2}>
          <mesh position-y={H / 2} receiveShadow>
            <planeGeometry args={[5, H]} />
            <meshStandardMaterial {...plaster} color="#fbf6ee" />
          </mesh>
          <mesh position={[0, 0.06, 0.008]}>
            <boxGeometry args={[5, 0.12, 0.016]} />
            <meshStandardMaterial color="#e7e0d5" roughness={0.6} />
          </mesh>
        </group>
      ))}

      {/* far end of the corridor: the penthouse lift (seen when you look back through the open door) */}
      <mesh position={[0, H / 2, 5]} rotation-y={Math.PI}>
        <planeGeometry args={[3, H]} />
        <meshStandardMaterial {...plaster} color="#fbf6ee" />
      </mesh>
      <Elevator position={[0, 0, 4.99]} rotation-y={Math.PI} />

      {/* door wall: floor-to-ceiling fluted walnut washed by a hidden LED strip, his name in brass over the door */}
      <Fluted width={0.95} height={H} position={[-1.025, H / 2, 0.052]} />
      <Fluted width={0.95} height={H} position={[1.025, H / 2, 0.052]} />
      <Fluted width={1.1} height={H - 2.15} position={[0, (H + 2.15) / 2, 0.052]} />
      <LedStrip size={[3, 0.012, 0.02]} position={[0, H - 0.03, 0.08]} />
      <Casing />
      <NameSign position={[0, 2.37, 0.066]} />
      {/* either side of the door: a wall light over the penthouse plate, and over his name plate and the bell */}
      <WallLight position={[-0.95, 1.95, 0.052]} />
      <WallLight position={[0.95, 1.95, 0.052]} />
      <Plaque width={0.17} height={0.17} lines={PH_PLATE} position={[-0.95, 1.5, 0.052]} />
      <Plaque width={0.34} height={0.2} lines={NAME_PLATE} rule={0.56} position={[0.95, 1.5, 0.052]} />
      <Doorbell position={[0.95, 1.2, 0.066]} />
      <Model url={MODELS.plant} position={[-1.12, 0, 0.42]} rotation-y={2.2} scale={0.95} />
      <Model url={MODELS.plant} position={[1.12, 0, 0.42]} scale={0.95} />

      {/* left wall: console with a letter board, flowers and a round mirror */}
      <Console position={[-1.33, 0, 1.35]} />
      {/* right wall: bench with a cushion and a framed print */}
      <Bench position={[1.3, 0, 1.55]} />
      <Art variant={1} width={0.6} height={0.8} position={[1.48, 1.55, 1.55]} rotation-y={-Math.PI / 2} />
      <Sconce position={[-1.47, 1.95, 2.85]} rotation-y={Math.PI / 2} />
      <Sconce position={[1.47, 1.95, 2.85]} rotation-y={-Math.PI / 2} />
      </Static>

      {/* one recessed spot over the approach: it lights the door, the walls and the floor but not the ceiling right
          above it (a bare bulb there blew the ceiling out). Every extra light costs every pixel of the room too. */}
      <primitive object={aim} position={[0, 0, 1]} />
      <spotLight position={[0, H - 0.04, 1.6]} target={aim} angle={1.2} penumbra={1} decay={2} distance={6.5} intensity={13} color="#ffdfbd" />
      <Door />
    </group>
  );
}

// ---------- plates and signs ----------

type Line = { text: string; size: number; y: number; weight?: string; spacing?: number }; // size and y: fractions of the plate's height
const PH_PLATE: Line[] = [
  { text: "PH", size: 0.4, y: 0.45, weight: "400", spacing: 0.08 },
  { text: "PENTHOUSE", size: 0.085, y: 0.76, spacing: 0.32 },
];
const NAME_PLATE: Line[] = [
  { text: PROFILE.name.toUpperCase(), size: 0.19, y: 0.38, spacing: 0.14 },
  { text: `${PROFILE.role.toUpperCase()} DEVELOPER`, size: 0.085, y: 0.73, spacing: 0.3 },
];
const DOOR_PLATE: Line[] = [{ text: `${PROFILE.firstName.toUpperCase()}'S ROOM`, size: 0.42, y: 0.53, spacing: 0.2 }];

/** Letter-spaced text centered on cx (canvas letterSpacing isn't everywhere yet). */
function spaced(x: CanvasRenderingContext2D, text: string, cx: number, y: number, size: number, weight: string, spacing: number) {
  x.font = `${weight} ${size}px Georgia, "Times New Roman", serif`;
  x.textBaseline = "middle";
  x.textAlign = "left";
  const chars = [...text];
  const widths = chars.map((ch) => x.measureText(ch).width);
  const gap = spacing * size;
  let at = cx - (widths.reduce((a, b) => a + b, 0) + gap * (chars.length - 1)) / 2;
  chars.forEach((ch, i) => {
    x.fillText(ch, at, y);
    at += widths[i] + gap;
  });
}

/** Brushed brass with a border and lettering engraved into it: each cut dark, with a lit lower lip. */
function plaqueTexture(width: number, height: number, lines: Line[], rule?: number) {
  const w = 1024;
  const h = Math.round((w * height) / width);
  const [c, x] = canvas(w, h);
  const g = x.createLinearGradient(0, 0, w * 0.3, h);
  g.addColorStop(0, "#ecc982");
  g.addColorStop(0.55, "#c9a058");
  g.addColorStop(1, "#ad8443");
  x.fillStyle = g;
  x.fillRect(0, 0, w, h);
  const rand = seeded(17);
  for (let i = 0; i < (w * h) / 220; i++) {
    x.fillStyle = rand() < 0.5 ? `rgba(255,244,214,${rand() * 0.14})` : `rgba(90,62,24,${rand() * 0.12})`;
    x.fillRect(rand() * w - 60, rand() * h, 40 + rand() * 260, 1); // brushing marks
  }
  const engrave = (draw: () => void) => {
    x.save();
    x.translate(1.5, 2.5);
    x.fillStyle = x.strokeStyle = "rgba(255,240,205,0.6)";
    draw();
    x.restore();
    x.fillStyle = x.strokeStyle = "#3a2911";
    draw();
  };
  const inset = Math.round(h * 0.075);
  x.lineWidth = Math.max(3, h * 0.012);
  engrave(() => x.strokeRect(inset, inset, w - 2 * inset, h - 2 * inset));
  for (const l of lines) engrave(() => spaced(x, l.text, w / 2, l.y * h, l.size * h, l.weight ?? "500", l.spacing ?? 0.12));
  if (rule !== undefined) {
    const y = rule * h;
    const d = h * 0.022;
    x.lineWidth = Math.max(2, h * 0.008);
    engrave(() => {
      x.beginPath();
      x.moveTo(w * 0.3, y);
      x.lineTo(w / 2 - 2.5 * d, y);
      x.moveTo(w / 2 + 2.5 * d, y);
      x.lineTo(w * 0.7, y);
      x.stroke();
      x.beginPath();
      x.moveTo(w / 2, y - d);
      x.lineTo(w / 2 + d, y);
      x.lineTo(w / 2, y + d);
      x.lineTo(w / 2 - d, y);
      x.fill();
    });
  }
  return texture(c);
}

/** An engraved brushed-brass plate standing off the wall on four screws, over a dark shadow gap. Faces +z. */
function Plaque({ width, height, lines, rule, screws = true, ...props }: { width: number; height: number; lines: Line[]; rule?: number; screws?: boolean } & GroupProps) {
  // one texture per plate; `lines` are module constants, so this runs once
  const faces = useMemo(() => {
    const edge = new THREE.MeshStandardMaterial({ ...brass, roughness: 0.38 });
    const front = new THREE.MeshStandardMaterial({ map: plaqueTexture(width, height, lines, rule), metalness: 0.85, roughness: 0.32 });
    return [edge, edge, edge, edge, front, edge]; // the box's +z side carries the engraving
  }, [width, height, lines, rule]);
  useEffect(
    () => () => {
      faces[4].map?.dispose();
      faces[4].dispose();
      faces[0].dispose();
    },
    [faces],
  );
  const [sx, sy] = [width / 2 - 0.016, height / 2 - 0.016];
  return (
    <group {...props}>
      <mesh position-z={0.004}>
        <boxGeometry args={[width - 0.012, height - 0.012, 0.008]} />
        <meshStandardMaterial color="#120e0a" roughness={0.85} />
      </mesh>
      <mesh position-z={0.0105} material={faces}>
        <boxGeometry args={[width, height, 0.005]} />
      </mesh>
      {screws &&
        [
          [-sx, sy],
          [sx, sy],
          [-sx, -sy],
          [sx, -sy],
        ].map(([x, y]) => (
          <mesh key={`${x},${y}`} position={[x, y, 0.0145]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.0052, 0.0058, 0.003, 16]} />
            <meshStandardMaterial {...brass} roughness={0.22} />
          </mesh>
        ))}
    </group>
  );
}

/** "UMAID HAMID" above the door in brushed brass letters that stand off the walnut: the face, two darker layers
 * behind it for the letters' depth (seen from below), and their soft shadow on the wood. "DEVELOPER" underneath. */
function NameSign(props: GroupProps) {
  const name = PROFILE.name.toUpperCase();
  return (
    <group {...props}>
      <Label position={[0.005, -0.009, -0.007]} fontSize={0.1} color="#120c07" letterSpacing={0.2} fillOpacity={0.45}>
        {name}
      </Label>
      {[2, 1].map((i) => (
        <Label key={i} position={[0, -0.0011 * i, -0.0018 * i]} fontSize={0.1} letterSpacing={0.2}>
          {name}
          <meshStandardMaterial color="#7d5c28" metalness={0.9} roughness={0.45} />
        </Label>
      ))}
      <Label fontSize={0.1} letterSpacing={0.2}>
        {name}
        <meshStandardMaterial color="#e4bf74" metalness={0.9} roughness={0.28} />
      </Label>
      <Label position={[0, -0.1, 0]} fontSize={0.028} letterSpacing={0.6}>
        {`${PROFILE.role.toUpperCase()} DEVELOPER`}
        <meshStandardMaterial color="#dcc08a" metalness={0.85} roughness={0.35} />
      </Label>
    </group>
  );
}

/** The door's surround on the hallway side: dark bronze, with a fine brass bead along the opening. */
function Casing() {
  return (
    <group position-z={0.066}>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.545, 1.085, 0]}>
            <boxGeometry args={[0.09, 2.17, 0.03]} />
            <meshStandardMaterial {...BRONZE} />
          </mesh>
          <mesh position={[s * 0.503, 1.07, 0.017]}>
            <boxGeometry args={[0.006, 2.14, 0.006]} />
            <meshStandardMaterial {...brass} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 2.145, 0]}>
        <boxGeometry args={[1.18, 0.09, 0.03]} />
        <meshStandardMaterial {...BRONZE} />
      </mesh>
      <mesh position={[0, 2.103, 0.017]}>
        <boxGeometry args={[1.012, 0.006, 0.006]} />
        <meshStandardMaterial {...brass} />
      </mesh>
    </group>
  );
}

// ---------- light ----------

/** Warm light pooled around a wall light, painted onto the wall (no extra lamp to compute). */
function glowTexture() {
  const [c, x] = canvas(128, 128);
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,206,150,0.6)");
  g.addColorStop(0.35, "rgba(255,190,130,0.22)");
  g.addColorStop(1, "rgba(255,180,120,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return texture(c);
}

/** An LED cove's wash across the ceiling, bright at the cove and fading out. */
function washTexture() {
  const [c, x] = canvas(256, 4);
  const g = x.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, "rgba(255,214,160,0.62)");
  g.addColorStop(0.25, "rgba(255,214,160,0.3)");
  g.addColorStop(1, "rgba(255,214,160,0.06)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 4);
  return texture(c);
}

/** Brass wall light with a glowing opal-glass tube, and the glow it throws on the walnut around it. Faces +z. */
function WallLight(props: GroupProps) {
  const halo = useMemo(() => glowTexture(), []);
  return (
    <group {...props}>
      <mesh position-z={0.006}>
        <boxGeometry args={[0.07, 0.3, 0.012]} />
        <meshStandardMaterial {...brass} roughness={0.35} />
      </mesh>
      <mesh position-z={0.038} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.008, 0.008, 0.055, 12]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      <mesh position-z={0.075}>
        <cylinderGeometry args={[0.031, 0.031, 0.25, 24]} />
        <meshStandardMaterial color="#fff6e8" emissive="#ffd7a3" emissiveIntensity={2.2} roughness={0.4} />
      </mesh>
      {[0.13, -0.13].map((y) => (
        <mesh key={y} position={[0, y, 0.075]}>
          <cylinderGeometry args={[0.035, 0.035, 0.014, 24]} />
          <meshStandardMaterial {...brass} roughness={0.25} />
        </mesh>
      ))}
      <mesh position-z={0.012}>
        <planeGeometry args={[0.95, 1.15]} />
        <meshBasicMaterial map={halo} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

// ---------- floor ----------

/** Wool runner in warm taupe: a deep brown border, a brass line, a quiet lattice, his monogram by the door. */
function runnerTexture() {
  const w = 512;
  const h = 2304;
  const [c, x] = canvas(w, h);
  x.fillStyle = "#9a8670";
  x.fillRect(0, 0, w, h);
  const rand = seeded(29);
  for (let i = 0; i < 90000; i++) {
    x.fillStyle = rand() < 0.5 ? "rgba(255,248,235,0.06)" : "rgba(40,28,18,0.08)";
    x.fillRect(rand() * w, rand() * h, 2, 2);
  }
  x.save();
  x.beginPath();
  x.rect(84, 84, w - 168, h - 168);
  x.clip();
  x.strokeStyle = "rgba(60,44,30,0.16)";
  x.lineWidth = 3;
  for (let k = -h; k < w + h; k += 64)
    for (const dir of [1, -1]) {
      x.beginPath();
      x.moveTo(k, 0);
      x.lineTo(k + dir * h, h);
      x.stroke();
    }
  x.restore();
  x.lineWidth = 30;
  x.strokeStyle = "#4b3a2c";
  x.strokeRect(41, 41, w - 82, h - 82);
  x.lineWidth = 4;
  x.strokeStyle = "#c9a45e";
  x.strokeRect(70, 70, w - 140, h - 140);
  // monogram near the door end (the top of the texture lies toward the door)
  const [mx, my] = [w / 2, 250];
  x.fillStyle = "#4b3a2c";
  x.beginPath();
  x.arc(mx, my, 118, 0, Math.PI * 2);
  x.fill();
  x.lineWidth = 5;
  x.strokeStyle = "#c9a45e";
  x.beginPath();
  x.arc(mx, my, 104, 0, Math.PI * 2);
  x.stroke();
  x.fillStyle = "#e9dcc2";
  spaced(x, PROFILE.name.split(" ").map((word) => word[0]).join(""), mx, my + 4, 96, "400", 0.06);
  return texture(c);
}

/** The runner down the corridor to the door, ~6 mm thick. */
function Runner(props: GroupProps) {
  const pattern = useMemo(() => runnerTexture(), []);
  const fabric = usePBR("quatrefoil_jacquard_fabric", 4, 18); // woven bump
  return (
    <group {...props}>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[0.96, 4.3]} />
        <meshStandardMaterial map={pattern} normalMap={fabric.normalMap} roughness={1} />
      </mesh>
    </group>
  );
}

// ---------- furniture ----------

/** Brushed-steel lift doors with a floor display and a call button. Faces +z. */
function Elevator(props: GroupProps) {
  const steel = { color: "#c9c9cc", metalness: 1, roughness: 0.3 };
  return (
    <group {...props}>
      <mesh position={[0, 1.15, 0.01]}>
        <boxGeometry args={[1.25, 2.3, 0.02]} />
        <meshStandardMaterial color="#3a3a3c" metalness={0.9} roughness={0.35} />
      </mesh>
      {[-0.27, 0.27].map((x) => (
        <mesh key={x} position={[x, 1.07, 0.025]}>
          <boxGeometry args={[0.535, 2.12, 0.02]} />
          <meshStandardMaterial {...steel} />
        </mesh>
      ))}
      <mesh position={[0, 2.42, 0.012]}>
        <boxGeometry args={[0.3, 0.1, 0.01]} />
        <meshStandardMaterial color="#0c0c0d" roughness={0.3} />
      </mesh>
      <Label position={[0, 2.42, 0.019]} fontSize={0.06} color="#ffb347">
        PH
      </Label>
      <mesh position={[0.82, 1.15, 0.008]}>
        <boxGeometry args={[0.08, 0.16, 0.012]} />
        <meshStandardMaterial {...steel} />
      </mesh>
      <mesh position={[0.82, 1.15, 0.0145]}>
        <circleGeometry args={[0.018, 20]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffb347" emissiveIntensity={2} />
      </mesh>
    </group>
  );
}

/** Doorbell with a glowing ring: rings a chime, and someone answers from inside. */
function Doorbell(props: GroupProps) {
  const ring = useRef<THREE.MeshStandardMaterial>(null!);
  const at = useRef(-1e9);
  useFrame(() => {
    const t = (performance.now() - at.current) / 1000;
    ring.current.emissiveIntensity = 1.2 + (t < 1.5 ? Math.sin(t * 12) * 1.2 : 0);
  });
  return (
    <group {...props}>
      <Interactive
        name="doorbell"
        label="Doorbell · ring it"
        pop={1.08}
        onSelect={() => {
          at.current = performance.now();
          sound.doorbell();
          ui.set({ say: { who: "From inside", text: "Coming! It's open, come on in.", at: performance.now() + 900 } });
        }}
      >
        <mesh>
          <boxGeometry args={[0.065, 0.11, 0.012]} />
          <meshStandardMaterial {...blackMetal} roughness={0.3} />
        </mesh>
        <mesh position-z={0.009} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.014, 0.014, 0.01, 24]} />
          <meshStandardMaterial {...brass} />
        </mesh>
        <mesh position-z={0.009}>
          <torusGeometry args={[0.019, 0.0025, 8, 32]} />
          <meshStandardMaterial ref={ring} color="#222" emissive={LED} emissiveIntensity={1.2} />
        </mesh>
      </Interactive>
    </group>
  );
}

function Console(props: GroupProps) {
  const walnut = usePBR("black_walnut_veneer_01", 0.3, 1.1);
  return (
    <group {...props}>
      <mesh position-y={0.82} castShadow receiveShadow>
        <boxGeometry args={[0.3, 0.035, 1.1]} />
        <meshStandardMaterial {...walnut} color={WALNUT} />
      </mesh>
      {[-0.52, 0.52].map((z) => (
        <group key={z} position-z={z}>
          {[-0.12, 0.12].map((x) => (
            <mesh key={x} position={[x, 0.4, 0]} castShadow>
              <boxGeometry args={[0.02, 0.8, 0.02]} />
              <meshStandardMaterial {...blackMetal} />
            </mesh>
          ))}
          <mesh position-y={0.06}>
            <boxGeometry args={[0.26, 0.02, 0.02]} />
            <meshStandardMaterial {...blackMetal} />
          </mesh>
        </group>
      ))}
      <LetterBoard position={[-0.06, 0.84, 0.22]} />
      <Flowers position={[0, 0.84, -0.32]} />
      {/* books and a brass key bowl */}
      {[
        [0.022, "#2a3550"],
        [0.018, "#b0583a"],
        [0.026, "#e8e1d3"],
      ].map(([h, c], i) => (
        <mesh key={i} position={[0.02, 0.84 + 0.012 + i * 0.024, -0.02]} rotation-y={i * 0.12} castShadow>
          <boxGeometry args={[0.16, h as number, 0.22]} />
          <meshStandardMaterial color={c as string} roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0.03, 0.86, 0.48]} scale={[1, 0.35, 1]}>
        <sphereGeometry args={[0.07, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshStandardMaterial {...brass} side={THREE.DoubleSide} />
      </mesh>
      {/* round mirror above */}
      <group position={[-0.145, 1.62, 0]} rotation-y={Math.PI / 2}>
        <mesh>
          <torusGeometry args={[0.35, 0.018, 12, 64]} />
          <meshStandardMaterial {...brass} />
        </mesh>
        <mesh position-z={-0.004}>
          <circleGeometry args={[0.345, 64]} />
          <meshStandardMaterial color="#dfe6ee" metalness={1} roughness={0.04} />
        </mesh>
      </group>
    </group>
  );
}

/** Black felt letter board leaning against the wall. Faces +x (the corridor). */
function LetterBoard(props: GroupProps) {
  return (
    <group {...props} rotation-y={Math.PI / 2}>
      <group rotation-x={-0.14} position-y={0.17}>
        <mesh castShadow>
          <boxGeometry args={[0.44, 0.33, 0.02]} />
          <meshStandardMaterial color="#c9a25c" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position-z={0.011}>
          <planeGeometry args={[0.41, 0.3]} />
          <meshStandardMaterial color="#151515" roughness={1} />
        </mesh>
        {["HELLO!", `I'M ${PROFILE.firstName.toUpperCase()}`, "COME ON IN →"].map((t, i) => (
          <Label key={t} position={[0, 0.085 - i * 0.085, 0.013]} fontSize={0.036} color="#f2efe8" letterSpacing={0.06}>
            {t}
          </Label>
        ))}
      </group>
    </group>
  );
}

// a fixed, loose arrangement (seeded so it looks the same on every visit)
let seed = 9;
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const STEMS = Array.from({ length: 9 }, () => ({ tilt: (rand() - 0.5) * 0.7, turn: rand() * Math.PI * 2, h: 0.28 + rand() * 0.12, color: rand() < 0.6 ? "#f7f2ea" : "#e9b8a8" }));

/** White vase with a loose bunch of flowers. */
function Flowers(props: GroupProps) {
  const stems = STEMS;
  return (
    <group {...props}>
      <mesh position-y={0.11} castShadow>
        <cylinderGeometry args={[0.05, 0.065, 0.22, 24]} />
        <meshStandardMaterial color="#f1ede6" roughness={0.3} />
      </mesh>
      {stems.map((s, i) => (
        <group key={i} position-y={0.2} rotation={[s.tilt, s.turn, 0]}>
          <mesh position-y={s.h / 2}>
            <cylinderGeometry args={[0.003, 0.003, s.h, 5]} />
            <meshStandardMaterial color="#5f7a4e" />
          </mesh>
          <mesh position-y={s.h}>
            <sphereGeometry args={[0.028, 12, 10]} />
            <meshStandardMaterial color={s.color} roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Bench(props: GroupProps) {
  const walnut = usePBR("black_walnut_veneer_01", 1, 0.3);
  return (
    <group {...props}>
      <mesh position-y={0.42} castShadow receiveShadow>
        <boxGeometry args={[0.38, 0.045, 1.0]} />
        <meshStandardMaterial {...walnut} color={WALNUT} />
      </mesh>
      <RoundedBox args={[0.36, 0.07, 0.94]} radius={0.03} position-y={0.48} castShadow>
        <meshStandardMaterial color="#a0623a" roughness={0.55} />
      </RoundedBox>
      {[-0.44, 0.44].map((z) =>
        [-0.15, 0.15].map((x) => (
          <mesh key={`${x}${z}`} position={[x, 0.2, z]} castShadow>
            <boxGeometry args={[0.025, 0.4, 0.025]} />
            <meshStandardMaterial {...blackMetal} />
          </mesh>
        )),
      )}
    </group>
  );
}

/** Modern up-and-down wall light. Faces +z. */
function Sconce(props: GroupProps) {
  return (
    <group {...props}>
      <mesh position-z={0.06}>
        <cylinderGeometry args={[0.04, 0.04, 0.22, 24]} />
        <meshStandardMaterial {...blackMetal} />
      </mesh>
      {[0.111, -0.111].map((y) => (
        <mesh key={y} position={[0, y, 0.06]} rotation-x={Math.PI / 2}>
          <circleGeometry args={[0.032, 20]} />
          <meshStandardMaterial color="#fff" emissive={LED} emissiveIntensity={3} side={THREE.DoubleSide} />
        </mesh>
      ))}
    </group>
  );
}

const OPEN = 1.75; // how far the door swings into the room (radians)
const swingMs = (angle: number) => 650 + 950 * (angle / OPEN); // a heavy door: a full swing takes 1.6 s
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
const HIT = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false }); // invisible, but can be tapped

/** The smart lock's face: a slim panel of black glass with a status ring (green open, red locked). Faces +z. */
function LockFace({ ring }: { ring: Ref<THREE.MeshStandardMaterial> }) {
  return (
    <>
      <mesh position-z={0.006}>
        <boxGeometry args={[0.058, 0.165, 0.012]} />
        <meshStandardMaterial color="#0e0e10" metalness={0.5} roughness={0.16} />
      </mesh>
      <mesh position={[0, 0.045, 0.0125]}>
        <torusGeometry args={[0.011, 0.0018, 8, 32]} />
        <meshStandardMaterial ref={ring} color="#111" emissive="#3fdc8a" emissiveIntensity={2.4} />
      </mesh>
    </>
  );
}

/**
 * The front door. During the arrival the scroll swings it open. Once the visitor is inside it's theirs: click it
 * to close or open it, and use the smart lock on its inside to lock it (it rattles if tried then) or unlock it.
 */
function Door() {
  const ref = useRef<THREE.Group>(null!);
  const knob = useRef<THREE.Group>(null!);
  const ringOut = useRef<THREE.MeshStandardMaterial>(null);
  const ringIn = useRef<THREE.MeshStandardMaterial>(null);
  const walnut = usePBR("black_walnut_veneer_01", 1, 2);
  const door = useUI((s) => s.door);
  const inside = useUI((s) => !!s.talk);
  const swing = useRef({ angle: 0, from: 0, to: 0, start: 0, ms: 1 });

  useFrame((_, dt) => {
    const { talk, door } = ui.get();
    const s = swing.current;
    const now = performance.now();
    if (!talk) s.angle = s.to = smooth(range(live.current, ...T.doorOpen)) * OPEN; // the arrival: it opens as you scroll
    else {
      const to = door === "open" ? OPEN : 0;
      if (to !== s.to) [s.from, s.to, s.start, s.ms] = [s.angle, to, now, swingMs(Math.abs(to - s.angle))];
      const k = Math.min(1, (now - s.start) / s.ms);
      s.angle = s.from + (s.to - s.from) * ease(k);
      if (k < 1) motion.until = Math.max(motion.until, now + 100);
    }
    ref.current.rotation.y = s.angle;
    knob.current.rotation.z = THREE.MathUtils.damp(knob.current.rotation.z, door === "locked" ? Math.PI / 2 : 0, 9, dt); // the lock turns its own knob
  });
  useEffect(() => {
    for (const r of [ringOut, ringIn]) r.current?.emissive.set(door === "locked" ? "#ff5247" : "#3fdc8a");
  }, [door]);

  const pressDoor = () => {
    const { talk, door } = ui.get();
    if (!talk) return sound.tap(); // from the hallway: a knock
    if (door === "locked") return sound.rattle();
    if (door === "shut") {
      ui.set({ door: "open" });
      return sound.doorOpen();
    }
    ui.set({ door: "shut" });
    window.setTimeout(() => sound.doorShut(), swingMs(swing.current.angle) - 80); // as it meets the frame
  };
  const pressLock = () => {
    const d = ui.get().door;
    if (d === "open") return sound.click(); // it only locks a closed door
    const lock = d === "shut";
    ui.set({ door: lock ? "locked" : "shut" });
    sound.lock(lock);
    if (lock) ui.set({ say: { text: "Locked! Now nobody can interrupt us.", at: performance.now() + 900 } });
  };
  const doorLabel = !inside ? "Door · scroll down to knock" : door === "open" ? "Door · click to close" : door === "shut" ? "Door · click to open" : "Door · locked (unlock it first)";
  const lockLabel = door === "open" ? "Smart lock · close the door first" : door === "shut" ? "Smart lock · click to lock" : "Smart lock · click to unlock";

  return (
    <group userData={{ noMerge: true }}>
      {/* slim black frame around the opening on the room side (the hallway side has the bronze casing) */}
      <group position-z={-0.06}>
        {[-0.515, 0.515].map((x) => (
          <mesh key={x} position={[x, 1.07, 0]} castShadow>
            <boxGeometry args={[0.03, 2.14, 0.02]} />
            <meshStandardMaterial {...blackMetal} />
          </mesh>
        ))}
        <mesh position={[0, 2.125, 0]} castShadow>
          <boxGeometry args={[1.06, 0.03, 0.02]} />
          <meshStandardMaterial {...blackMetal} />
        </mesh>
      </group>

      <group ref={ref} position={[-0.5, 0, 0]}>
        <Interactive name="door" label={doorLabel} onSelect={pressDoor} pop={1}>
          <mesh position={[0.5, 1.05, 0]} castShadow receiveShadow>
            <boxGeometry args={[1, 2.1, 0.05]} />
            <meshStandardMaterial {...walnut} color={WALNUT} />
          </mesh>
        </Interactive>
        {/* the smart lock, outside: black glass, its status ring and a brass key cylinder */}
        <group position={[0.86, 1.62, 0.025]}>
          <LockFace ring={ringOut} />
          <mesh position={[0, -0.035, 0.014]} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.011, 0.011, 0.006, 24]} />
            <meshStandardMaterial {...brass} roughness={0.25} />
          </mesh>
          <mesh position={[0, -0.035, 0.0175]}>
            <boxGeometry args={[0.0018, 0.011, 0.001]} />
            <meshStandardMaterial color="#1a1208" />
          </mesh>
        </group>
        {/* and inside: the same panel with a thumb-turn that the lock turns by itself; this side is the visitor's to use */}
        <group position={[0.86, 1.62, -0.025]} rotation-y={Math.PI}>
          <Interactive name="door-lock" label={lockLabel} onSelect={pressLock} pop={1.08}>
            <LockFace ring={ringIn} />
            <group ref={knob} position-y={-0.035}>
              <mesh position-z={0.014} rotation-x={Math.PI / 2}>
                <cylinderGeometry args={[0.016, 0.016, 0.004, 28]} />
                <meshStandardMaterial {...brass} roughness={0.25} />
              </mesh>
              <mesh position-z={0.019}>
                <boxGeometry args={[0.008, 0.03, 0.008]} />
                <meshStandardMaterial {...brass} roughness={0.25} />
              </mesh>
            </group>
            <mesh position-z={0.02} material={HIT}>
              <planeGeometry args={[0.16, 0.3]} />
            </mesh>
          </Interactive>
        </group>
        {/* long brass pull bars on both faces */}
        {[1, -1].map((s) => (
          <group key={s} position={[0.86, 1.05, s * 0.025]}>
            <mesh position-z={s * 0.045}>
              <cylinderGeometry args={[0.012, 0.012, 0.75, 16]} />
              <meshStandardMaterial {...brass} />
            </mesh>
            {[-0.3, 0.3].map((y) => (
              <mesh key={y} position={[0, y, s * 0.022]} rotation-x={Math.PI / 2}>
                <cylinderGeometry args={[0.008, 0.008, 0.045, 12]} />
                <meshStandardMaterial {...brass} />
              </mesh>
            ))}
          </group>
        ))}
        {/* brass inlay lines across the face, a peephole, and an engraved plate at eye level */}
        {[0.32, 1.88].map((y) => (
          <mesh key={y} position={[0.5, y, 0.026]}>
            <boxGeometry args={[0.94, 0.005, 0.006]} />
            <meshStandardMaterial {...brass} roughness={0.25} />
          </mesh>
        ))}
        <group position={[0.5, 1.64, 0.025]}>
          <mesh position-z={0.004} rotation-x={Math.PI / 2}>
            <cylinderGeometry args={[0.009, 0.009, 0.012, 20]} />
            <meshStandardMaterial color="#0b0b0c" metalness={0.6} roughness={0.08} />
          </mesh>
          <mesh position-z={0.009}>
            <torusGeometry args={[0.0115, 0.0035, 10, 28]} />
            <meshStandardMaterial {...brass} roughness={0.22} />
          </mesh>
        </group>
        <Plaque width={0.34} height={0.075} lines={DOOR_PLATE} screws={false} position={[0.5, 1.5, 0.025]} />
      </group>
    </group>
  );
}
