"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { PROFILE } from "@/lib/content";
import { DIALOGUE, T, live, range, smooth } from "@/lib/story";
import { NODES, TYPE_SPEED } from "@/lib/talk";
import { greet, ui } from "@/lib/ui";
import { voice } from "@/lib/voice";
import { OfficeChair } from "./Details";
import { Interactive } from "./Interactive";
import { roomHidden, warmup } from "./kit";

// Umaid's own avatar (MetaPerson, made from his selfie; Mixamo skeleton), posed in code so every move
// follows the scroll: typing, turning to the visitor, talking, pointing at the shelf, handing over a card,
// and waving when clicked. The group faces -z (toward the desk).

const AVATAR = "/models/umaid.glb";
useGLTF.preload(AVATAR);

/** Where his pelvis rests on the chair, in this group's space. */
const SEAT = new THREE.Vector3(0, 0.56, 0.07);
const FINGERS = ["Index", "Middle", "Ring", "Pinky"] as const;
const CURL = [0.35, 0.8, 1.2]; // how much each finger joint bends, relative to the overall curl

type Dir = [number, number, number]; // [forward, up, toward his left], in his own space
const mix = (a: Dir, b: Dir, w: number): Dir => [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w];

type Rig = {
  bones: Record<string, THREE.Bone>;
  bind: [THREE.Bone, THREE.Quaternion][];
  morphs: THREE.Mesh[];
  side: number; // +1 if his left is +x in the model's own space
  fwd: number; // +1 if he faces +z in the model's own space
  palm: Record<string, number>; // sign that turns cross(along, across) into the palm direction
  headFwd: THREE.Vector3; // his facing direction, in the head bone's own space
  card: THREE.Mesh;
};

// Reused every frame instead of allocating (garbage collection pauses made scrolling stutter).
const pool = Array.from({ length: 192 }, () => new THREE.Vector3());
let next = 0;
const V = () => pool[(next = (next + 1) % pool.length)];
const P = (o: THREE.Object3D) => o.getWorldPosition(V());

const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _wq = new THREE.Quaternion();
const _pq = new THREE.Quaternion();

/** Rotate `bone` by q in world space; its children follow. */
function rotateWorld(bone: THREE.Object3D, q: THREE.Quaternion) {
  bone.getWorldQuaternion(_wq).premultiply(q);
  bone.parent!.getWorldQuaternion(_pq);
  bone.quaternion.copy(_pq.invert().multiply(_wq));
  bone.updateMatrixWorld(true);
}

/** Turn `bone` so that the direction to `child` points along `dir` (world, unit length). */
function aim(bone: THREE.Object3D, child: THREE.Object3D, dir: THREE.Vector3) {
  const from = P(child).sub(P(bone)).normalize();
  rotateWorld(bone, _q.setFromUnitVectors(from, dir));
}

/** Spin `bone` around `axis` (world) so that `from` lines up with `to`, both seen across that axis. */
function twist(bone: THREE.Object3D, axis: THREE.Vector3, from: THREE.Vector3, to: THREE.Vector3) {
  const f = from.projectOnPlane(axis).normalize();
  const t = to.projectOnPlane(axis).normalize();
  if (f.lengthSq() < 0.5 || t.lengthSq() < 0.5) return;
  rotateWorld(bone, _q.setFromUnitVectors(f, t));
}

export default function Umaid() {
  const { scene } = useGLTF(AVATAR);
  const avatar = useMemo(() => cloneSkinned(scene), [scene]); // own copy, so his pose starts from the T-pose
  const body = useRef<THREE.Group>(null!);
  const holder = useRef<THREE.Group>(null!);
  const rig = useRef<Rig | null>(null);
  const w = useRef({ point: 0, back: 0, give: 0, wave: 0 }); // how much of each gesture, eased

  useLayoutEffect(() => {
    const bones: Record<string, THREE.Bone> = {};
    const morphs: THREE.Mesh[] = [];
    avatar.traverse((o) => {
      if ((o as THREE.Bone).isBone) bones[o.name.replace(/^mixamorig:?/, "")] = o as THREE.Bone;
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.receiveShadow = true;
        m.castShadow = !/eye|cornea|teeth|lash/i.test(m.name); // tiny parts add nothing to his shadow
        m.frustumCulled = false; // posed, he no longer fits his T-pose bounds
        if (m.morphTargetDictionary) morphs.push(m);
      }
    });
    const bind: Rig["bind"] = Object.values(bones).map((b) => [b, b.quaternion.clone()]);
    body.current.updateMatrixWorld(true);
    const at = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());

    // which way is left and forward in the model's own space
    const local = (n: string) => avatar.worldToLocal(at(bones[n]));
    const side = Math.sign(local("LeftArm").x - local("RightArm").x) || 1;
    const fwd = Math.sign(local("LeftToeBase").z - local("LeftFoot").z) || 1;
    const down = new THREE.Vector3(0, -1, 0).transformDirection(avatar.matrixWorld);
    const forward = new THREE.Vector3(0, 0, fwd).transformDirection(avatar.matrixWorld);

    // in the T-pose palms face down: remember which cross-product sign gives "palm"
    const palm: Rig["palm"] = {};
    for (const S of ["Left", "Right"]) {
      const along = at(bones[`${S}HandMiddle1`]).sub(at(bones[`${S}Hand`]));
      const across = at(bones[`${S}HandIndex1`]).sub(at(bones[`${S}HandPinky1`]));
      palm[S] = along.cross(across).dot(down) > 0 ? 1 : -1;
    }
    const headFwd = forward.clone().applyQuaternion(bones.Head.getWorldQuaternion(new THREE.Quaternion()).invert());

    // sit him down: move him so his pelvis rests on the seat
    const hips = body.current.worldToLocal(at(bones.Hips));
    holder.current.position.add(SEAT.clone().sub(hips));

    // business card in his right hand
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.09, 0.003), new THREE.MeshStandardMaterial({ color: "#f4ecdd", roughness: 0.6 }));
    const s = bones.RightHand.getWorldScale(new THREE.Vector3()).x;
    card.scale.setScalar(1 / s);
    card.position.set(0, 0.1 / s, 0.02 / s);
    card.visible = false;
    bones.RightHand.add(card);

    rig.current = { bones, bind, morphs, side, fwd, palm, headFwd, card };
    return () => {
      bones.RightHand.remove(card);
      card.geometry.dispose();
      (card.material as THREE.Material).dispose();
      rig.current = null;
    };
  }, [avatar]);

  useFrame(({ clock, camera }, dt) => {
    const r = rig.current;
    // behind the shut door: skip drawing and posing him (but he is drawn while the loading screen warms up,
    // so his face shapes, skeleton and shadow are on the graphics chip before the door opens)
    body.current.visible = warmup.all || !roomHidden();
    if (!r || !body.current.visible) return;
    next = 0;
    const B = r.bones;
    const p = live.current;
    const t = clock.elapsedTime;
    const now = performance.now();
    const turned = smooth(range(p, ...T.turn));
    const typing = 1 - turned;

    // gestures from the conversation: point at the shelf (or over his shoulder at the screen), hand over the card, wave, nod
    const { act, panel, talk, say } = ui.get();
    const since = act ? now - act.at : 1e9;
    const pointing = act?.name === "point" && since < 2800;
    const behind = talk?.node === "skills";
    const ease = (k: keyof typeof w.current, on: boolean) => (w.current[k] = THREE.MathUtils.damp(w.current[k], on ? 1 : 0, 7, dt));
    const point = ease("point", pointing && !behind) * turned;
    const back = ease("back", pointing && behind) * turned;
    const give = ease("give", act?.name === "card" && (since < 2200 || panel === "contact")) * turned;
    const wave = ease("wave", act?.name === "wave" && since < 1900) * turned;
    const nod = act?.name === "nod" && since < 1300 ? Math.sin((since / 1300) * Math.PI * 3) * 0.08 * (1 - since / 1300) : 0;
    body.current.rotation.y = turned * 2.88; // swivel from the desk to the visitor

    // start from the T-pose every frame, then aim each bone, parents first
    for (const [b, q] of r.bind) b.quaternion.copy(q);
    avatar.updateMatrixWorld(true);
    const m = avatar.matrixWorld;
    const world = (d: Dir) => V().set(d[2] * r.side, d[1], d[0] * r.fwd).transformDirection(m);
    const go = (a: string, b: string, d: Dir) => aim(B[a], B[b], world(d));

    // torso: hunched a little over the keyboard, breathing
    const lean = 0.16 * typing + 0.03 + Math.sin(t * 1.7) * 0.012;
    go("Spine", "Spine1", [lean, 1, 0]);
    go("Spine1", "Spine2", [lean, 1, 0]);
    go("Spine2", "Neck", [lean * 0.5, 1, 0]);
    go("Neck", "Head", [0.1, 1, 0]);

    // head: looks down at the laptop while typing, then straight at the visitor
    const head = P(B.Head);
    const toVisitor = V().copy(camera.position).sub(head).normalize();
    const look = world([1, -0.5, 0]).lerp(toVisitor, turned);
    look.y += nod;
    look.normalize();
    const facing = V().copy(r.headFwd).applyQuaternion(B.Head.getWorldQuaternion(_wq));
    _q.setFromUnitVectors(facing, look);
    rotateWorld(B.Head, _q2.identity().slerp(_q, 0.85));

    for (const s of [1, -1]) {
      const S = s > 0 ? "Left" : "Right";
      go(`${S}UpLeg`, `${S}Leg`, [1, -0.08, 0.1 * s]);
      go(`${S}Leg`, `${S}Foot`, [0.12, -1, 0.02 * s]);
      go(`${S}Foot`, `${S}ToeBase`, [1, -0.35, 0.04 * s]);

      const tap = Math.sin(t * 14 + (s > 0 ? 0 : 1.9)) * typing;
      let arm = mix([0.5, -1, 0.16 * s], [0.25, -1, 0.12 * s], turned);
      let fore = mix([1, -0.08 + tap * 0.03, -0.24 * s], [1, -0.55, -0.15 * s], turned);
      let hand = mix([1, -0.3 + tap * 0.1, -0.05 * s], [1, -0.7, -0.05 * s], turned);
      let across: Dir = [0, 0, -s]; // from pinky to index: toward the middle of the body = palms down
      let curl = 0.35 + 0.25 * turned;
      if (s < 0) {
        // right hand: points out to his right (the shelf) or back over his shoulder (the screen),
        // holds out the card, or waves hello
        const sway = Math.sin(t * 11) * 0.35;
        arm = mix(mix(mix(mix(arm, [0.35, 0.25, -0.95], point), [-0.45, 0.8, -0.55], back), [0.85, -0.5, -0.08], give), [0.25, 0.55, -0.75], wave);
        fore = mix(mix(mix(mix(fore, [0.35, 0.25, -0.95], point), [-0.6, 0.6, -0.35], back), [1, 0.08, 0.12], give), [0.15, 1, -0.2 + sway], wave);
        hand = mix(mix(mix(mix(hand, [0.4, 0.2, -0.95], point), [-0.6, 0.55, -0.3], back), [1, 0, 0.05], give), [0.1, 1, -0.15 + sway], wave);
        across = mix(mix(mix(mix(across, [1, 0, 0], point), [0, 1, 0], back), [0, 1, 0], give), [0, 0, 1], wave);
        curl = curl * (1 - give) * (1 - wave) + 0.25 * give + 0.1 * wave;
      }
      go(`${S}Arm`, `${S}ForeArm`, arm);
      go(`${S}ForeArm`, `${S}Hand`, fore);
      // turn the forearm so the palm faces the right way
      const axis = P(B[`${S}Hand`]).sub(P(B[`${S}ForeArm`])).normalize();
      twist(B[`${S}ForeArm`], axis, P(B[`${S}HandIndex1`]).sub(P(B[`${S}HandPinky1`])), world(across));
      go(`${S}Hand`, `${S}HandMiddle1`, hand);

      // fingers bend toward the palm; typing fingers tap; the pointing index finger stays straight
      const along = P(B[`${S}HandMiddle1`]).sub(P(B[`${S}Hand`])).normalize();
      const palmDir = V()
        .copy(along)
        .cross(P(B[`${S}HandIndex1`]).sub(P(B[`${S}HandPinky1`])))
        .normalize()
        .multiplyScalar(r.palm[S]);
      FINGERS.forEach((f, i) => {
        const pointing = s < 0 && (point > 0.5 || back > 0.5) && wave < 0.5;
        const c = pointing ? (f === "Index" ? 0 : 1.5) : curl + Math.sin(t * 20 + i * 1.3) * 0.15 * typing;
        for (let k = 1; k <= 3; k++) {
          const bend = Math.tan(Math.min(1.3, c * CURL[k - 1]));
          aim(B[`${S}Hand${f}${k}`], B[`${S}Hand${f}${k + 1}`], V().copy(along).addScaledVector(palmDir, bend).normalize());
        }
      });
    }

    // face: blinks, talks, smiles once facing you. With the voiceover on, his mouth moves while his voice sounds;
    // otherwise while his line types out (or when he's clicked)
    const node = talk ? NODES[talk.node] : null;
    const speaking = voice.active
      ? voice.talking
      : DIALOGUE.some((l) => l.who === PROFILE.firstName && p >= l.from && p < l.from + (l.to - l.from) * 0.6) ||
        (!!say && now - say.at < 2400) ||
        (!!node && !!talk && now - talk.at < (node.say.length / TYPE_SPEED) * 1000);
    const jaw = speaking ? 0.1 + 0.3 * Math.abs(Math.sin(t * 11) * Math.sin(t * 3.1 + 1)) : 0;
    const blinkAt = t % 4.3;
    const blink = blinkAt < 0.16 ? Math.sin((blinkAt / 0.16) * Math.PI) : 0;
    const morph = (name: string, v: number) => {
      for (const mesh of r.morphs) {
        const i = mesh.morphTargetDictionary![name];
        if (i !== undefined) mesh.morphTargetInfluences![i] = v;
      }
    };
    morph("jawOpen", jaw);
    morph("eyeBlinkLeft", blink);
    morph("eyeBlinkRight", blink);
    morph("mouthSmileLeft", 0.3 * turned + 0.3 * wave);
    morph("mouthSmileRight", 0.3 * turned + 0.3 * wave);
    r.card.visible = give > 0.02;
  });

  return (
    <group ref={body} position={[1.5, 0, -5.5]}>
      <OfficeChair />
      <group ref={holder} rotation-y={Math.PI}>
        <primitive object={avatar} />
      </group>
      {/* invisible box to click him (raycasting his skinned mesh would be slow) */}
      <Interactive name="umaid" label={`${PROFILE.firstName} · say hi`} pop={1.0} onSelect={greet}>
        <mesh position={[0, 0.98, 0.06]}>
          {/* rounded, so its corners don't catch clicks meant for the lamp behind him */}
          <cylinderGeometry args={[0.18, 0.2, 0.95, 16]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </Interactive>
    </group>
  );
}
