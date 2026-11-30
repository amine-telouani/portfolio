"use client";

import { RoundedBox } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { bloodMatcherTexture, clockTexture } from "./textures";

/*
  Neutral decor that fills the room. Every static prop is baked into ONE vertex-coloured mesh,
  so the whole set costs a single draw call (plus one in the shadow pass) instead of ~120.
  Nothing here carries text except the BloodMatcher tablet, whose labels come from the project's frontend.
*/

type V3 = [number, number, number];
type Part = { geo: THREE.BufferGeometry; color: string; pos: V3; rot?: V3; scale?: V3 };

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt: number, rb: number, h: number, seg = 16) => new THREE.CylinderGeometry(rt, rb, h, seg);
const sphere = (r: number, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h);

function bake(parts: Part[]) {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const c = new THREE.Color();
  const geos = parts.map(({ geo, color, pos, rot = [0, 0, 0], scale = [1, 1, 1] }) => {
    q.setFromEuler(new THREE.Euler(...rot));
    m.compose(new THREE.Vector3(...pos), q, new THREE.Vector3(...scale));
    const clone = geo.clone().applyMatrix4(m);
    c.set(color);
    const n = clone.attributes.position.count;
    const colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    clone.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return clone;
  });
  const merged = mergeGeometries(geos, false);
  geos.forEach((g) => g.dispose());
  return merged;
}

/* ---- prop builders: each returns parts in room coordinates ---- */

function plant(x: number, z: number): Part[] {
  const leaves: Part[] = [];
  const greens = ["#3F6B4A", "#4C7D55", "#36603F", "#5A8A5F"];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const r = 0.13 + (i % 3) * 0.04;
    leaves.push({
      geo: sphere(0.17, 10, 6),
      color: greens[i % 4],
      pos: [x + Math.cos(a) * r, 0.78 + (i % 3) * 0.14, z + Math.sin(a) * r],
      scale: [0.55, 1.25, 0.28],
      rot: [0.35 * Math.sin(a), -a, 0.35 * Math.cos(a)]
    });
  }
  return [
    { geo: cyl(0.2, 0.15, 0.42, 20), color: "#B9A898", pos: [x, 0.21, z] },
    { geo: cyl(0.19, 0.19, 0.02, 20), color: "#3A2C22", pos: [x, 0.41, z] },
    { geo: cyl(0.015, 0.02, 0.5, 6), color: "#4A3B2A", pos: [x, 0.62, z] },
    ...leaves
  ];
}

function floorLamp(x: number, z: number): Part[] {
  return [
    { geo: cyl(0.17, 0.19, 0.03, 20), color: "#2B2E34", pos: [x, 0.015, z] },
    { geo: cyl(0.014, 0.014, 1.55, 8), color: "#2B2E34", pos: [x, 0.8, z] }
  ];
}

function sideTable(x: number, z: number): Part[] {
  const h = 0.56;
  const legs: Part[] = [-1, 1].flatMap((sx) =>
    [-1, 1].map((sz) => ({ geo: box(0.035, h - 0.03, 0.035), color: "#5C4535", pos: [x + sx * 0.24, (h - 0.03) / 2, z + sz * 0.24] as V3 }))
  );
  return [
    { geo: box(0.58, 0.035, 0.58), color: "#8A6A4F", pos: [x, h - 0.017, z] },
    { geo: box(0.5, 0.02, 0.5), color: "#5C4535", pos: [x, 0.16, z] },
    ...legs,
    // books on the lower shelf
    { geo: box(0.26, 0.05, 0.19), color: "#3E5A7A", pos: [x - 0.05, 0.195, z] },
    { geo: box(0.24, 0.045, 0.18), color: "#B9A898", pos: [x - 0.04, 0.243, z + 0.01], rot: [0, 0.2, 0] },
    // mug on top
    { geo: cyl(0.045, 0.04, 0.1, 14), color: "#E8E4DA", pos: [x - 0.17, h + 0.05, z + 0.15] },
    { geo: new THREE.TorusGeometry(0.03, 0.009, 6, 12), color: "#E8E4DA", pos: [x - 0.12, h + 0.055, z + 0.15], rot: [0, 0, 0] },
    // two books stacked on top, behind the tablet (away from the camera)
    { geo: box(0.2, 0.04, 0.15), color: "#7A4E3E", pos: [x - 0.15, h + 0.04, z - 0.15], rot: [0, 0.5, 0] },
    { geo: box(0.18, 0.035, 0.14), color: "#4E6B57", pos: [x - 0.15, h + 0.077, z - 0.14], rot: [0, 0.7, 0] }
  ];
}

function bookshelf(x: number, z: number, len: number): Part[] {
  const h = 1.05;
  const d = 0.32;
  const parts: Part[] = [
    { geo: box(d, h, 0.03), color: "#5C4535", pos: [x, h / 2, z - len / 2] },
    { geo: box(d, h, 0.03), color: "#5C4535", pos: [x, h / 2, z + len / 2] },
    { geo: box(0.02, h, len), color: "#4A382B", pos: [x - d / 2 + 0.01, h / 2, z] }
  ];
  const shelves = [0.02, 0.36, 0.7, h - 0.015];
  for (const y of shelves) parts.push({ geo: box(d, 0.03, len), color: "#6E5442", pos: [x, y, z] });
  const colors = ["#3E5A7A", "#7A4E3E", "#4E6B57", "#B9A898", "#6A5F7E", "#8C7B5E", "#3B4150", "#A35B4E"];
  // plain books, no titles
  [0.38, 0.72].forEach((shelfY, row) => {
    let zz = z - len / 2 + 0.06;
    let i = row * 3;
    while (zz < z + len / 2 - 0.12 - row * 0.25) {
      const t = 0.035 + ((i * 7) % 4) * 0.008;
      const bh = 0.2 + ((i * 5) % 3) * 0.03;
      parts.push({ geo: box(0.2, bh, t), color: colors[i % colors.length], pos: [x + 0.02, shelfY + 0.015 + bh / 2, zz + t / 2] });
      zz += t + 0.006;
      i++;
    }
  });
  // a leaning pair and a small box on the bottom shelf
  parts.push({ geo: box(0.2, 0.24, 0.04), color: "#8C7B5E", pos: [x + 0.02, 0.17, z + len / 2 - 0.2], rot: [0.28, 0, 0] });
  parts.push({ geo: box(0.24, 0.18, 0.3), color: "#B9A898", pos: [x + 0.01, 0.125, z - len / 2 + 0.25] });
  return parts;
}

function stool(x: number, z: number): Part[] {
  const legs: Part[] = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2;
    return { geo: cyl(0.014, 0.014, 0.62, 6), color: "#2B2E34", pos: [x + Math.cos(a) * 0.12, 0.31, z + Math.sin(a) * 0.12] as V3, rot: [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12] as V3 };
  });
  return [
    { geo: cyl(0.17, 0.16, 0.05, 20), color: "#3B4150", pos: [x, 0.64, z] },
    { geo: new THREE.TorusGeometry(0.12, 0.008, 6, 20), color: "#2B2E34", pos: [x, 0.25, z], rot: [Math.PI / 2, 0, 0] },
    ...legs
  ];
}

function bin(x: number, z: number): Part[] {
  return [
    { geo: cyl(0.13, 0.11, 0.3, 18), color: "#5A5F6A", pos: [x, 0.15, z] },
    { geo: box(0.1, 0.06, 0.1), color: "#E8E4DA", pos: [x + 0.02, 0.31, z - 0.01], rot: [0.3, 0.5, 0.2] }
  ];
}

function boxes(x: number, z: number): Part[] {
  const kraft = "#A88A66";
  return [
    { geo: box(0.55, 0.38, 0.45), color: kraft, pos: [x, 0.19, z], rot: [0, 0.12, 0] },
    { geo: box(0.42, 0.3, 0.36), color: "#B89A74", pos: [x - 0.02, 0.53, z + 0.02], rot: [0, -0.18, 0] },
    { geo: box(0.3, 0.02, 0.36), color: "#8E7254", pos: [x - 0.02, 0.69, z + 0.02], rot: [0, -0.18, 0] }
  ];
}

function powerStrip(): Part[] {
  // under the desk, against the back wall
  return [
    { geo: box(0.32, 0.04, 0.07), color: "#E8E4DA", pos: [1.55, 0.02, -3.2] },
    { geo: cyl(0.007, 0.007, 0.72, 6), color: "#1C1E22", pos: [1.25, 0.39, -3.3], rot: [0, 0, 0.05] },
    { geo: cyl(0.007, 0.007, 0.72, 6), color: "#1C1E22", pos: [1.85, 0.39, -3.3], rot: [0, 0, -0.05] },
    { geo: cyl(0.007, 0.007, 0.5, 6), color: "#1C1E22", pos: [1.5, 0.01, -2.95], rot: [Math.PI / 2, 0, 0.3] }
  ];
}

const DECOR_MATERIAL = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 });

/** All static decor as one merged mesh. */
export function Decor() {
  const geometry = useMemo(
    () =>
      bake([
        ...plant(-2.95, -2.95),
        ...floorLamp(3.05, -3.0),
        ...sideTable(2.9, -0.25),
        ...bookshelf(-3.18, 2.55, 1.3),
        ...stool(-2.3, 0.15),
        ...bin(2.6, -1.95),
        ...boxes(3.0, 3.0),
        ...powerStrip()
      ]),
    []
  );
  return <mesh geometry={geometry} material={DECOR_MATERIAL} castShadow receiveShadow />;
}

/** Pieces that need their own material: lamp shade glow and the clock face. */
export function DecorExtras() {
  const clock = useMemo(() => clockTexture(), []);
  return (
    <>
      {/* floor lamp shade, softly lit from inside */}
      <mesh position={[3.05, 1.62, -3.0]}>
        <cylinderGeometry args={[0.16, 0.22, 0.28, 24, 1, true]} />
        <meshStandardMaterial color="#E9DFCF" emissive="#FFB23F" emissiveIntensity={0.55} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
      {/* wall clock on the left wall, above the lab bench */}
      <group position={[-3.39 + 0.03, 3.15, -0.45]} rotation={[0, Math.PI / 2, 0]}>
        <mesh>
          <cylinderGeometry args={[0.22, 0.22, 0.04, 32]} />
          <meshStandardMaterial color="#2B2E34" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.021]}>
          <circleGeometry args={[0.195, 32]} />
          <meshStandardMaterial map={clock} roughness={0.6} />
        </mesh>
      </group>
    </>
  );
}

/* ---------- BloodMatcher tablet (clickable) on the side table ---------- */

export const TABLET_SPOT: V3 = [2.9, 0.56, -0.25];

export function BloodMatcherTablet() {
  const tex = useMemo(() => bloodMatcherTexture(), []);
  const [x, y, z] = TABLET_SPOT;
  return (
    <group position={[x + 0.05, y, z + 0.02]} rotation={[0, Math.PI / 4, 0]}>
      {/* stand */}
      <mesh position={[0, 0.012, 0]} castShadow>
        <boxGeometry args={[0.22, 0.024, 0.14]} />
        <meshStandardMaterial color="#2B2E34" roughness={0.5} metalness={0.4} />
      </mesh>
      <group position={[0, 0.17, -0.02]} rotation={[-0.32, 0, 0]}>
        <RoundedBox args={[0.42, 0.29, 0.018]} radius={0.012} castShadow>
          <meshStandardMaterial color="#1C1E22" roughness={0.4} />
        </RoundedBox>
        <mesh position={[0, 0, 0.0095]}>
          <planeGeometry args={[0.39, 0.26]} />
          <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.8} roughness={1} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/** Small amber star on the whiteboard frame, shown once every section has been found. No light, just emissive. */
export function RewardStar({ visible }: { visible: boolean }) {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.1 : 0.042;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, { depth: 0.015, bevelEnabled: false });
  }, []);
  return (
    <mesh geometry={geometry} position={[-0.84, 2.56, -3.34]} visible={visible}>
      <meshStandardMaterial color="#5A3A08" emissive="#FFB23F" emissiveIntensity={1.4} toneMapped={false} />
    </mesh>
  );
}
