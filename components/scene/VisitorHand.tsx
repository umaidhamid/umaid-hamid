"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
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

// Pose, in the camera's frame: x right, y up, -z forward (meters / unit directions): where the wrist is, then
// elbow → wrist, wrist → knuckles and pinky → index (the fist tilted, knuckles toward the door). On a wide screen
// the arm comes in from the lower right. A tall phone screen is narrow, so there it rises from below instead: from
// the right, the screen's edge would cut the sleeve off mid-arm.
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize();
const POSES = {
  wide: { wrist: new THREE.Vector3(0.1, -0.14, -0.36), forearm: v3(-0.32, 0.42, -1), hand: v3(-0.2, 0.36, -1), across: v3(-0.86, 0.5, 0.05) },
  tall: { wrist: new THREE.Vector3(0.035, -0.13, -0.36), forearm: v3(-0.1, 0.62, -1), hand: v3(-0.07, 0.42, -1), across: v3(-0.95, 0.3, 0.05) },
};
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
  const tall = useThree((s) => s.size.width < s.size.height * 0.8);

  useLayoutEffect(() => {
    const pose = tall ? POSES.tall : POSES.wide;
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

    aim(B.RightForeArm, B.RightHand, pose.forearm);
    // roll the forearm so the knuckles line up (pinky → index along `across`)
    const axis = P(B.RightHand).sub(P(B.RightForeArm)).normalize();
    const from = P(B.RightHandIndex1).sub(P(B.RightHandPinky1)).projectOnPlane(axis).normalize();
    const to = pose.across.clone().projectOnPlane(axis).normalize();
    rotateWorld(B.RightForeArm, _q.setFromUnitVectors(from, to));
    aim(B.RightHand, B.RightHandMiddle1, pose.hand);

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

    // move the whole hand so the wrist sits where the pose says
    const wrist = P(B.RightHand);
    model.current.position.copy(pose.wrist).sub(wrist);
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
    const toLocal = fore.getWorldQuaternion(new THREE.Quaternion()).invert();
    const side = new THREE.Vector3().copy(pose.across).applyQuaternion(toLocal).projectOnPlane(dir).normalize();
    const face = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), side);
    add(new THREE.CylinderGeometry(0.007, 0.007, 0.004, 24), gold, len - 0.03, side.clone().multiplyScalar(0.044), face);
    // three kissing horn buttons near the end of the sleeve, on the outer side, turned toward the eye (which is at
    // the origin while posing) so they catch the light
    const eye = P(B.RightHand).negate().applyQuaternion(toLocal).projectOnPlane(dir).normalize();
    const out = eye.addScaledVector(side, -0.9).normalize();
    const button = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), out);
    const horn = new THREE.MeshStandardMaterial({ color: "#2b211b", roughness: 0.32 });
    for (let i = 0; i < 3; i++) {
      const fromEnd = 0.034 + i * 0.0125; // from the sleeve's end at the wrist
      const r = 0.048 + ((0.085 - 0.048) * fromEnd) / sleeveLen + 0.0012; // the sleeve widens toward the elbow
      add(new THREE.CylinderGeometry(0.0048, 0.005, 0.0022, 20), horn, len - 0.022 - fromEnd, out.clone().multiplyScalar(r - 0.0004), button);
    }

    return () => {
      for (const m of parts) {
        fore.remove(m);
        m.geometry.dispose();
      }
      wool.dispose();
      cotton.dispose();
      gold.dispose();
      horn.dispose();
    };
  }, [scene, tall]);

  useFrame(({ camera }) => {
    const p = live.current;
    const up = bump(p, ...T.handUp);
    const k = range(p, ...T.knocks) * 3;
    const knock = k > 0 && k < 3 ? Math.sin((k % 1) * Math.PI) : 0; // three knocks
    const f = follow.current;
    f.visible = warmup.all || (up > 0.001 && !ui.get().talk); // drawn during the warm-up too, so the first knock doesn't stall
    if (!f.visible) return;
    f.position.copy(camera.position);
    f.quaternion.copy(camera.quaternion);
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
