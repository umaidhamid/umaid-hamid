"use client";

import { useFrame, type ThreeElements } from "@react-three/fiber";
import { useId, useMemo, useRef } from "react";
import * as THREE from "three";
import { sound } from "@/lib/sound";
import { go } from "@/lib/talk";
import { ui, useUI } from "@/lib/ui";
import { Art } from "./Details";
import { Inspectable, Interactive } from "./Interactive";
import { MODELS, Model, WALNUT, brass, usePBR } from "./kit";

// The lounge side of the room: a marble-clad linear fireplace with a mantel, panelled walls,
// a styled coffee table (chess, books, candles), a ukulele on the wall and a vintage camera.

type GroupProps = ThreeElements["group"];

// ---------- fire ----------

const FIRE_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

// rising flames from two layers of moving noise, hottest (whitest) at the burner
const FIRE_FRAG = /* glsl */ `
uniform float uTime;
uniform float uPower;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}
void main() {
  vec2 uv = vUv;
  float n = fbm(vec2(uv.x * 10.0, uv.y * 2.4 - uTime * 1.7));
  float n2 = fbm(vec2(uv.x * 21.0 + 7.0, uv.y * 3.6 - uTime * 2.6));
  float tongues = 0.75 + 0.25 * sin(uv.x * 38.0 + n * 6.0); // separate licks of flame along the burner
  float shape = (1.0 - uv.y) * 1.25 * tongues - (n * 0.62 + n2 * 0.38) * 0.95;
  float ends = smoothstep(0.0, 0.07, uv.x) * smoothstep(1.0, 0.93, uv.x);
  float f = clamp(shape * 1.9, 0.0, 1.0) * ends * uPower;
  vec3 col = mix(vec3(0.85, 0.16, 0.02), vec3(1.0, 0.52, 0.1), smoothstep(0.08, 0.45, f));
  col = mix(col, vec3(1.0, 0.9, 0.62), smoothstep(0.55, 0.95, f));
  gl_FragColor = vec4(col * f * 2.4, f);
}`;

/** Modern linear fireplace in a floor-to-ceiling marble slab, with a walnut mantel and art above. Faces +z. */
export function Fireplace(props: GroupProps) {
  const marble = usePBR("marble_01", 1, 1.4);
  const walnut = usePBR("black_walnut_veneer_01", 1.2, 0.2);
  const on = useUI((s) => s.fire);
  const light = useRef<THREE.PointLight>(null!);
  const flames = useRef<THREE.ShaderMaterial>(null!);
  const power = useRef(1);
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uPower: { value: 1 } }), []);
  // dark stones on the burner
  const stones = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 10, 8), new THREE.MeshStandardMaterial({ color: "#2b2826", roughness: 0.55 }), 34);
    const o = new THREE.Object3D();
    for (let i = 0; i < 34; i++) {
      o.position.set(-0.62 + (i / 33) * 1.24 + Math.sin(i * 7.3) * 0.01, 0.425 + (i % 3) * 0.004, 0.065 + Math.sin(i * 3.1) * 0.012);
      o.scale.set(1 + (i % 4) * 0.15, 0.6, 1);
      o.rotation.y = i;
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    return m;
  }, []);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    power.current = THREE.MathUtils.damp(power.current, ui.get().fire ? 1 : 0, 2.5, dt);
    flames.current.uniforms.uTime.value = t;
    flames.current.uniforms.uPower.value = power.current;
    // the firelight flickers on the room
    light.current.intensity = power.current * (1.6 + Math.sin(t * 9.1) * 0.25 + Math.sin(t * 23.7) * 0.15 + Math.sin(t * 3.3) * 0.2);
  });

  return (
    <group {...props}>
      <mesh position={[0, 1.5, 0.02]} receiveShadow>
        <boxGeometry args={[2.1, 3, 0.04]} />
        <meshStandardMaterial {...marble} roughness={0.35} envMapIntensity={1.2} />
      </mesh>
      <Interactive
        name="fireplace"
        label={`Fireplace · click to ${on ? "put it out" : "light it"}`}
        pop={1.0}
        onSelect={() => {
          ui.set({ fire: !ui.get().fire });
          sound.click();
        }}
      >
        <mesh position={[0, 0.64, 0.045]}>
          <boxGeometry args={[1.36, 0.46, 0.012]} />
          <meshStandardMaterial color="#0d0c0b" roughness={0.9} />
        </mesh>
        <primitive object={stones} />
        <mesh position={[0, 0.6, 0.068]}>
          <planeGeometry args={[1.26, 0.36]} />
          <shaderMaterial
            ref={flames}
            vertexShader={FIRE_VERT}
            fragmentShader={FIRE_FRAG}
            uniforms={uniforms}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh position={[0, 0.64, 0.088]}>
          <planeGeometry args={[1.38, 0.48]} />
          <meshStandardMaterial color="#000000" transparent opacity={0.14} roughness={0.04} envMapIntensity={1.6} depthWrite={false} />
        </mesh>
      </Interactive>
      {/* brass trim around the opening */}
      {[
        [0, 0.884, 1.42, 0.014],
        [0, 0.396, 1.42, 0.014],
        [-0.703, 0.64, 0.014, 0.5],
        [0.703, 0.64, 0.014, 0.5],
      ].map(([x, y, w, h]) => (
        <mesh key={`${x}${y}`} position={[x, y, 0.05]}>
          <boxGeometry args={[w, h, 0.02]} />
          <meshStandardMaterial {...brass} roughness={0.25} />
        </mesh>
      ))}
      <pointLight ref={light} position={[0, 0.72, 0.7]} color="#ff8f45" intensity={1.6} distance={4.5} decay={2} />

      {/* floating walnut mantel, styled */}
      <mesh position={[0, 1.2, 0.15]} castShadow receiveShadow>
        <boxGeometry args={[1.7, 0.05, 0.26]} />
        <meshStandardMaterial {...walnut} color={WALNUT} />
      </mesh>
      <Model url={MODELS.bull} position={[-0.55, 1.225, 0.14]} scale={0.62} />
      <group position={[0.12, 1.225, 0.13]}>
        {[
          ["#1f2a3a", 0.034, 0.3],
          ["#e9e1d2", 0.028, 0.27],
        ].map(([c, h, w], i) => (
          <mesh key={i} position-y={0.017 + i * 0.031} rotation-y={0.08 - i * 0.14} castShadow>
            <boxGeometry args={[w as number, h as number, 0.21]} />
            <meshStandardMaterial color={c as string} roughness={0.7} />
          </mesh>
        ))}
      </group>
      <Candle position={[0.5, 1.225, 0.16]} height={0.16} />
      <Candle position={[0.62, 1.225, 0.11]} height={0.1} />
      <Art variant={2} width={1.05} height={0.8} position={[0, 2.08, 0.06]} />
    </group>
  );
}

/** Cream pillar candle with a flickering flame. */
export function Candle({ height = 0.12, ...props }: { height?: number } & GroupProps) {
  const flame = useRef<THREE.Mesh>(null!);
  const id = useId();
  const seed = useMemo(() => [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 10, [id]); // each candle flickers differently
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + seed;
    flame.current.scale.set(0.8, 1.9 + Math.sin(t * 13) * 0.2 + Math.sin(t * 29) * 0.1, 0.8); // a teardrop that flickers
    flame.current.rotation.z = Math.sin(t * 5.3) * 0.08;
  });
  return (
    <group {...props}>
      <mesh position-y={height / 2} castShadow>
        <cylinderGeometry args={[0.032, 0.032, height, 28]} />
        <meshStandardMaterial color="#f1e7d6" roughness={0.6} />
      </mesh>
      <mesh ref={flame} position-y={height + 0.02} userData={{ noMerge: true }}>
        <sphereGeometry args={[0.011, 12, 10]} />
        <meshStandardMaterial color="#000000" emissive="#ffc670" emissiveIntensity={9} toneMapped={false} />
      </mesh>
    </group>
  );
}

// ---------- walls ----------

/** A rectangle of classic wall moulding (Parisian apartment style), w × h meters. Faces +z. */
export function WallPanel({ w, h, ...props }: { w: number; h: number } & GroupProps) {
  const t = 0.03; // moulding width
  return (
    <group {...props}>
      {[
        [0, h / 2 - t / 2, w, t],
        [0, -h / 2 + t / 2, w, t],
        [-w / 2 + t / 2, 0, t, h],
        [w / 2 - t / 2, 0, t, h],
      ].map(([x, y, bw, bh]) => (
        <mesh key={`${x}${y}`} position={[x, y, 0.009]} receiveShadow>
          <boxGeometry args={[bw, bh, 0.018]} />
          <meshStandardMaterial color="#e2d9cc" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

// ---------- things on tables and walls ----------

/** On the coffee table (its top at the group's origin): a chess game in progress, books, candles. */
export function CoffeeTableDecor(props: GroupProps) {
  return (
    <group {...props}>
      <Interactive
        name="chess"
        label="Chess · play me on Chess.com"
        pop={1.02}
        onSelect={() => {
          sound.pick();
          go("chess"); // Umaid invites you to a game on Chess.com
        }}
      >
        <Model url={MODELS.chess} position={[0, 0, -0.28]} rotation-y={0.35} scale={0.19} />
      </Interactive>
      <group position={[0.02, 0, 0.3]} rotation-y={-0.2}>
        {[
          ["#c9a25c", 0.03, 0.24, 0.3],
          ["#1c1c1e", 0.025, 0.22, 0.28],
          ["#e9e3d8", 0.022, 0.2, 0.26],
        ].map(([c, h, w, d], i) => (
          <mesh key={i} position-y={0.015 + i * 0.027} rotation-y={i * 0.09} castShadow receiveShadow>
            <boxGeometry args={[w as number, h as number, d as number]} />
            <meshStandardMaterial color={c as string} roughness={0.65} />
          </mesh>
        ))}
      </group>
      <Candle position={[-0.17, 0, 0.08]} height={0.09} />
      <Candle position={[-0.12, 0, 0.17]} height={0.13} />
    </group>
  );
}

/** Ukulele hanging on a brass peg; click to strum it. Faces +z. */
export function Ukulele(props: GroupProps) {
  const swing = useRef<THREE.Group>(null!);
  const at = useRef(-1e9);
  useFrame(() => {
    const t = (performance.now() - at.current) / 1000;
    swing.current.rotation.z = t < 2.5 ? Math.sin(t * 9) * 0.05 * (1 - t / 2.5) : 0;
  });
  return (
    <group {...props}>
      <mesh position={[0, 0.555, 0.02]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.008, 0.008, 0.05, 16]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      <group ref={swing} position-y={0.56}>
        <Interactive
          name="ukulele"
          label="Ukulele · give it a strum"
          onSelect={() => {
            at.current = performance.now();
            sound.strum();
          }}
        >
          <Model url={MODELS.ukulele} position={[0, -0.545, 0.03]} />
        </Interactive>
      </group>
    </group>
  );
}

/** Vintage film camera you can pick up. */
export function VintageCamera(props: GroupProps) {
  return (
    <Inspectable item="camera" label="Vintage camera · pick it up" lift={0.03} distance={0.42} {...props}>
      <Model url={MODELS.camera} scale={0.09} />
    </Inspectable>
  );
}
