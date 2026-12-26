"use client";

import { Text, useGLTF, useTexture } from "@react-three/drei";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type ComponentProps, type ReactNode, type RefObject } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { T, live } from "@/lib/story";
import { ui } from "@/lib/ui";

// Photo-scanned CC0 textures and models from Poly Haven (some via the Mint library), saved in /public.

/** Realistic material maps for a Poly Haven texture, tiled `repeat` times across the surface (turned by `turn` radians). */
export function usePBR(id: string, rx = 1, ry = 1, turn = 0) {
  // a stable request: with a fresh object every render, drei hands back a fresh result, the clones below are
  // remade and every textured surface silently re-uploads its textures (that was the stall when the door opened)
  const urls = useMemo(() => ({ map: `/textures/${id}/diff.webp`, normalMap: `/textures/${id}/nor.webp`, roughnessMap: `/textures/${id}/rough.webp` }), [id]);
  const maps = useTexture(urls);
  return useMemo(() => {
    const tiled = (t: THREE.Texture, color: boolean) => {
      const c = t.clone();
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      c.repeat.set(rx, ry);
      c.rotation = turn;
      c.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      c.anisotropy = 8;
      c.needsUpdate = true;
      return c;
    };
    return { map: tiled(maps.map, true), normalMap: tiled(maps.normalMap, false), roughnessMap: tiled(maps.roughnessMap, false) };
  }, [maps, rx, ry, turn]);
}

export const MODELS = {
  bigPlant: "/models/potted_plant_01.glb",
  tallPlant: "/models/terracotta-potted-plant.glb",
  plant: "/models/potted_plant_02.glb",
  deskPlant: "/models/potted-zebra-haworthia.glb",
  lounge: "/models/mid_century_lounge_chair.glb",
  armchair: "/models/modern_arm_chair_01.glb",
  coffeeTable: "/models/modern_coffee_table_01.glb",
  credenza: "/models/modern_wooden_cabinet.glb",
  sideTable: "/models/minimalist-side-table.glb",
  vase: "/models/brass-vase.glb",
  whiteVase: "/models/white-ceramic-vase.glb",
  photo: "/models/standing_picture_frame_01.glb",
  notepads: "/models/office_notepads.glb",
  chess: "/models/chess-set.glb",
  camera: "/models/slr-camera.glb",
  bull: "/models/bull-head.glb",
  ukulele: "/models/ukulele.glb",
} as const;

// Start downloading every model straight away (the loading screen waits for all of them).
Object.values(MODELS).forEach((url) => useGLTF.preload(url));

function glassless(material: THREE.Material) {
  const g = material as THREE.MeshPhysicalMaterial;
  if (!(g.transmission > 0)) return;
  g.transmission = 0;
  g.transparent = true;
  g.opacity = 0.35;
  g.roughness = Math.min(g.roughness, 0.1);
  g.needsUpdate = true;
}

/**
 * A model that receives shadows; pass `shadow` for big pieces that should also cast them
 * (small props casting shadows cost a lot and are barely visible).
 * Each use is its own copy, so one file can appear many times.
 */
export function Model({ url, shadow = false, ...props }: { url: string; shadow?: boolean } & ThreeElements["group"]) {
  const { scene } = useGLTF(url);
  const copy = useMemo(() => {
    const c = scene.clone(true);
    c.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.castShadow = shadow;
        m.receiveShadow = true;
        // real glass ("transmission", e.g. the camera lens) makes three.js draw the whole room a second time
        // every frame; plain tinted see-through glass looks the same at this size
        for (const mat of Array.isArray(m.material) ? m.material : [m.material]) glassless(mat);
      }
    });
    return c;
  }, [scene, shadow]);
  return (
    <group {...props}>
      <primitive object={copy} />
    </group>
  );
}

/** While the loading screen warms up, everything is drawn (nothing hidden), so every shader and mesh gets ready. */
export const warmup = { all: false };

/** Until when something on screen is still moving (the camera, the door, the curtains): frames at the full rate till then. */
export const motion = { until: 0 };

/** Phones and tablets (touch-first): a lighter way to draw the same scene, sharper and smoother there (see Scene). */
export const MOBILE = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;

/** The room can't be seen from the hallway until the door starts to open. */
export const roomHidden = () => !ui.get().talk && live.current < T.doorOpen[0] - 0.002;
/** The hallway can't be seen once you're inside facing the room (unless you turn around in "look around"). */
export const hallHidden = () => {
  const { talk, shot } = ui.get();
  return talk ? shot !== "look" : live.current > 0.245;
};

/**
 * Hides every mesh under `ref` while `hidden()` says so. Drawing things nobody can see (the whole room
 * behind the shut door) was most of the cost on slower graphics chips. Lights are left on: changing how
 * many lights there are would make every shader recompile.
 */
export function useCull(ref: RefObject<THREE.Object3D | null>, hidden: () => boolean) {
  const was = useRef<boolean | null>(null);
  useFrame(() => {
    const h = !warmup.all && hidden();
    if (h === was.current || !ref.current) return;
    was.current = h;
    ref.current.traverse((o) => {
      if (o.userData.merged) return; // folded into a merged mesh: stays hidden
      if ((o as THREE.Mesh).isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine) o.visible = !h;
    });
  });
}

// ---------- static batching ----------

const texKey = (t?: THREE.Texture | null) => (t ? `${t.source.uuid}:${t.repeat.x},${t.repeat.y},${t.offset.x},${t.offset.y},${t.rotation}` : "");
/** Materials that look identical get the same key (each JSX material is its own instance). */
function materialKey(m: THREE.Material) {
  const s = m as THREE.MeshPhysicalMaterial;
  if (m.type !== "MeshStandardMaterial" && m.type !== "MeshPhysicalMaterial" && m.type !== "MeshBasicMaterial") return null;
  if (m.transparent || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return null; // sorting / custom shaders
  return [
    m.type,
    s.color?.toArray().join(","),
    s.emissive?.toArray().join(","),
    s.emissiveIntensity,
    s.roughness,
    s.metalness,
    s.envMapIntensity,
    m.side,
    m.alphaTest,
    s.flatShading,
    s.vertexColors,
    s.normalScale?.toArray().join(","),
    s.sheen,
    s.sheenRoughness,
    s.sheenColor?.toArray().join(","),
    texKey(s.map),
    texKey(s.normalMap),
    texKey(s.roughnessMap),
    texKey(s.metalnessMap),
    texKey(s.aoMap),
    texKey(s.emissiveMap),
  ].join("|");
}
const PLAIN = ["position", "normal", "uv"];
/** Plain float geometry (procedural boxes, planes, cylinders); compressed model meshes are left alone. */
function plain(g: THREE.BufferGeometry) {
  if (!g.attributes.position || !g.attributes.normal || Object.keys(g.morphAttributes).length) return false;
  return Object.entries(g.attributes).every(([name, a]) => PLAIN.includes(name) && !("isInterleavedBufferAttribute" in a) && a.array instanceof Float32Array);
}

/**
 * Wraps static, non-interactive content: once mounted, meshes that share a look are merged into a single
 * mesh each. Fewer, bigger draws are much faster on laptop graphics (hundreds of small boxes were the
 * main cost). Anything marked `userData.noMerge` (clickable, animated) is left as it is.
 */
export function Static({ children }: { children: ReactNode }) {
  const root = useRef<THREE.Group>(null!);
  useLayoutEffect(() => {
    const g = root.current;
    g.updateMatrixWorld(true);
    const inv = g.matrixWorld.clone().invert();
    const buckets = new Map<string, THREE.Mesh[]>();
    const walk = (o: THREE.Object3D) => {
      if (o.userData.noMerge) return;
      const m = o as THREE.Mesh;
      if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && !(m as THREE.SkinnedMesh).isSkinnedMesh && !Array.isArray(m.material) && plain(m.geometry) && m.matrixWorld.determinant() > 0) {
        const key = materialKey(m.material);
        if (key) {
          const k = `${key}|${m.castShadow}|${m.receiveShadow}|${!!m.geometry.index}|${!!m.geometry.attributes.uv}`;
          buckets.set(k, [...(buckets.get(k) ?? []), m]);
        }
      }
      o.children.forEach(walk);
    };
    g.children.forEach(walk);
    const made: THREE.Mesh[] = [];
    const folded: THREE.Mesh[] = [];
    const rel = new THREE.Matrix4();
    for (const list of buckets.values()) {
      if (list.length < 2) continue;
      const parts = list.map((m) => m.geometry.clone().applyMatrix4(rel.multiplyMatrices(inv, m.matrixWorld)));
      const merged = mergeGeometries(parts, false);
      parts.forEach((p) => p.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, list[0].material);
      mesh.castShadow = list[0].castShadow;
      mesh.receiveShadow = list[0].receiveShadow;
      g.add(mesh);
      made.push(mesh);
      for (const m of list) {
        m.visible = false;
        m.userData.merged = true;
        folded.push(m);
      }
    }
    return () => {
      for (const mesh of made) {
        g.remove(mesh);
        mesh.geometry.dispose();
      }
      for (const m of folded) {
        m.visible = true;
        delete m.userData.merged;
      }
    };
  }, []);
  return <group ref={root}>{children}</group>;
}

// Every letter the 3D text could use, turned into glyphs while the loading screen is up (not on first sight).
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 !?.,:;'’\"-–—·→()&@#/+%*";

// 3D text suspends until its font and glyphs are ready; the loading screen waits for it.
export function Label(props: ComponentProps<typeof Text>) {
  return <Text font="/fonts/Geist-Regular.ttf" characters={GLYPHS} {...props} />;
}

// Modern penthouse palette
export const WARM_WHITE = "#efe9df"; // walls (tints the plaster texture)
export const GREIGE = "#cfc5b6";
export const WALNUT = "#8a6248"; // tints the raw, pale walnut veneer texture into finished walnut
export const CEILING = { color: "#f4f0e9", roughness: 0.95 } as const;
export const brass = { color: "#c9a25c", metalness: 1, roughness: 0.3 } as const;
export const blackMetal = { color: "#1c1c1e", metalness: 0.7, roughness: 0.42 } as const;
export const LED = "#ffd9a8"; // warm LED glow
