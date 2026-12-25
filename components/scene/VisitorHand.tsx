"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { T, bump, live, range } from "@/lib/story";
import { ui } from "@/lib/ui";
import { warmup } from "./kit";

// The visitor's own right hand (first person) for the knock: a real skinned hand (the forearm and hand
// cut out of the MetaPerson avatar in Blender, with all its finger bones), posed into a fist once,
// in a navy suit sleeve with a white shirt cuff and a gold cufflink. It follows the camera.

const URL = "/models/hand.glb";
useGLTF.preload(URL);

// Pose, in the camera's frame: x right, y up, -z forward (meters / unit directions).
const WRIST = new THREE.Vector3(0.1, -0.14, -0.36);
const FOREARM = new THREE.Vector3(-0.32, 0.42, -1).normalize(); // elbow → wrist: up and in from the lower right
const HAND = new THREE.Vector3(-0.2, 0.36, -1).normalize(); // wrist → knuckles
const ACROSS = new THREE.Vector3(-0.86, 0.5, 0.05).normalize(); // pinky → index: fist tilted 30°, knuckles toward the door
const BENDS = [1.62, 1.75, 1.15]; // a tight fist: knuckle, middle and tip joints (radians, each relative to the last)

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _wq = new THREE.Quaternion();
const _pq = new THREE.Quaternion();
const P = (o: THREE.Object3D, out = new THREE.Vector3()) => o.getWorldPosition(out);

/** Rotate `bone` by q in world space (children follow). */
function rotateWorld(bone: THREE.Object3D, q: THREE.Quaternion) {
  bone.getWorldQuaternion(_wq).premultiply(q);
  bone.parent!.getWorldQuaternion(_pq);
  bone.quaternion.copy(_pq.invert().multiply(_wq));
  bone.updateMatrixWorld(true);
}
/** Turn `bone` so its child lies along `dir` (world). */
function aim(bone: THREE.Object3D, child: THREE.Object3D, dir: THREE.Vector3) {
  P(child, _a).sub(P(bone, _b)).normalize();
  rotateWorld(bone, _q.setFromUnitVectors(_a, dir));
}

export default function VisitorHand() {
  const { scene } = useGLTF(URL);
  const follow = useRef<THREE.Group>(null!);
  const model = useRef<THREE.Group>(null!);

  useLayoutEffect(() => {
    const B: Record<string, THREE.Bone> = {};
    scene.traverse((o) => {
      if ((o as THREE.Bone).isBone) {
        // start from the T-pose every time (effects can run twice in development)
        if (o.userData.bind) o.quaternion.copy(o.userData.bind);
        else o.userData.bind = o.quaternion.clone();
        B[o.name.replace(/^mixamorig:?/, "")] = o as THREE.Bone;
      }
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.frustumCulled = false; // posed, it no longer fits its T-pose bounds
        m.castShadow = false;
        m.receiveShadow = false;
      }
    });
    // pose in the camera frame: the follow group sits at the origin while we work
    const f = follow.current;
    f.position.set(0, 0, 0);
    f.quaternion.identity();
    model.current.position.set(0, 0, 0);
    f.updateMatrixWorld(true);

    // in the T-pose the palm faces down: which cross-product sign gives "palm"
    const across0 = P(B.RightHandIndex1).sub(P(B.RightHandPinky1));
    const along0 = P(B.RightHandMiddle1).sub(P(B.RightHand));
    const palmSign = along0.cross(across0).y < 0 ? 1 : -1;

    aim(B.RightForeArm, B.RightHand, FOREARM);
    // roll the forearm so the knuckles line up (pinky → index along ACROSS)
    const axis = P(B.RightHand).sub(P(B.RightForeArm)).normalize();
    const from = P(B.RightHandIndex1).sub(P(B.RightHandPinky1)).projectOnPlane(axis).normalize();
    const to = ACROSS.clone().projectOnPlane(axis).normalize();
    rotateWorld(B.RightForeArm, _q.setFromUnitVectors(from, to));
    aim(B.RightHand, B.RightHandMiddle1, HAND);

    // curl the four fingers into a fist
    const along = P(B.RightHandMiddle1).sub(P(B.RightHand)).normalize();
    const across = P(B.RightHandIndex1).sub(P(B.RightHandPinky1)).normalize();
    const palm = along.clone().cross(across).normalize().multiplyScalar(palmSign);
    for (const name of ["Index", "Middle", "Ring", "Pinky"]) {
      let angle = 0;
      for (let k = 1; k <= 3; k++) {
        angle += BENDS[k - 1] * (name === "Index" ? 0.92 : name === "Pinky" ? 1.05 : 1);
        const dir = along.clone().multiplyScalar(Math.cos(angle)).addScaledVector(palm, Math.sin(angle)).normalize();
        aim(B[`RightHand${name}${k}`], B[`RightHand${name}${k + 1}`], dir);
      }
    }
    // thumb folds across the front of the index and middle fingers
    const thumb = [
      along.clone().multiplyScalar(0.5).addScaledVector(palm, 0.75).addScaledVector(across, 0.15),
      along.clone().multiplyScalar(0.2).addScaledVector(palm, 0.45).addScaledVector(across, -0.85),
      along.clone().multiplyScalar(-0.15).addScaledVector(palm, 0.15).addScaledVector(across, -0.95),
    ];
    thumb.forEach((d, i) => aim(B[`RightHandThumb${i + 1}`], B[`RightHandThumb${i + 2}`], d.normalize()));

    // move the whole hand so the wrist sits at WRIST
    const wrist = P(B.RightHand);
    model.current.position.copy(WRIST).sub(wrist);
    f.updateMatrixWorld(true);

    // suit sleeve, shirt cuff and cufflink ride on the forearm bone, from the elbow to the wrist
    const fore = B.RightForeArm;
    const s = fore.getWorldScale(new THREE.Vector3()).x;
    const toWrist = B.RightHand.position.clone(); // the wrist in the forearm's own space
    const len = toWrist.length() * s; // forearm length in meters
    const dir = toWrist.normalize();
    const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const sleeveLen = len + 0.4; // runs well past the elbow, so its end (and the cut arm) never come into view
    const parts: THREE.Mesh[] = [];
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, alongM: number, offset = new THREE.Vector3(), quat = turn) => {
      const m = new THREE.Mesh(geo, mat);
      m.quaternion.copy(quat);
      m.position.copy(dir).multiplyScalar(alongM / s).add(offset.divideScalar(s));
      m.scale.setScalar(1 / s);
      fore.add(m);
      parts.push(m);
      return m;
    };
    const wool = new THREE.MeshPhysicalMaterial({ color: "#1b2233", roughness: 0.85, sheen: 1, sheenColor: new THREE.Color("#55658c"), sheenRoughness: 0.55, side: THREE.DoubleSide });
    const cotton = new THREE.MeshStandardMaterial({ color: "#f3f1ec", roughness: 0.75, side: THREE.DoubleSide });
    const gold = new THREE.MeshStandardMaterial({ color: "#d8b060", metalness: 1, roughness: 0.22 });
    add(new THREE.CylinderGeometry(0.048, 0.085, sleeveLen, 40, 1, true), wool, len - 0.022 - sleeveLen / 2);
    add(new THREE.CylinderGeometry(0.0425, 0.0425, 0.05, 40, 1, true), cotton, len - 0.03);
    // cufflink on the thumb side of the cuff
    const side = new THREE.Vector3().copy(ACROSS).applyQuaternion(fore.getWorldQuaternion(new THREE.Quaternion()).invert()).projectOnPlane(dir).normalize();
    const face = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), side);
    add(new THREE.CylinderGeometry(0.007, 0.007, 0.004, 24), gold, len - 0.03, side.clone().multiplyScalar(0.044), face);

    return () => {
      for (const m of parts) {
        fore.remove(m);
        m.geometry.dispose();
      }
      wool.dispose();
      cotton.dispose();
      gold.dispose();
    };
  }, [scene]);

  useFrame(({ camera, size }) => {
    const p = live.current;
    const up = bump(p, ...T.handUp);
    const k = range(p, ...T.knocks) * 3;
    const knock = k > 0 && k < 3 ? Math.sin((k % 1) * Math.PI) : 0; // three knocks
    const f = follow.current;
    f.visible = warmup.all || (up > 0.001 && !ui.get().talk); // drawn during the warm-up too, so the first knock doesn't stall
    if (!f.visible) return;
    f.position.copy(camera.position);
    f.quaternion.copy(camera.quaternion);
    f.translateX(-0.06 * (1 - Math.min(1, size.width / size.height))); // closer to the middle on tall phone screens
    f.translateY(-0.42 * (1 - up));
    f.translateZ(-knock * 0.11);
    f.rotateX(knock * 0.06 - (1 - up) * 0.4); // a short tap from the elbow
  });

  return (
    <group ref={follow} visible={false}>
      <group ref={model}>
        <primitive object={scene} />
      </group>
    </group>
  );
}
