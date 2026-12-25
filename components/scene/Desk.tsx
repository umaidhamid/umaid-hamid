"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { PROFILE } from "@/lib/content";
import { T, live } from "@/lib/story";
import { go } from "@/lib/talk";
import { ui } from "@/lib/ui";
import { Laptop, Mug, TableLamp } from "./Details";
import { Inspectable, Interactive } from "./Interactive";
import { Label, MODELS, Model, WALNUT, blackMetal, brass, roomHidden, usePBR } from "./kit";

// Umaid's executive desk: walnut, leather and brass, with a working setup on top.
// Placed with its center at (1.5, 0, -6.3); the top surface is at y = 0.78, the visitor's side is +z.

type GroupProps = ThreeElements["group"];
const TOP = 0.78;
const ALUMINIUM = { color: "#c3c7ce", metalness: 1, roughness: 0.3 } as const;

export default function LuxuryDesk(props: GroupProps) {
  const walnut = usePBR("black_walnut_veneer_01", 2.2, 1);
  const wood = <meshStandardMaterial {...walnut} color={WALNUT} />;
  return (
    <group {...props}>
      {/* top, leather writing inlay, brass edge */}
      <mesh position-y={TOP - 0.03} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.06, 0.95]} />
        {wood}
      </mesh>
      <mesh position={[0, TOP + 0.002, 0.12]} receiveShadow>
        <boxGeometry args={[1.5, 0.004, 0.58]} />
        <meshStandardMaterial color="#1e1a17" roughness={0.6} />
      </mesh>
      <mesh position={[0, TOP - 0.03, 0.477]}>
        <boxGeometry args={[2.2, 0.012, 0.006]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      {/* drawer pedestal (left) and a waterfall side panel (right) */}
      <group position-x={-0.78}>
        <mesh position-y={0.36} castShadow receiveShadow>
          <boxGeometry args={[0.52, 0.72, 0.85]} />
          {wood}
        </mesh>
        {[0.57, 0.36, 0.15].map((y) => (
          <group key={y} position={[0, y, 0.428]}>
            <mesh>
              <boxGeometry args={[0.48, 0.18, 0.01]} />
              {wood}
            </mesh>
            <mesh position-z={0.012}>
              <boxGeometry args={[0.16, 0.012, 0.016]} />
              <meshStandardMaterial {...brass} />
            </mesh>
          </group>
        ))}
      </group>
      <mesh position={[1.07, 0.36, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.06, 0.72, 0.95]} />
        {wood}
      </mesh>
      <mesh position={[0.15, 0.45, -0.42]}>
        <boxGeometry args={[1.75, 0.5, 0.02]} />
        <meshStandardMaterial {...blackMetal} roughness={0.7} />
      </mesh>

      <Monitor position={[0, TOP, -0.2]} />
      <Keyboard position={[0, TOP, 0.2]} />
      <mesh position={[0.33, TOP + 0.004, 0.2]} receiveShadow>
        <boxGeometry args={[0.26, 0.003, 0.22]} />
        <meshStandardMaterial color="#2a2522" roughness={0.65} />
      </mesh>
      <RoundedBox args={[0.06, 0.028, 0.1]} radius={0.013} position={[0.33, TOP + 0.02, 0.2]} castShadow>
        <meshStandardMaterial color="#e9e9ec" roughness={0.35} />
      </RoundedBox>
      <Interactive
        name="laptop"
        label="Laptop · see my projects"
        pop={1.03}
        position={[-0.72, TOP, -0.02]}
        rotation-y={0.45}
        onSelect={() => go("projects")}
      >
        <Laptop />
      </Interactive>
      <TableLamp name="lamp" position={[0.92, TOP, -0.28]} />
      <Headphones position={[0.6, TOP, -0.3]} />
      <Nameplate position={[-0.3, TOP, 0.4]} />
      <PenCup position={[-0.98, TOP, -0.3]} />
      <Inspectable item="desk-plant" label="Little succulent · pick it up" lift={0.12} distance={0.45} position={[-1.0, TOP, 0.2]}>
        <Model url={MODELS.deskPlant} />
      </Inspectable>
      <Inspectable item="photo" label="Photo frame · pick it up" lift={0.12} distance={0.42} position={[-0.98, TOP, -0.06]} rotation-y={-0.4 - Math.PI / 2}>
        <Model url={MODELS.photo} />
      </Inspectable>
      <Inspectable name="mug" item="mug" label="Coffee mug · pick it up" lift={0.05} distance={0.36} position={[-0.5, TOP, 0.3]}>
        <Mug />
      </Inspectable>
      <Model url={MODELS.notepads} position={[0.64, TOP + 0.001, 0.22]} scale={0.25} />
    </group>
  );
}

// ---------- monitor with code that types itself ----------

const LISTING = [
  "import { useFrame } from '@react-three/fiber'",
  "",
  "// the room you're standing in",
  "export function Room({ visitor }) {",
  "  const [lights, setLights] = useState(true)",
  "  const greet = () => say(`Hi ${visitor.name}!`)",
  "",
  "  useFrame(() => sunset.update())",
  "",
  "  return (",
  "    <Studio owner=\"" + PROFILE.name + "\">",
  "      <Desk coffee=\"always\" />",
  "      <Shelf diaries={projects} />",
  "      <Door onKnock={greet} />",
  "    </Studio>",
  "  )",
  "}",
];
const KEYWORD = /^(import|from|export|function|const|return)$/; // tested against whole tokens

/**
 * The code is drawn once; a shader reveals it up to the caret. (Redrawing and re-uploading the canvas
 * for every typed letter stalled slower graphics chips badly.)
 */
function useTypingScreen() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1280;
    c.height = 544;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#16171b";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#1f2026";
    ctx.fillRect(0, 0, 220, c.height); // file tree
    ctx.fillStyle = "#8b8f98";
    ctx.font = "20px Consolas, 'Courier New', monospace";
    ["▾ src", "   Room.tsx", "   Desk.tsx", "   Shelf.tsx", "▸ public", "  package.json"].forEach((f, i) => ctx.fillText(f, 18, 50 + i * 32));
    ctx.fillStyle = "#2a2c33";
    ctx.fillRect(220, 0, c.width - 220, 40);
    ctx.fillStyle = "#e6e6e6";
    ctx.fillText("Room.tsx", 245, 27);
    ctx.font = "22px Consolas, 'Courier New', monospace";
    const charW = ctx.measureText("0").width; // monospace: every character is this wide
    LISTING.forEach((line, i) => {
      const y = 80 + i * 27;
      ctx.fillStyle = "#5c6370";
      ctx.fillText(String(i + 1).padStart(2, " "), 240, y);
      let x = 290;
      // simple highlighting: comments, keywords, strings, the rest
      if (line.trim().startsWith("//")) {
        ctx.fillStyle = "#6a9955";
        ctx.fillText(line, x, y);
        return;
      }
      for (const part of line.split(/(\s+|[(){}<>=/"'`,]+)/)) {
        if (!part) continue;
        ctx.fillStyle = KEYWORD.test(part) ? "#c586c0" : /^["'`]/.test(part) ? "#ce9178" : /^[A-Z]/.test(part) ? "#4ec9b0" : "#d4d4d4";
        ctx.fillText(part, x, y);
        x += ctx.measureText(part).width;
      }
    });

    // where each line starts in the flat stream of characters
    const starts: number[] = [];
    let n = 0;
    for (const line of LISTING) {
      starts.push(n);
      n += line.length + 1;
    }
    const total = n - 1;
    const caret = new THREE.Vector2(LISTING.length, 0); // (line, column); past the last line = all typed

    const material = new THREE.MeshStandardMaterial({ color: "#000000", emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.85, roughness: 0.3 });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uCaret = { value: caret };
      shader.uniforms.uCharW = { value: charW };
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec2 uCaret;\nuniform float uCharW;").replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        {
          // hide the code after the caret (background colour), and draw the caret itself
          vec2 px = vec2(vEmissiveMapUv.x * 1280.0, (1.0 - vEmissiveMapUv.y) * 544.0);
          float line = floor((px.y - 59.0) / 27.0);
          float col = (px.x - 290.0) / uCharW;
          if (px.x > 286.0 && px.y > 59.0 && line >= uCaret.x && !(line == uCaret.x && col < uCaret.y)) {
            bool bar = line == uCaret.x && col < uCaret.y + 0.27;
            totalEmissiveRadiance = (bar ? vec3(0.42) : vec3(0.008, 0.0087, 0.012)) * emissive;
          }
        }`,
      );
    };
    const type = (chars: number) => {
      if (chars >= total) return void caret.set(LISTING.length, 0);
      let i = 0;
      while (i < LISTING.length - 1 && starts[i + 1] <= chars) i++;
      caret.set(i, chars - starts[i]);
    };
    return { material, type, total };
  }, []);
}

function Monitor(props: GroupProps) {
  const screen = useTypingScreen();
  useFrame(({ clock }) => {
    if (roomHidden()) return; // nobody sees it from the hallway
    // types while Umaid types; once he turns around the code stays complete
    const typing = live.current < T.turn[0] && !ui.get().talk;
    screen.type(typing ? Math.floor((clock.elapsedTime * 22) % (screen.total + 60)) : screen.total);
  });
  return (
    <group {...props}>
      <mesh position={[0, 0.005, 0.02]} castShadow>
        <boxGeometry args={[0.26, 0.01, 0.18]} />
        <meshStandardMaterial {...ALUMINIUM} />
      </mesh>
      <mesh position={[0, 0.16, -0.02]}>
        <boxGeometry args={[0.035, 0.3, 0.02]} />
        <meshStandardMaterial {...ALUMINIUM} />
      </mesh>
      <mesh position={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.84, 0.37, 0.025]} />
        <meshStandardMaterial color="#0c0c0e" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.305, 0.0131]} material={screen.material}>
        <planeGeometry args={[0.8, 0.34]} />
      </mesh>
    </group>
  );
}

// ---------- keyboard ----------

const ROWS = [14, 14, 13, 12];
const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _q = new THREE.Quaternion();

/** Low-profile keyboard; keys dip as Umaid types (one instanced mesh for all keys). */
function Keyboard(props: GroupProps) {
  const keys = useRef<THREE.InstancedMesh>(null!);
  const layout = useMemo(() => {
    const out: { x: number; z: number; w: number }[] = [];
    ROWS.forEach((n, r) => {
      for (let i = 0; i < n; i++) out.push({ x: (i - (n - 1) / 2) * 0.0205, z: (r - 2) * 0.02, w: 0.017 });
    });
    out.push({ x: 0, z: 0.04, w: 0.1 }); // space bar
    return out;
  }, []);
  useFrame(({ clock }) => {
    const typing = live.current < T.turn[0] && !ui.get().talk;
    const beat = Math.floor(clock.elapsedTime * 14);
    layout.forEach((k, i) => {
      const down = typing && (i * 7 + beat * 13) % 29 === 0 ? 0.0025 : 0;
      _m.compose(_p.set(k.x, 0.016 - down, k.z), _q, _s.set(k.w, 0.008, 0.017));
      keys.current.setMatrixAt(i, _m);
    });
    keys.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group {...props}>
      <mesh position-y={0.007} castShadow receiveShadow>
        <boxGeometry args={[0.32, 0.014, 0.125]} />
        <meshStandardMaterial color="#2b2c30" metalness={0.5} roughness={0.45} />
      </mesh>
      <instancedMesh ref={keys} args={[undefined, undefined, layout.length]}>
        <boxGeometry />
        <meshStandardMaterial color="#e9e7e2" roughness={0.6} />
      </instancedMesh>
    </group>
  );
}

// ---------- small things ----------

function Headphones(props: GroupProps) {
  const metal = <meshStandardMaterial {...blackMetal} />;
  return (
    <group {...props}>
      <mesh position-y={0.006}>
        <cylinderGeometry args={[0.055, 0.06, 0.012, 24]} />
        {metal}
      </mesh>
      <mesh position-y={0.13}>
        <cylinderGeometry args={[0.006, 0.006, 0.24, 8]} />
        {metal}
      </mesh>
      <mesh position-y={0.25} rotation-z={Math.PI / 2}>
        <capsuleGeometry args={[0.01, 0.06, 4, 8]} />
        {metal}
      </mesh>
      {/* headband over the hanger, ear cups below */}
      <mesh position-y={0.2} rotation-y={Math.PI / 2}>
        <torusGeometry args={[0.075, 0.012, 10, 28, Math.PI]} />
        <meshStandardMaterial color="#2a2522" roughness={0.6} />
      </mesh>
      {[-0.075, 0.075].map((z) => (
        <mesh key={z} position={[0, 0.17, z]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.042, 0.042, 0.03, 24]} />
          <meshStandardMaterial color="#1d1d20" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

function Nameplate(props: GroupProps) {
  const walnut = usePBR("black_walnut_veneer_01", 0.3, 0.1);
  return (
    <group {...props}>
      <mesh position-y={0.03} rotation-x={-0.25} castShadow>
        <boxGeometry args={[0.32, 0.065, 0.05]} />
        <meshStandardMaterial {...walnut} color={WALNUT} />
      </mesh>
      <group position={[0, 0.032, 0.026]} rotation-x={-0.25}>
        <mesh>
          <boxGeometry args={[0.29, 0.048, 0.003]} />
          <meshStandardMaterial {...brass} roughness={0.4} />
        </mesh>
        <Label position={[0, 0.007, 0.002]} fontSize={0.017} color="#2a1d10" letterSpacing={0.12}>
          {PROFILE.name.toUpperCase()}
        </Label>
        <Label position={[0, -0.012, 0.002]} fontSize={0.008} color="#4a3520" letterSpacing={0.2}>
          {`${PROFILE.role.toUpperCase()} DEVELOPER`}
        </Label>
      </group>
    </group>
  );
}

function PenCup(props: GroupProps) {
  return (
    <group {...props}>
      <mesh position-y={0.05}>
        <cylinderGeometry args={[0.035, 0.032, 0.1, 24, 1, true]} />
        <meshStandardMaterial {...blackMetal} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {[
        [0.01, 0.12, "#c9a25c"],
        [-0.012, -0.15, "#1f1f22"],
        [0.004, 0.05, "#b0583a"],
      ].map(([x, tilt, color], i) => (
        <mesh key={i} position={[x as number, 0.1, (i - 1) * 0.01]} rotation-z={tilt as number}>
          <cylinderGeometry args={[0.004, 0.004, 0.14, 8]} />
          <meshStandardMaterial color={color as string} roughness={0.4} metalness={0.3} />
        </mesh>
      ))}
    </group>
  );
}
