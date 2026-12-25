"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import { PROFILE } from "@/lib/content";
import { sound } from "@/lib/sound";
import { T, live, range, smooth } from "@/lib/story";
import { ui } from "@/lib/ui";
import { Art, Fluted, LedStrip } from "./Details";
import { Interactive, Occluder } from "./Interactive";
import { CEILING, LED, Label, MODELS, Model, Static, WALNUT, blackMetal, brass, hallHidden, useCull, usePBR } from "./kit";

// The corridor outside Umaid's door (z 0..5, x -1.5..1.5, ceiling 2.6): a furnished, lived-in entrance
// with his name above the door. The door is in the front wall (z = 0, opening x -0.5..0.5, y 0..2.1).

type GroupProps = ThreeElements["group"];
const H = 2.6;

export default function Hallway() {
  const stone = usePBR("marble_01", 1.5, 2.5);
  const plaster = usePBR("plastered_wall_04", 2.5, 1.3);
  const mat = usePBR("quatrefoil_jacquard_fabric", 2, 1.2);
  const root = useRef<THREE.Group>(null);
  useCull(root, hallHidden);

  return (
    <group ref={root}>
      <Static>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 2.5]} receiveShadow>
        <planeGeometry args={[3, 5]} />
        <meshStandardMaterial {...stone} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, H, 2.5]}>
        <planeGeometry args={[3, 5]} />
        <meshStandardMaterial {...CEILING} />
      </mesh>
      {[0.9, 2.3, 3.7].map((z) => (
        <mesh key={z} position={[0, H - 0.004, z]} rotation-x={Math.PI / 2}>
          <circleGeometry args={[0.05, 24]} />
          <meshStandardMaterial color="#ffffff" emissive="#fff0dc" emissiveIntensity={2.5} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.5, 0, 2.5]} rotation-y={(-side * Math.PI) / 2}>
          <mesh position-y={H / 2} receiveShadow>
            <planeGeometry args={[5, H]} />
            <meshStandardMaterial {...plaster} color="#fbf6ee" />
          </mesh>
          <mesh position={[0, 0.04, 0.008]}>
            <boxGeometry args={[5, 0.08, 0.016]} />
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

      {/* door wall: floor-to-ceiling fluted walnut, washed by a hidden LED strip, with his name above the door */}
      <Fluted width={0.95} height={H} position={[-1.025, H / 2, 0.052]} />
      <Fluted width={0.95} height={H} position={[1.025, H / 2, 0.052]} />
      <Fluted width={1.1} height={H - 2.15} position={[0, (H + 2.15) / 2, 0.052]} />
      <LedStrip size={[3, 0.012, 0.02]} position={[0, H - 0.03, 0.08]} />
      <NameSign position={[0, 2.37, 0.066]} />
      <HouseNumber position={[-0.8, 1.55, 0.066]} />
      <Doorbell position={[0.74, 1.25, 0.066]} />

      {/* left wall: console with a letter board, flowers and a round mirror */}
      <Console position={[-1.33, 0, 1.35]} />
      {/* right wall: bench with a cushion and a framed print */}
      <Bench position={[1.3, 0, 1.55]} />
      <Art variant={1} width={0.6} height={0.8} position={[1.48, 1.55, 1.55]} rotation-y={-Math.PI / 2} />
      <Sconce position={[-1.47, 1.95, 2.85]} rotation-y={Math.PI / 2} />
      <Sconce position={[1.47, 1.95, 2.85]} rotation-y={-Math.PI / 2} />

      <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, 0.55]} receiveShadow>
        <planeGeometry args={[1.1, 0.6]} />
        <meshStandardMaterial normalMap={mat.normalMap} color="#2e2d2b" roughness={1} />
      </mesh>
      <Label position={[0, 0.007, 0.56]} rotation-x={-Math.PI / 2} fontSize={0.085} color="#cbbfa6" letterSpacing={0.3}>
        WELCOME
      </Label>
      <Model url={MODELS.plant} position={[1.12, 0, 0.42]} scale={0.95} />
      </Static>

      {/* one warm light over the door (every extra light costs every pixel of the room too) */}
      <pointLight position={[0, 2.0, 1.5]} intensity={5.5} distance={6.5} color="#ffdfbd" />
      <Door />
    </group>
  );
}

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

/** "UMAID HAMID" in brass letters (with a soft shadow behind for depth), "DEVELOPER" underneath. */
function NameSign(props: GroupProps) {
  const name = PROFILE.name.toUpperCase();
  return (
    <group {...props}>
      <Label position={[0.004, -0.005, -0.004]} fontSize={0.1} color="#1a120b" letterSpacing={0.2} fillOpacity={0.55}>
        {name}
      </Label>
      <Label fontSize={0.1} color="#d8b46a" letterSpacing={0.2} outlineWidth={0.0015} outlineColor="#8a6a2f">
        {name}
      </Label>
      <Label position={[0, -0.1, 0]} fontSize={0.028} color="#e8d3a2" letterSpacing={0.6}>
        {`${PROFILE.role.toUpperCase()} DEVELOPER`}
      </Label>
    </group>
  );
}

function HouseNumber(props: GroupProps) {
  return (
    <group {...props}>
      <mesh>
        <boxGeometry args={[0.16, 0.16, 0.012]} />
        <meshStandardMaterial {...blackMetal} roughness={0.3} />
      </mesh>
      <Label position-z={0.007} fontSize={0.075} color="#d8b46a" letterSpacing={0.05}>
        PH
      </Label>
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

function Door() {
  const ref = useRef<THREE.Group>(null!);
  const walnut = usePBR("black_walnut_veneer_01", 1, 2);
  // swings into the room as you scroll
  useFrame(() => (ref.current.rotation.y = smooth(range(live.current, ...T.doorOpen)) * 1.75));
  return (
    <group userData={{ noMerge: true }}>
      {/* slim black frame around the opening, both faces */}
      {[0.06, -0.06].map((z) => (
        <group key={z} position-z={z}>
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
      ))}

      <group ref={ref} position={[-0.5, 0, 0]}>
        <Occluder>
          <mesh position={[0.5, 1.05, 0]} castShadow receiveShadow>
            <boxGeometry args={[1, 2.1, 0.05]} />
            <meshStandardMaterial {...walnut} color={WALNUT} />
          </mesh>
        </Occluder>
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
        {/* brushed brass nameplate at eye level */}
        <mesh position={[0.5, 1.5, 0.028]}>
          <boxGeometry args={[0.36, 0.07, 0.004]} />
          <meshStandardMaterial {...brass} roughness={0.45} />
        </mesh>
        <Label position={[0.5, 1.5, 0.0305]} fontSize={0.027} color="#2a1d10" letterSpacing={0.1}>
          {`${PROFILE.firstName.toUpperCase()}'S ROOM`}
        </Label>
      </group>
    </group>
  );
}
