"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { palette } from "./palette";

// Room footprint: x and z run from -3.5 to 3.5. Back wall at z = -3.5, left wall at x = -3.5.
const SIZE = 7;
const HALF = SIZE / 2;
const WALL_H = 4.2;
const WALL_T = 0.22;

/** Plain wood floor: a flat colour with faint plank seams, drawn on a canvas. */
function useFloorTexture() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = palette.floor;
    ctx.fillRect(0, 0, 512, 512);
    const plank = 512 / 8;
    for (let i = 0; i < 8; i++) {
      // tiny tone variation per plank
      ctx.fillStyle = `rgba(255,255,255,${0.012 + ((i * 37) % 5) * 0.006})`;
      ctx.fillRect(i * plank, 0, plank, 512);
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(i * plank, 0, 2, 512);
      // staggered end joints
      const y = ((i * 173) % 512) | 0;
      ctx.fillRect(i * plank, y, plank, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }, []);
}

function Box({
  size,
  position,
  color,
  roughness = 0.85,
  castShadow = false,
  receiveShadow = true
}: {
  size: [number, number, number];
  position: [number, number, number];
  color: string;
  roughness?: number;
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  return (
    <mesh position={position} castShadow={castShadow} receiveShadow={receiveShadow}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={roughness} />
    </mesh>
  );
}

/** A plain four-pane window on the left wall, looking out at the night. */
function Window() {
  const z = 1.3;
  const y = 2.45;
  const w = 1.5;
  const h = 1.7;
  const x = -HALF + WALL_T / 2 + 0.02;
  const frame = "#C9C3B8";
  const t = 0.07;
  return (
    <group position={[x, y, z]}>
      {/* night sky glass */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[0.005, 0, 0]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#152038" emissive="#2B4470" emissiveIntensity={0.55} roughness={0.2} />
      </mesh>
      {/* frame */}
      <Box size={[0.08, t, w + t]} position={[0.03, h / 2, 0]} color={frame} castShadow />
      <Box size={[0.08, t, w + t]} position={[0.03, -h / 2, 0]} color={frame} castShadow />
      <Box size={[0.08, h, t]} position={[0.03, 0, w / 2]} color={frame} castShadow />
      <Box size={[0.08, h, t]} position={[0.03, 0, -w / 2]} color={frame} castShadow />
      {/* mullions */}
      <Box size={[0.05, 0.04, w]} position={[0.03, 0, 0]} color={frame} />
      <Box size={[0.05, h, 0.04]} position={[0.03, 0, 0]} color={frame} />
      {/* sill */}
      <Box size={[0.22, 0.05, w + 0.24]} position={[0.1, -h / 2 - 0.06, 0]} color={frame} castShadow />
    </group>
  );
}

/** Wall lamp on the back wall: the room's warm key light. */
export const LAMP_POSITION: [number, number, number] = [0.5, 3.05, -HALF + WALL_T / 2 + 0.34];

function WallLamp() {
  const [x, y] = LAMP_POSITION;
  const wallZ = -HALF + WALL_T / 2;
  return (
    <group position={[x, y, wallZ]}>
      {/* back plate */}
      <mesh position={[0, 0.05, 0.02]} castShadow>
        <boxGeometry args={[0.16, 0.26, 0.04]} />
        <meshStandardMaterial color="#1C1E22" roughness={0.5} metalness={0.4} />
      </mesh>
      {/* arm */}
      <mesh position={[0, 0.1, 0.17]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 0.3, 10]} />
        <meshStandardMaterial color="#1C1E22" roughness={0.5} metalness={0.4} />
      </mesh>
      {/* shade, open at the bottom: matte grey outside, lit warm inside */}
      <mesh position={[0, 0.03, 0.34]} castShadow>
        <cylinderGeometry args={[0.1, 0.2, 0.22, 24, 1, true]} />
        <meshStandardMaterial color="#5A5F6A" roughness={0.6} metalness={0.2} side={THREE.FrontSide} />
      </mesh>
      <mesh position={[0, 0.03, 0.34]}>
        <cylinderGeometry args={[0.099, 0.199, 0.22, 24, 1, true]} />
        <meshStandardMaterial
          color="#3A2A18"
          emissive={palette.lamp}
          emissiveIntensity={0.9}
          side={THREE.BackSide}
          toneMapped={false}
        />
      </mesh>
      {/* bulb */}
      <mesh position={[0, -0.04, 0.34]}>
        <sphereGeometry args={[0.07, 16, 12]} />
        <meshStandardMaterial color={palette.lamp} emissive={palette.lamp} emissiveIntensity={4} toneMapped={false} />
      </mesh>
    </group>
  );
}

export default function Room() {
  const floorTex = useFloorTexture();
  return (
    <group>
      {/* floor slab */}
      <mesh position={[0, -0.15, 0]} receiveShadow>
        <boxGeometry args={[SIZE + WALL_T, 0.3, SIZE + WALL_T]} />
        <meshStandardMaterial attach="material-0" color="#2E251F" roughness={0.9} />
        <meshStandardMaterial attach="material-1" color="#2E251F" roughness={0.9} />
        <meshStandardMaterial attach="material-2" map={floorTex} roughness={0.78} />
        <meshStandardMaterial attach="material-3" color="#2E251F" roughness={0.9} />
        <meshStandardMaterial attach="material-4" color="#3A2F27" roughness={0.9} />
        <meshStandardMaterial attach="material-5" color="#3A2F27" roughness={0.9} />
      </mesh>

      {/* walls */}
      <Box size={[SIZE + WALL_T, WALL_H, WALL_T]} position={[0, WALL_H / 2, -HALF]} color={palette.wall} />
      <Box size={[WALL_T, WALL_H, SIZE + WALL_T]} position={[-HALF, WALL_H / 2, 0]} color={palette.wall} />

      {/* baseboards */}
      <Box size={[SIZE, 0.12, 0.03]} position={[0.1, 0.06, -HALF + WALL_T / 2 + 0.015]} color={palette.wallTrim} />
      <Box size={[0.03, 0.12, SIZE]} position={[-HALF + WALL_T / 2 + 0.015, 0.06, 0.1]} color={palette.wallTrim} />

      {/* plain rug */}
      <mesh position={[0.7, 0.012, 1.0]} receiveShadow>
        <boxGeometry args={[3.6, 0.024, 2.5]} />
        <meshStandardMaterial color={palette.rug} roughness={1} />
      </mesh>

      <Window />
      <WallLamp />
    </group>
  );
}
