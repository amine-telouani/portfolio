"use client";

import { RoundedBox } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { palette } from "./palette";
import { TV_SCREEN, TvScreen } from "./tv";
import { hero } from "../../content/portfolio-data";
import {
  badgeTexture,
  posterTexture,
  cartridgeTexture,
  laptopTexture,
  monitorTexture,
  spineTexture,
  whiteboardTexture
} from "./textures";

type V3 = [number, number, number];

// Shared materials, created once
const mat = {
  wood: new THREE.MeshStandardMaterial({ color: "#8A6A4F", roughness: 0.7 }),
  woodDark: new THREE.MeshStandardMaterial({ color: "#5C4535", roughness: 0.75 }),
  metal: new THREE.MeshStandardMaterial({ color: "#2B2E34", roughness: 0.45, metalness: 0.6 }),
  metalLight: new THREE.MeshStandardMaterial({ color: "#7D838C", roughness: 0.5, metalness: 0.3 }),
  plastic: new THREE.MeshStandardMaterial({ color: "#2F3238", roughness: 0.55 }),
  plasticLight: new THREE.MeshStandardMaterial({ color: "#B9B6AE", roughness: 0.6 }),
  benchTop: new THREE.MeshStandardMaterial({ color: "#3C424B", roughness: 0.35 }),
  benchBody: new THREE.MeshStandardMaterial({ color: "#C7CBD1", roughness: 0.6 }),
  glass: new THREE.MeshStandardMaterial({ color: "#CFE8EE", roughness: 0.08, transparent: true, opacity: 0.32 }),
  liquidCyan: new THREE.MeshStandardMaterial({ color: "#5CE1E6", emissive: "#5CE1E6", emissiveIntensity: 0.35, roughness: 0.2 }),
  liquidAmber: new THREE.MeshStandardMaterial({ color: "#FFB23F", emissive: "#FFB23F", emissiveIntensity: 0.25, roughness: 0.2 }),
  paper: new THREE.MeshStandardMaterial({ color: "#E8E4DA", roughness: 0.9 }),
  fabric: new THREE.MeshStandardMaterial({ color: "#3B4150", roughness: 0.95 })
};

function Part({ geo, material, position, rotation, shadow = true }: { geo: THREE.BufferGeometry; material: THREE.Material; position: V3; rotation?: V3; shadow?: boolean }) {
  return <mesh geometry={geo} material={material} position={position} rotation={rotation} castShadow={shadow} receiveShadow />;
}

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const cyl = (rt: number, rb: number, h: number, seg = 20) => new THREE.CylinderGeometry(rt, rb, h, seg);

/** An emissive screen showing a generated texture. */
function Screen({ texture, size, position, rotation, intensity = 1.1 }: { texture: THREE.Texture; size: [number, number]; position: V3; rotation?: V3; intensity?: number }) {
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={size} />
      <meshStandardMaterial map={texture} emissiveMap={texture} emissive="#ffffff" emissiveIntensity={intensity} roughness={1} metalness={0} toneMapped={false} />
    </mesh>
  );
}

/* ---------- Desk area (back wall) ---------- */

export const DESK = { x: 1.1, z: -2.85, w: 2.6, d: 0.9, h: 0.78 };

export function Desk() {
  const { x, z, w, d, h } = DESK;
  const legGeo = useMemo(() => box(0.06, h - 0.04, 0.06), [h]);
  return (
    <group position={[x, 0, z]}>
      <RoundedBox args={[w, 0.05, d]} radius={0.015} position={[0, h - 0.025, 0]} material={mat.wood} castShadow receiveShadow />
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <Part key={`${sx}${sz}`} geo={legGeo} material={mat.metal} position={[sx * (w / 2 - 0.08), (h - 0.04) / 2, sz * (d / 2 - 0.08)]} />
        ))
      )}
      {/* drawer unit */}
      <Part geo={box(0.5, 0.5, d - 0.12)} material={mat.woodDark} position={[-w / 2 + 0.36, 0.45, 0]} />
    </group>
  );
}

export function Monitor() {
  const tex = useMemo(() => monitorTexture(), []);
  const y = DESK.h;
  return (
    <group position={[1.0, y, -3.1]}>
      <Part geo={box(0.32, 0.02, 0.2)} material={mat.metal} position={[0, 0.01, 0.02]} />
      <Part geo={box(0.05, 0.36, 0.04)} material={mat.metal} position={[0, 0.2, -0.02]} />
      <RoundedBox args={[1.12, 0.66, 0.05]} radius={0.015} position={[0, 0.5, 0.01]} material={mat.plastic} castShadow />
      <Screen texture={tex} size={[1.06, 0.6]} position={[0, 0.5, 0.037]} intensity={0.82} />
      {/* soft spill from the bright app screen onto the desk */}
      <pointLight position={[0, 0.12, 0.45]} color="#DCE6F2" intensity={0.7} distance={1.4} decay={2} />
    </group>
  );
}

export function KeyboardAndMouse() {
  const y = DESK.h;
  return (
    <group>
      <RoundedBox args={[0.62, 0.025, 0.2]} radius={0.008} position={[1.0, y + 0.013, -2.62]} material={mat.plastic} castShadow />
      <RoundedBox args={[0.07, 0.03, 0.11]} radius={0.015} position={[1.48, y + 0.015, -2.6]} material={mat.plastic} castShadow />
    </group>
  );
}

export function Laptop() {
  const tex = useMemo(() => laptopTexture(), []);
  const y = DESK.h;
  return (
    <group position={[2.05, y, -2.72]} rotation={[0, -0.4, 0]}>
      <RoundedBox args={[0.62, 0.025, 0.42]} radius={0.01} position={[0, 0.0125, 0]} material={mat.plasticLight} castShadow />
      <group position={[0, 0.025, -0.2]} rotation={[-0.32, 0, 0]}>
        <RoundedBox args={[0.62, 0.4, 0.02]} radius={0.01} position={[0, 0.2, 0]} material={mat.plasticLight} castShadow />
        <Screen texture={tex} size={[0.56, 0.35]} position={[0, 0.205, 0.011]} intensity={1} />
      </group>
    </group>
  );
}

export function MailTray() {
  const y = DESK.h;
  return (
    <group position={[0.12, y, -2.72]} rotation={[0, 0.25, 0]}>
      {/* tray */}
      <Part geo={box(0.4, 0.015, 0.3)} material={mat.metalLight} position={[0, 0.008, 0]} />
      <Part geo={box(0.4, 0.07, 0.012)} material={mat.metalLight} position={[0, 0.035, 0.144]} />
      <Part geo={box(0.4, 0.07, 0.012)} material={mat.metalLight} position={[0, 0.035, -0.144]} />
      <Part geo={box(0.012, 0.07, 0.3)} material={mat.metalLight} position={[-0.194, 0.035, 0]} />
      <Part geo={box(0.012, 0.07, 0.3)} material={mat.metalLight} position={[0.194, 0.035, 0]} />
      {/* envelopes */}
      <Part geo={box(0.34, 0.01, 0.22)} material={mat.paper} position={[0, 0.022, 0]} />
      <group position={[0.02, 0.034, 0.01]} rotation={[0, 0.12, 0]}>
        <Part geo={box(0.34, 0.01, 0.22)} material={mat.paper} position={[0, 0, 0]} />
        {/* envelope flap fold line */}
        <mesh position={[0, 0.0055, -0.03]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
          <planeGeometry args={[0.16, 0.16]} />
          <meshStandardMaterial color="#D9D3C6" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}

export function Chair() {
  const seat = useMemo(() => cyl(0.05, 0.05, 0.42, 12), []);
  return (
    <group position={[1.0, 0, -1.95]} rotation={[0, 0.2, 0]}>
      {/* star base */}
      {[0, 1, 2, 3, 4].map((i) => (
        <Part key={i} geo={box(0.32, 0.03, 0.05)} material={mat.metal} position={[Math.cos((i * 2 * Math.PI) / 5) * 0.16, 0.05, Math.sin((i * 2 * Math.PI) / 5) * 0.16]} rotation={[0, (-i * 2 * Math.PI) / 5, 0]} />
      ))}
      <Part geo={seat} material={mat.metal} position={[0, 0.26, 0]} />
      <RoundedBox args={[0.5, 0.08, 0.48]} radius={0.03} position={[0, 0.5, 0]} material={mat.fabric} castShadow receiveShadow />
      <RoundedBox args={[0.48, 0.55, 0.07]} radius={0.03} position={[0, 0.85, 0.24]} rotation={[0.08, 0, 0]} material={mat.fabric} castShadow />
    </group>
  );
}

/* ---------- Walls ---------- */

export function Whiteboard() {
  const tex = useMemo(() => whiteboardTexture(), []);
  return (
    <group position={[-1.75, 2.05, -3.39 + 0.025]}>
      <RoundedBox args={[2.16, 1.3, 0.04]} radius={0.012} material={mat.plasticLight} castShadow />
      <mesh position={[0, 0, 0.021]}>
        <planeGeometry args={[2.06, 1.2]} />
        <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.16} roughness={0.35} />
      </mesh>
      {/* marker ledge */}
      <Part geo={box(1.2, 0.03, 0.08)} material={mat.plasticLight} position={[0, -0.67, 0.05]} />
    </group>
  );
}

export const BINDERS = [
  { label: "Languages", color: "#3E5A7A" },
  { label: "AI / ML", color: "#7A4E3E" },
  { label: "Web", color: "#4E6B57" },
  { label: "Data", color: "#6A5F7E" }
];

export function BinderShelf() {
  const spines = useMemo(() => BINDERS.map((b) => spineTexture(b.label, b.color)), []);
  return (
    <group position={[2.25, 2.25, -3.39]}>
      <Part geo={box(1.3, 0.04, 0.3)} material={mat.woodDark} position={[0, 0, 0.15]} />
      <Part geo={box(0.04, 0.16, 0.2)} material={mat.metal} position={[-0.5, -0.1, 0.1]} />
      <Part geo={box(0.04, 0.16, 0.2)} material={mat.metal} position={[0.5, -0.1, 0.1]} />
      {BINDERS.map((b, i) => (
        <group key={b.label} position={[-0.42 + i * 0.2, 0.2, 0.15]} rotation={[0, 0, i === 3 ? -0.12 : 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.13, 0.36, 0.26]} />
            <meshStandardMaterial attach="material-0" color={b.color} roughness={0.7} />
            <meshStandardMaterial attach="material-1" color={b.color} roughness={0.7} />
            <meshStandardMaterial attach="material-2" color={b.color} roughness={0.7} />
            <meshStandardMaterial attach="material-3" color={b.color} roughness={0.7} />
            <meshStandardMaterial attach="material-4" map={spines[i]} roughness={0.6} />
            <meshStandardMaterial attach="material-5" color={b.color} roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** About: the real portrait in a frame, with an ENSAM badge hanging beside it (left wall). */
export function PortraitAndBadge({ photo }: { photo: THREE.Texture }) {
  const badge = useMemo(() => badgeTexture(), []);
  const wallX = -3.39 + 0.02;
  return (
    <group>
      <group position={[wallX, 2.2, -2.45]} rotation={[0, Math.PI / 2, 0]}>
        <RoundedBox args={[0.6, 0.75, 0.04]} radius={0.01} material={mat.woodDark} castShadow />
        <mesh position={[0, 0, 0.021]}>
          <planeGeometry args={[0.5, 0.65]} />
          <meshStandardMaterial map={photo} roughness={0.5} />
        </mesh>
      </group>
      <group position={[wallX + 0.01, 1.78, -1.95]} rotation={[0, Math.PI / 2, 0.05]}>
        {/* lanyard hook */}
        <Part geo={cyl(0.015, 0.015, 0.05, 8)} material={mat.metal} position={[0, 0.32, 0.02]} rotation={[Math.PI / 2, 0, 0]} />
        {/* lanyard straps meet at the hook */}
        <mesh position={[-0.045, 0.22, 0.005]} rotation={[0, 0, -0.38]}>
          <planeGeometry args={[0.02, 0.24]} />
          <meshStandardMaterial color="#3E5A7A" />
        </mesh>
        <mesh position={[0.045, 0.22, 0.005]} rotation={[0, 0, 0.38]}>
          <planeGeometry args={[0.02, 0.24]} />
          <meshStandardMaterial color="#3E5A7A" />
        </mesh>
        <mesh position={[0, 0, 0.01]} castShadow>
          <boxGeometry args={[0.2, 0.28, 0.006]} />
          <meshStandardMaterial attach="material-0" color="#E8E4DA" />
          <meshStandardMaterial attach="material-1" color="#E8E4DA" />
          <meshStandardMaterial attach="material-2" color="#E8E4DA" />
          <meshStandardMaterial attach="material-3" color="#E8E4DA" />
          <meshStandardMaterial attach="material-4" map={badge} roughness={0.5} />
          <meshStandardMaterial attach="material-5" color="#E8E4DA" />
        </mesh>
      </group>
    </group>
  );
}

/** Intro poster on the left wall, between the badge and the window. */
export function IntroPoster() {
  const tex = useMemo(() => posterTexture(hero.kicker, hero.title, hero.intro), []);
  return (
    <group position={[-3.39 + 0.025, 2.05, -0.8]} rotation={[0, Math.PI / 2, 0]}>
      <RoundedBox args={[1.26, 0.96, 0.035]} radius={0.01} material={mat.woodDark} castShadow />
      <mesh position={[0, 0, 0.019]}>
        <planeGeometry args={[1.2, 0.9]} />
        <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.22} roughness={0.7} />
      </mesh>
    </group>
  );
}

/* ---------- Lab bench (left wall, under the window) ---------- */

export const BENCH = { x: -2.99, z: 0.4, len: 2.6, d: 0.75, h: 0.92 };

function Flask({ position, liquid, scale = 1 }: { position: V3; liquid: THREE.Material; scale?: number }) {
  const body = useMemo(() => cyl(0.025, 0.11, 0.18, 24), []);
  const neck = useMemo(() => cyl(0.025, 0.025, 0.1, 16), []);
  const fill = useMemo(() => cyl(0.055, 0.1, 0.08, 24), []);
  return (
    <group position={position} scale={scale}>
      <mesh geometry={fill} material={liquid} position={[0, 0.045, 0]} />
      <mesh geometry={body} material={mat.glass} position={[0, 0.09, 0]} castShadow />
      <mesh geometry={neck} material={mat.glass} position={[0, 0.23, 0]} />
    </group>
  );
}

function Beaker({ position, liquid }: { position: V3; liquid: THREE.Material }) {
  const body = useMemo(() => cyl(0.07, 0.065, 0.16, 24), []);
  const fill = useMemo(() => cyl(0.062, 0.06, 0.08, 24), []);
  return (
    <group position={position}>
      <mesh geometry={fill} material={liquid} position={[0, 0.045, 0]} />
      <mesh geometry={body} material={mat.glass} position={[0, 0.08, 0]} castShadow />
    </group>
  );
}

function Microscope({ position }: { position: V3 }) {
  return (
    <group position={position} rotation={[0, Math.PI / 2 + 0.5, 0]}>
      <RoundedBox args={[0.22, 0.04, 0.28]} radius={0.01} position={[0, 0.02, 0]} material={mat.plasticLight} castShadow />
      <Part geo={box(0.06, 0.34, 0.07)} material={mat.plasticLight} position={[0, 0.2, -0.1]} rotation={[0.18, 0, 0]} />
      <Part geo={box(0.14, 0.02, 0.14)} material={mat.metal} position={[0, 0.16, 0.02]} />
      <Part geo={cyl(0.035, 0.03, 0.22)} material={mat.metal} position={[0, 0.33, 0.0]} rotation={[-0.35, 0, 0]} />
      <Part geo={cyl(0.022, 0.022, 0.08)} material={mat.metal} position={[0, 0.45, -0.06]} rotation={[-0.35, 0, 0]} />
    </group>
  );
}

function PhMeter({ position }: { position: V3 }) {
  return (
    <group position={position} rotation={[0, Math.PI / 2 + 0.3, 0]}>
      <RoundedBox args={[0.2, 0.07, 0.16]} radius={0.015} position={[0, 0.035, 0]} material={mat.plasticLight} castShadow />
      {/* readout glow, no numbers */}
      <mesh position={[0, 0.071, -0.01]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.13, 0.06]} />
        <meshStandardMaterial color="#0E1A1D" emissive={palette.glow} emissiveIntensity={0.55} toneMapped={false} />
      </mesh>
      {/* electrode on a stand */}
      <Part geo={cyl(0.008, 0.008, 0.4, 8)} material={mat.metal} position={[0.16, 0.2, 0.04]} />
      <Part geo={cyl(0.012, 0.012, 0.18, 10)} material={mat.plastic} position={[0.2, 0.14, 0.04]} />
      <Part geo={box(0.1, 0.012, 0.012)} material={mat.metal} position={[0.18, 0.36, 0.04]} />
    </group>
  );
}

function TubeRack({ position }: { position: V3 }) {
  const tube = useMemo(() => cyl(0.012, 0.012, 0.13, 10), []);
  const liquids = [mat.liquidCyan, mat.liquidAmber, mat.liquidCyan, mat.liquidAmber];
  return (
    <group position={position} rotation={[0, Math.PI / 2, 0]}>
      <Part geo={box(0.26, 0.015, 0.07)} material={mat.plasticLight} position={[0, 0.02, 0]} />
      <Part geo={box(0.26, 0.015, 0.07)} material={mat.plasticLight} position={[0, 0.09, 0]} />
      {liquids.map((l, i) => (
        <group key={i} position={[-0.09 + i * 0.06, 0.075, 0]}>
          <mesh geometry={tube} material={mat.glass} />
          <mesh position={[0, -0.03, 0]} material={l}>
            <cylinderGeometry args={[0.01, 0.01, 0.06, 10]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function LabBench() {
  const { x, z, len, d, h } = BENCH;
  return (
    <group>
      <group position={[x, 0, z]}>
        <Part geo={box(d - 0.06, h - 0.06, len - 0.06)} material={mat.benchBody} position={[0, (h - 0.06) / 2, 0]} />
        {/* cabinet door seams */}
        {[-0.65, 0, 0.65].map((dz) => (
          <mesh key={dz} position={[d / 2 - 0.029, 0.43, dz]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.006, 0.7]} />
            <meshStandardMaterial color="#8E939B" />
          </mesh>
        ))}
        <RoundedBox args={[d, 0.06, len]} radius={0.012} position={[0, h - 0.03, 0]} material={mat.benchTop} castShadow receiveShadow />
      </group>
      <Microscope position={[x, h, z - 0.85]} />
      <Flask position={[x + 0.05, h, z - 0.25]} liquid={mat.liquidCyan} />
      <Flask position={[x - 0.15, h, z - 0.05]} liquid={mat.liquidAmber} scale={0.8} />
      <Beaker position={[x + 0.12, h, z + 0.18]} liquid={mat.liquidCyan} />
      <PhMeter position={[x - 0.02, h, z + 0.65]} />
      <TubeRack position={[x - 0.18, h, z + 1.05]} />
    </group>
  );
}

/* ---------- Retro console (front right) ---------- */

export const CONSOLE_SPOT: V3 = [2.75, 0, 1.4];

/** Small neutral CRT on the back of the crate. Its screen shows Maze Mayhem while it is played on the TV. */
export const TV_LOCAL = { x: 0.27, z: -0.13, caseW: 0.56, caseH: 0.5, caseD: 0.4, base: 0.43 };

function RetroTv() {
  const { x, z, caseW, caseH, caseD, base } = TV_LOCAL;
  const cy = base + caseH / 2;
  const front = z + caseD / 2;
  return (
    <group>
      {/* feet */}
      {[-1, 1].map((sx) => (
        <Part key={sx} geo={box(0.06, 0.03, 0.26)} material={mat.plastic} position={[x + sx * 0.18, base - 0.015, z]} />
      ))}
      {/* case */}
      <RoundedBox args={[caseW, caseH, caseD]} radius={0.04} position={[x, cy, z]} material={mat.plasticLight} castShadow receiveShadow />
      {/* dark bezel */}
      <mesh position={[x, cy + 0.01, front + 0.0005]}>
        <planeGeometry args={[TV_SCREEN.width + 0.05, TV_SCREEN.height + 0.045]} />
        <meshStandardMaterial color="#1C1E22" roughness={0.6} />
      </mesh>
      <TvScreen position={[x, cy + 0.01, front + 0.0015]} />
    </group>
  );
}

export function RetroConsole() {
  const label = useMemo(() => cartridgeTexture(), []);
  const [x, , z] = CONSOLE_SPOT;
  return (
    <group position={[x, 0, z]} rotation={[0, Math.PI / 4, 0]}>
      {/* low wooden crate: the console in front, the TV behind */}
      <RoundedBox args={[1.2, 0.4, 0.7]} radius={0.02} position={[0, 0.2, 0]} material={mat.wood} castShadow receiveShadow />
      <RetroTv />
      {/* console body */}
      <RoundedBox args={[0.5, 0.1, 0.38]} radius={0.015} position={[-0.28, 0.45, 0.12]} material={mat.plasticLight} castShadow />
      <Part geo={box(0.5, 0.03, 0.12)} material={mat.plastic} position={[-0.28, 0.46, 0.26]} />
      {/* power light */}
      <mesh position={[-0.49, 0.47, 0.312]}>
        <boxGeometry args={[0.025, 0.012, 0.004]} />
        <meshStandardMaterial color="#E5484D" emissive="#E5484D" emissiveIntensity={1.5} toneMapped={false} />
      </mesh>
      {/* cartridge standing in the top slot, label facing the room */}
      <group position={[-0.28, 0.62, 0.08]}>
        <RoundedBox args={[0.3, 0.26, 0.05]} radius={0.01} material={mat.plastic} castShadow />
        <mesh position={[0, 0.005, 0.026]}>
          <planeGeometry args={[0.26, 0.195]} />
          <meshStandardMaterial map={label} roughness={0.5} emissiveMap={label} emissive="#ffffff" emissiveIntensity={0.18} />
        </mesh>
      </group>
      {/* controller with cable */}
      <group position={[0.36, 0.405, 0.25]} rotation={[0, -0.3, 0]}>
        <RoundedBox args={[0.2, 0.025, 0.09]} radius={0.01} material={mat.plastic} castShadow />
        <mesh position={[0.05, 0.014, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.006, 12]} />
          <meshStandardMaterial color="#E5484D" />
        </mesh>
        <mesh position={[0.08, 0.014, -0.01]}>
          <cylinderGeometry args={[0.012, 0.012, 0.006, 12]} />
          <meshStandardMaterial color="#E5484D" />
        </mesh>
        <Part geo={box(0.05, 0.006, 0.016)} material={mat.plasticLight} position={[-0.055, 0.014, 0]} />
        <Part geo={box(0.016, 0.006, 0.05)} material={mat.plasticLight} position={[-0.055, 0.014, 0]} />
      </group>
    </group>
  );
}
