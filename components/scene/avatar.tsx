"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import * as THREE from "three";
import { palette } from "./palette";
import { play } from "./sfx";
import type { Hotspot } from "./sections";

/*
  A small lab robot the visitor can walk around the room. Built from primitives; never the portrait.
  It only animates while moving, so the room still renders nothing while idle (frameloop "demand").
*/

type Rect = [x0: number, x1: number, z0: number, z1: number];

// Floor footprints of furniture (room coordinates), padded slightly by the avatar radius at test time
const OBSTACLES: Rect[] = [
  [-0.2, 2.4, -3.4, -2.38], // desk
  [0.72, 1.28, -2.22, -1.68], // chair
  [-3.4, -2.6, -0.92, 1.72], // lab bench
  [-3.4, -3.0, 1.88, 3.22], // bookshelf
  [-3.2, -2.7, -3.2, -2.7], // plant
  [2.86, 3.24, -3.2, -2.8], // floor lamp
  [2.6, 3.2, -0.55, 0.05], // side table
  [2.46, 2.74, -2.09, -1.81], // bin
  [2.7, 3.32, 2.7, 3.32], // boxes
  [2.08, 3.42, 0.73, 2.07], // console crate with the TV (1.2 x 0.7, rotated 45 degrees, approximated)
  [-2.48, -2.12, -0.03, 0.33] // stool
];
const BOUNDS = { x0: -3.16, x1: 3.3, z0: -3.16, z1: 3.3 };
const SCALE = 1.3; // robot size in the overview
const RADIUS = 0.26; // collision radius, matched to the scaled robot
const SPEED = 2.3; // units per second
export const NEAR_DISTANCE = 0.85;

/** Where to stand to use each object. */
export const STAND: Record<Hotspot["id"], [number, number]> = {
  intro: [-2.2, -1.3],
  about: [-2.55, -1.95],
  projects: [0.45, -1.95],
  console: [1.75, 2.25],
  bloodmatcher: [2.25, 0.15],
  experience: [-1.75, -2.2],
  background: [-2.15, 0.75],
  skills: [1.85, -1.75],
  github: [2.05, -1.95],
  contact: [-0.05, -2.05]
};

// Screen-aligned movement in the isometric view (camera looks along -x,-z)
const SCREEN_UP = new THREE.Vector2(-1, -1).normalize();
const SCREEN_RIGHT = new THREE.Vector2(1, -1).normalize();

function resolve(p: THREE.Vector2) {
  p.x = THREE.MathUtils.clamp(p.x, BOUNDS.x0 + RADIUS, BOUNDS.x1 - RADIUS);
  p.y = THREE.MathUtils.clamp(p.y, BOUNDS.z0 + RADIUS, BOUNDS.z1 - RADIUS);
  for (const [x0, x1, z0, z1] of OBSTACLES) {
    const cx = THREE.MathUtils.clamp(p.x, x0, x1);
    const cz = THREE.MathUtils.clamp(p.y, z0, z1);
    const dx = p.x - cx;
    const dz = p.y - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 >= RADIUS * RADIUS) continue;
    if (d2 > 1e-8) {
      const d = Math.sqrt(d2);
      p.x = cx + (dx / d) * RADIUS;
      p.y = cz + (dz / d) * RADIUS;
    } else {
      // centre inside the rectangle: push out along the shortest axis
      const push = [p.x - x0 + RADIUS, x1 - p.x + RADIUS, p.y - z0 + RADIUS, z1 - p.y + RADIUS];
      const m = Math.min(...push);
      if (m === push[0]) p.x = x0 - RADIUS;
      else if (m === push[1]) p.x = x1 + RADIUS;
      else if (m === push[2]) p.y = z0 - RADIUS;
      else p.y = z1 + RADIUS;
    }
  }
  return p;
}

export type AvatarHandle = {
  walkTo: (x: number, z: number) => void;
  walkToObject: (id: Hotspot["id"]) => void;
  position: () => [number, number];
};

const MOVE_KEYS: Record<string, [number, number]> = {
  w: [0, 1],
  arrowup: [0, 1],
  s: [0, -1],
  arrowdown: [0, -1],
  a: [-1, 0],
  arrowleft: [-1, 0],
  d: [1, 0],
  arrowright: [1, 0]
};

export const Avatar = forwardRef<
  AvatarHandle,
  {
    enabled: boolean; // keyboard movement allowed (overview, no panel, no game)
    onNear: (id: Hotspot["id"] | null) => void;
    onUse: () => void;
  }
>(function Avatar({ enabled, onNear, onUse }, ref) {
  const group = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const pos = useRef(new THREE.Vector2(0.55, 1.2));
  const target = useRef<THREE.Vector2 | null>(null);
  const keys = useRef(new Set<string>());
  const heading = useRef(Math.PI / 4);
  const stuck = useRef(0);
  const near = useRef<Hotspot["id"] | null>(null);
  const walkPhase = useRef(0);
  const invalidate = useThree((s) => s.invalidate);

  const mats = useMemo(
    () => ({
      shell: new THREE.MeshStandardMaterial({ color: "#C9CDD6", roughness: 0.45, metalness: 0.15 }),
      dark: new THREE.MeshStandardMaterial({ color: "#2B2E34", roughness: 0.5 }),
      visor: new THREE.MeshStandardMaterial({ color: "#3A2A10", emissive: palette.lamp, emissiveIntensity: 0.9, roughness: 0.3 })
    }),
    []
  );

  const updateNear = () => {
    let best: Hotspot["id"] | null = null;
    let bestD = NEAR_DISTANCE;
    for (const [id, [sx, sz]] of Object.entries(STAND) as [Hotspot["id"], [number, number]][]) {
      const d = Math.hypot(pos.current.x - sx, pos.current.y - sz);
      if (d < bestD) {
        bestD = d;
        best = id;
      }
    }
    if (best !== near.current) {
      near.current = best;
      onNear(best);
      if (best) play("hover");
    }
  };

  useImperativeHandle(ref, () => ({
    walkTo: (x, z) => {
      target.current = resolve(new THREE.Vector2(x, z));
      stuck.current = 0;
      invalidate();
    },
    walkToObject: (id) => {
      const [x, z] = STAND[id];
      target.current = new THREE.Vector2(x, z);
      stuck.current = 0;
      invalidate();
    },
    position: () => [pos.current.x, pos.current.y]
  }));

  // test hook (development builds only)
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const w = window as unknown as { __walkTo?: (x: number, z: number) => void };
    w.__walkTo = (x, z) => {
      target.current = resolve(new THREE.Vector2(x, z));
      stuck.current = 0;
      invalidate();
    };
    return () => {
      delete w.__walkTo;
    };
  }, [invalidate]);

  // Keyboard: WASD / arrows move relative to the screen; E uses the nearby object
  useEffect(() => {
    if (!enabled) {
      keys.current.clear();
      return;
    }
    const typing = (el: Element | null) =>
      !!el && (el.closest("input, textarea, select, [contenteditable], .scene-panel, .game-overlay") !== null);
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(document.activeElement)) return;
      const k = e.key.toLowerCase();
      if (k in MOVE_KEYS) {
        e.preventDefault();
        keys.current.add(k);
        target.current = null;
        invalidate();
      } else if (k === "e" && near.current) {
        e.preventDefault();
        onUse();
      }
    };
    const up = (e: KeyboardEvent) => {
      keys.current.delete(e.key.toLowerCase());
    };
    const blur = () => keys.current.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [enabled, invalidate, onUse]);

  useFrame((_, rawDelta) => {
    const g = group.current;
    if (!g) return;
    const delta = Math.min(rawDelta, 0.1); // keep walking speed sensible even at low frame rates
    const move = new THREE.Vector2();
    for (const k of keys.current) {
      const [r, u] = MOVE_KEYS[k];
      move.addScaledVector(SCREEN_RIGHT, r).addScaledVector(SCREEN_UP, u);
    }
    if (move.lengthSq() === 0 && target.current) {
      move.subVectors(target.current, pos.current);
      if (move.length() < 0.05) {
        target.current = null;
        move.set(0, 0);
      }
    }
    const moving = move.lengthSq() > 0;
    if (moving) {
      move.normalize();
      const before = pos.current.clone();
      const step = Math.min(SPEED * delta, target.current ? pos.current.distanceTo(target.current) : Infinity);
      pos.current.addScaledVector(move, step);
      resolve(pos.current);
      // give up on a click target we cannot reach (blocked by furniture)
      if (target.current && before.distanceTo(pos.current) < step * 0.2) {
        stuck.current += delta;
        if (stuck.current > 0.35) target.current = null;
      } else stuck.current = 0;
      heading.current = Math.atan2(move.x, move.y);
      const prevPhase = walkPhase.current;
      walkPhase.current += delta * 11;
      // a footstep on every half stride (sfx itself rate-limits steps)
      if (Math.floor(prevPhase / Math.PI) !== Math.floor(walkPhase.current / Math.PI)) play("step");
      updateNear();
    }
    g.position.set(pos.current.x, 0, pos.current.y);
    // test hook (development builds only): lets automated checks read where the avatar is
    if (process.env.NODE_ENV !== "production") (window as unknown as { __avatar?: number[] }).__avatar = [+pos.current.x.toFixed(2), +pos.current.y.toFixed(2)];
    // smooth turn towards the heading
    const dy = Math.atan2(Math.sin(heading.current - g.rotation.y), Math.cos(heading.current - g.rotation.y));
    if (Math.abs(dy) < 0.02) g.rotation.y = heading.current;
    else g.rotation.y += dy * Math.min(1, delta * 12);
    if (body.current) {
      body.current.position.y = moving ? Math.abs(Math.sin(walkPhase.current)) * 0.035 : 0;
      body.current.rotation.z = moving ? Math.sin(walkPhase.current) * 0.06 : 0;
    }
    // keep rendering only while something is still changing
    if (moving || Math.abs(dy) >= 0.02) invalidate();
  });

  return (
    <group ref={group} position={[pos.current.x, 0, pos.current.y]} rotation={[0, heading.current, 0]}>
      {/* soft contact shadow disc (cheap, no extra light) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <circleGeometry args={[0.26, 20]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.28} depthWrite={false} />
      </mesh>
      <group ref={body} scale={SCALE}>
        {/* wheels / base */}
        <mesh material={mats.dark} position={[0, 0.06, 0]} castShadow>
          <cylinderGeometry args={[0.13, 0.15, 0.1, 18]} />
        </mesh>
        {/* body */}
        <mesh material={mats.shell} position={[0, 0.3, 0]} castShadow>
          <capsuleGeometry args={[0.12, 0.2, 6, 14]} />
        </mesh>
        {/* head */}
        <mesh material={mats.shell} position={[0, 0.6, 0]} castShadow>
          <sphereGeometry args={[0.13, 18, 14]} />
        </mesh>
        {/* amber visor, facing forward (+z) */}
        <mesh material={mats.visor} position={[0, 0.61, 0.085]}>
          <boxGeometry args={[0.15, 0.05, 0.08]} />
        </mesh>
        {/* antenna */}
        <mesh material={mats.dark} position={[0, 0.78, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.1, 6]} />
        </mesh>
        <mesh material={mats.visor} position={[0, 0.84, 0]}>
          <sphereGeometry args={[0.02, 8, 6]} />
        </mesh>
      </group>
    </group>
  );
});
