"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { PROJECTS } from "@/lib/content";
import { sound } from "@/lib/sound";
import { ABOUT_Z, bookZ } from "@/lib/story";
import { go } from "@/lib/talk";
import { ui } from "@/lib/ui";
import LuxuryDesk from "./Desk";
import { Art, Books, Fluted, GlassWall, LedStrip, Pendants, Rug, Turntable } from "./Details";
import { Inspectable, Interactive, Occluder } from "./Interactive";
import { CEILING, GREIGE, Label, MODELS, MOBILE, Model, Static, blackMetal, brass, roomHidden, useCull, usePBR } from "./kit";
import { CoffeeTableDecor, Fireplace, Ukulele, VintageCamera, WallPanel } from "./Lounge";
import BeachView from "./Outside";
import { SkillsScreen, SwitchPanel, WallClock, WateringCan } from "./Props";

// Beach penthouse study at sunset: x -3..3, z 0..-7 (door at z = 0), y 0..3.
// The right wall is floor-to-ceiling glass looking out over the sea.

const W = 3;
const D = 7;
const H = 3;
const GLASS: [number, number] = [-1.15, -5.65]; // z range of the glass wall
const PLANT_SOIL: [number, number, number] = [2.55, 0.42, -0.55]; // where the watering can pours

export default function Room() {
  const root = useRef<THREE.Group>(null);
  useCull(root, roomHidden);
  // the sun's shadow is redrawn while Umaid moves: small things (books, candles, keys…) don't cast into it,
  // their shadows are too small to see and each one is another draw every time
  useLayoutEffect(() => {
    const v = new THREE.Vector3();
    root.current?.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || !m.castShadow) return;
      if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      if (m.geometry.boundingSphere!.radius * m.getWorldScale(v).x < 0.15) m.castShadow = false;
      // see-through leaves (alpha cut-outs) need their own shadow shader: their shadows aren't worth it (the pots cast)
      if ((m.material as THREE.Material).alphaTest > 0) m.castShadow = false;
    });
  }, []);
  return (
    <group ref={root}>
      {/* static parts are merged into a few big draws (see Static) */}
      <Static>
        <Shell />
        <GlassWall x={W} z0={GLASS[0]} z1={GLASS[1]} height={H} />
        <LuxuryDesk position={[1.5, 0, -6.3]} />
        <Bookshelf />
        <Fireplace position={[-1.75, 0, -0.05]} rotation-y={Math.PI} />
        <WallPanel w={1.5} h={1.6} position={[-1.5, 1.72, -D + 0.002]} />
        <WallPanel w={2.1} h={2.3} position={[-W + 0.005, 1.4, -1.27]} rotation-y={Math.PI / 2} />
        <WallPanel w={2.0} h={2.4} position={[1.8, 1.4, -0.052]} rotation-y={Math.PI} />
        <CoffeeTableDecor position={[1.15, 0.39, -2.45]} />
      </Static>
      <Lights />
      <BeachView glassX={W} centerZ={10} />
      <Rug size={[3.4, 2.8]} position={[1.0, 0.004, -5.0]} />
      <SkillsScreen position={[1.5, 1.86, -D + 0.03]} />
      <SwitchPanel position={[W - 0.055, 1.2, -6.15]} rotation-y={-Math.PI / 2} />

      {/* credenza with art, the record player and a clock, back wall left */}
      <Model url={MODELS.credenza} position={[-1.5, 0, -6.72]} shadow />
      <Art position={[-1.5, 1.72, -D + 0.03]} />
      <VintageCamera position={[-1.02, 0.68, -6.62]} rotation-y={0.5} />
      <WallClock position={[-2.55, 1.95, -D + 0.02]} />
      <Turntable name="turntable" position={[-2.15, 0.68, -6.72]} />
      <Model url={MODELS.deskPlant} position={[-0.75, 0.68, -6.7]} />
      <Sway label="Plant · give it a little shake">
        <Model url={MODELS.bigPlant} position={[-2.55, 0, -5.95]} shadow />
      </Sway>

      {/* lounge by the window */}
      <Model url={MODELS.armchair} position={[2.1, 0, -2.05]} rotation-y={-2.2} shadow />
      <Model url={MODELS.coffeeTable} position={[1.15, 0, -2.45]} shadow />
      <Model url={MODELS.sideTable} position={[2.62, 0, -2.85]} shadow />
      <Inspectable name="white-vase" item="white-vase" label="Ceramic vase · pick it up" lift={0.2} distance={0.75} position={[2.55, 0.55, -2.85]}>
        <Model url={MODELS.whiteVase} />
      </Inspectable>
      <Sway label="Plant · give it a little shake" watered>
        <Model url={MODELS.tallPlant} position={[2.55, 0, -0.55]} scale={0.65} shadow />
      </Sway>
      <WateringCan target={PLANT_SOIL} position={[1.85, 0, -0.45]} />
      <Pendants at={[1.15, -2.45]} drops={[[-0.16, 0.28, 0.85], [0.12, -0.05, 1.1], [-0.06, -0.34, 0.7]]} />

      {/* fireside reading corner by the door (the fireplace and panels are in the Static group above) */}
      <Model url={MODELS.lounge} position={[-2.05, 0, -1.6]} rotation-y={0.5} shadow />
      <Model url={MODELS.sideTable} position={[-2.7, 0, -2.15]} />
      <Ukulele position={[-W + 0.01, 1.05, -1.0]} rotation-y={Math.PI / 2} />
    </group>
  );
}

/** Wraps a plant: a click makes it sway; with `watered` it also perks up after the watering can pours. */
function Sway({ label, watered = false, children }: { label: string; watered?: boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null!);
  const at = useRef(-1e9);
  useFrame(() => {
    const now = performance.now();
    const fromWater = watered ? (now - ui.get().watered - 1300) / 1000 : 99;
    const t = Math.min((now - at.current) / 1000, fromWater >= 0 ? fromWater : 99);
    const s = t < 2 ? 1 - t / 2 : 0;
    ref.current.rotation.z = Math.sin(t * 14) * 0.035 * s;
    ref.current.scale.setScalar(1 + (fromWater >= 0 && fromWater < 2 ? Math.sin(Math.PI * fromWater / 2) * 0.04 : 0));
  });
  return (
    <Interactive
      label={label}
      pop={1.0}
      onSelect={() => {
        at.current = performance.now();
        sound.rustle();
      }}
    >
      <group ref={ref}>{children}</group>
    </Interactive>
  );
}

function Shell() {
  const floor = usePBR("herringbone_parquet", (2 * W) / 3.4, D / 3.4); // the scan covers 3.4 × 3.4 m
  const wallBack = usePBR("plastered_wall_04", 1.5, 1.5);
  const wallSide = usePBR("plastered_wall_04", 3.5, 1.5);
  const wallPart = usePBR("plastered_wall_04", 0.7, 1.5);
  // the plaster scan is greyish: lift it to a warm gallery white
  const white = (m: object) => <meshStandardMaterial {...m} color={[1.18, 1.1, 1.0]} />;
  // recessed downlights follow the main-lights switch
  const glow = useRef<(THREE.MeshStandardMaterial | null)[]>([]);
  useFrame((_, dt) => {
    const on = ui.get().lights.ceiling;
    for (const m of glow.current) if (m) m.emissiveIntensity = THREE.MathUtils.damp(m.emissiveIntensity, on ? 2.4 : 0, 6, dt);
  });
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -D / 2]} receiveShadow>
        <planeGeometry args={[2 * W, D]} />
        {/* lacquered oak herringbone: a satin sheen that catches the window light */}
        <meshStandardMaterial {...floor} roughness={0.78} envMapIntensity={1.1} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, H, -D / 2]}>
        <planeGeometry args={[2 * W, D]} />
        <meshStandardMaterial {...CEILING} />
      </mesh>
      {[-1.6, 0, 1.6].flatMap((x, i) =>
        [-1.6, -4.3].map((z, j) => (
          <mesh key={`${x}${z}`} position={[x, H - 0.004, z]} rotation-x={Math.PI / 2} userData={{ noMerge: true }}>
            <circleGeometry args={[0.045, 24]} />
            <meshStandardMaterial ref={(m) => void (glow.current[i * 2 + j] = m)} color="#ffffff" emissive="#fff0dc" emissiveIntensity={2.4} side={THREE.DoubleSide} />
          </mesh>
        )),
      )}
      {/* back wall: plaster on the left, fluted walnut accent behind the desk */}
      <mesh position={[-W / 2, H / 2, -D]} receiveShadow>
        <planeGeometry args={[W, H]} />
        {white(wallBack)}
      </mesh>
      <Fluted width={W} height={H} position={[W / 2, H / 2, -D + 0.005]} />
      <mesh position={[-W, H / 2, -D / 2]} rotation-y={Math.PI / 2} receiveShadow>
        <planeGeometry args={[D, H]} />
        {white(wallSide)}
      </mesh>
      {/* right wall either side of the glass: solid, so the sun only comes in through the glass */}
      {[
        [0, GLASS[0]],
        [GLASS[1], -D],
      ].map(([a, b]) => (
        <mesh key={a} position={[W + 0.05, H / 2, (a + b) / 2]} castShadow receiveShadow>
          <boxGeometry args={[0.1, H, a - b]} />
          {white(wallPart)}
        </mesh>
      ))}
      {/* front wall around the doorway (x -0.5..0.5, y 0..2.1); nothing on either side can be clicked through it */}
      <Occluder>
        {[
          [2.5, H, -1.75, H / 2],
          [2.5, H, 1.75, H / 2],
          [1, 0.9, 0, 2.55],
        ].map(([w, h, x, y]) => (
          <mesh key={`${x}${y}`} position={[x, y, 0]} castShadow receiveShadow>
            <boxGeometry args={[w, h, 0.1]} />
            {white(wallSide)}
          </mesh>
        ))}
      </Occluder>
      {/* skirting and a glowing LED cove around the ceiling */}
      {(
        [
          [2 * W, 0, -D + 0.012, 0],
          [D, -W + 0.012, -D / 2, Math.PI / 2],
          [2.4, -1.8, -0.06, Math.PI],
          [2.4, 1.8, -0.06, Math.PI],
        ] as const
      ).map(([len, x, z, r]) => (
        <group key={`${x}${z}`} position={[x, 0, z]} rotation-y={r}>
          <mesh position={[0, 0.04, 0.008]}>
            <boxGeometry args={[len, 0.08, 0.016]} />
            <meshStandardMaterial color="#e7e0d5" roughness={0.6} />
          </mesh>
          <mesh position={[0, H - 0.06, 0.06]}>
            <boxGeometry args={[len, 0.12, 0.12]} />
            <meshStandardMaterial {...CEILING} />
          </mesh>
          <LedStrip on="ceiling" size={[len, 0.012, 0.012]} position={[0, H - 0.125, 0.115]} />
        </group>
      ))}
    </group>
  );
}

function Lights() {
  const floor = useMemo(() => new THREE.Object3D(), []);
  const sun = useRef<THREE.SpotLight>(null!);
  useFrame((_, dt) => {
    const { curtains } = ui.get();
    sun.current.intensity = THREE.MathUtils.damp(sun.current.intensity, curtains ? 950 : 45, 3, dt); // sheers soften the sun
  });
  return (
    <>
      {/* golden-hour sun, low over the sea, the one light that casts shadows (through the glass only) */}
      <primitive object={floor} position={[0, 0.3, -4.4]} />
      <spotLight
        ref={sun}
        position={[9.7, 3.4, 3.1]}
        target={floor}
        angle={0.34}
        penumbra={0.35}
        intensity={950}
        color="#ffb46e"
        castShadow
        shadow-mapSize={MOBILE ? [512, 512] : [1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-camera-near={2}
        shadow-camera-far={22}
      />
    </>
  );
}

const DIARY_COLORS = ["#a5714a", "#1f1f22", "#7d8c74", "#b0583a", "#2a3550", "#c9a25c", "#5b6b7a"];
// tops of the shelf boards
const LEVELS = [0.035, 0.415, 0.915, 1.415, 1.915, 2.415];

function Bookshelf() {
  const oak = usePBR("white_oak_veneer", 1, 4);
  const about = useRef<THREE.Group>(null!);
  const diaries = useRef<(THREE.Group | null)[]>([]);
  // the diary being talked about slides out of the shelf
  useFrame((_, dt) => {
    const node = ui.get().talk?.node;
    about.current.position.x = THREE.MathUtils.damp(about.current.position.x, node === "about" ? 0.2 : 0, 5, dt);
    diaries.current.forEach((d, i) => {
      if (d) d.position.x = THREE.MathUtils.damp(d.position.x, node === "projects" ? 0.06 + (i === 0 ? 0.1 : 0) : 0, 5, dt);
    });
  });
  const rows = useMemo(
    () => [
      { y: LEVELS[0], z0: -2.55, z1: -5.45 },
      { y: LEVELS[1], z0: -2.55, z1: -3.7 },
      { y: LEVELS[1], z0: -4.85, z1: -5.45 },
      { y: LEVELS[2], z0: -2.55, z1: -3.05 },
      { y: LEVELS[2], z0: bookZ(PROJECTS.length - 1) - 0.22, z1: -5.45 }, // books after the last project diary
      { y: LEVELS[3], z0: -2.55, z1: -3.4 },
      { y: LEVELS[3], z0: -4.8, z1: -5.45 },
      { y: LEVELS[4], z0: -2.55, z1: -3.3 },
      { y: LEVELS[4], z0: -4.6, z1: -5.45 },
    ],
    [],
  );
  const gold = "#d9b46a";
  const faceRoom = [0, Math.PI / 2, 0] as [number, number, number];
  return (
    <group position={[-2.8, 0, 0]}>
      {/* greige backdrop, black steel uprights and white oak boards with LED strips underneath */}
      <mesh position={[-0.195, 1.3, -4]} receiveShadow>
        <boxGeometry args={[0.01, 2.6, 3.06]} />
        <meshStandardMaterial color={GREIGE} roughness={0.9} />
      </mesh>
      {[-2.5, -3.5, -4.5, -5.5].flatMap((z) =>
        [0.18, -0.18].map((x) => (
          <mesh key={`${x}${z}`} position={[x, 1.3, z]} castShadow>
            <boxGeometry args={[0.025, 2.6, 0.025]} />
            <meshStandardMaterial {...blackMetal} />
          </mesh>
        )),
      )}
      {LEVELS.map((top) => (
        <group key={top}>
          <mesh position={[0, top - 0.015, -4]} castShadow receiveShadow>
            <boxGeometry args={[0.4, 0.03, 3.06]} />
            <meshStandardMaterial {...oak} />
          </mesh>
          {top > 0.1 && <LedStrip on="pendants" size={[0.02, 0.006, 2.98]} position={[0.16, top - 0.034, -4]} />}
        </group>
      ))}

      <Books rows={rows} />
      <Inspectable item="shelf-vase" label="Brass vase · pick it up" lift={0.17} distance={0.6} position={[0, LEVELS[1], -4.1]} scale={0.5}>
        <Model url={MODELS.vase} />
      </Inspectable>
      <Model url={MODELS.plant} position={[0, LEVELS[1], -4.5]} scale={0.38} />
      <Model url={MODELS.whiteVase} position={[0, LEVELS[3], -3.85]} scale={0.8} />
      <Model url={MODELS.deskPlant} position={[0, LEVELS[4], -4.0]} />
      <mesh position={[0, LEVELS[5] + 0.09, -3.3]} castShadow>
        {/* brass sphere sculpture */}
        <sphereGeometry args={[0.09, 40, 24]} />
        <meshStandardMaterial {...brass} roughness={0.2} />
      </mesh>
      <mesh position={[0, LEVELS[5] + 0.06, -4.6]} rotation-x={Math.PI / 2} castShadow>
        <torusGeometry args={[0.08, 0.022, 16, 48]} />
        <meshStandardMaterial color="#1c1c1e" roughness={0.35} />
      </mesh>
      <Model url={MODELS.whiteVase} position={[0, LEVELS[5], -5.1]} scale={0.6} />

      {/* About-me diary */}
      <group ref={about} position={[0, LEVELS[3] + 0.16, ABOUT_Z]}>
        <Interactive name="about-diary" label="About me · open my diary" onSelect={() => go("about")}>
          <mesh>
            <boxGeometry args={[0.24, 0.32, 0.07]} />
            <meshStandardMaterial color="#a5714a" roughness={0.6} />
          </mesh>
          <Label position={[0.121, 0, 0]} rotation={[0, Math.PI / 2, Math.PI / 2]} fontSize={0.03} color={gold} letterSpacing={0.1}>
            ABOUT ME
          </Label>
        </Interactive>
      </group>
      <Plaque y={1.4} z={ABOUT_Z + 0.35} text="ABOUT ME" />

      {/* Project diaries */}
      {PROJECTS.map((project, i) => (
        <group key={i} ref={(el) => void (diaries.current[i] = el)} position={[0, LEVELS[2] + 0.15, bookZ(i)]}>
          <Interactive label={`Project ${i + 1} · ${project.name}`} onSelect={() => go("projects")}>
            <mesh>
              <boxGeometry args={[0.24, 0.3, 0.07]} />
              <meshStandardMaterial color={DIARY_COLORS[(i + 1) % DIARY_COLORS.length]} roughness={0.6} />
            </mesh>
            <Label position={[0.121, 0.02, 0]} rotation={faceRoom} fontSize={0.035} color={gold}>
              {String(i + 1).padStart(2, "0")}
            </Label>
          </Interactive>
        </group>
      ))}
      <Plaque y={0.9} z={bookZ(0) + 0.38} text="PROJECTS" />
    </group>
  );
}

/** Small engraved brass label on the front edge of a shelf board. */
function Plaque({ y, z, text }: { y: number; z: number; text: string }) {
  return (
    <group position={[0.203, y, z]} rotation-y={Math.PI / 2}>
      <mesh>
        <boxGeometry args={[0.26, 0.03, 0.004]} />
        <meshStandardMaterial {...brass} />
      </mesh>
      <Label position-z={0.0025} fontSize={0.018} color="#2a1d10" letterSpacing={0.12}>
        {text}
      </Label>
    </group>
  );
}
