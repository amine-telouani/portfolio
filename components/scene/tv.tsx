"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { getEngine, setGameMode, useGame } from "../game/store";

/*
  The TV screen beside the console. While Maze Mayhem runs on the TV, it shows the shared engine's
  256x240 canvas as a texture (nearest-neighbour, sRGB, unlit so the colours are exact) and asks for
  exactly one render per emulator frame. Otherwise it is dark glass and costs nothing.
*/

export const TV_SCREEN = { width: 0.46, height: 0.46 * (240 / 256) }; // keeps the NES 256x240 aspect

/*
  Smoothness guard: if the room renders too slowly while the TV plays (sustained average frame interval
  above GUARD_MS over GUARD_WINDOW_S of unpaused play), the game moves to the full-screen overlay once,
  keeping its state. It never switches back on its own; the visitor can choose "Back to room screen".
*/
const GUARD_MS = 45;
const GUARD_WINDOW_S = 3;
const GUARD_SETTLE_S = 1.2; // ignore the camera flight and shader warm-up
let guardTripped = false;

const OFF_MATERIAL = new THREE.MeshStandardMaterial({ color: "#14181c", roughness: 0.25, metalness: 0.1 });

export function TvScreen({ position }: { position: [number, number, number] }) {
  const { mode, status, paused } = useGame();
  const sample = useRef({ elapsed: 0, measured: 0, frames: 0 });
  const invalidate = useThree((s) => s.invalidate);
  const live = mode === "tv" && status === "ready";
  const engine = live ? getEngine() : null;

  const material = useMemo(() => {
    if (!engine) return null;
    const tex = new THREE.CanvasTexture(engine.canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    return new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  }, [engine]);

  // one texture upload and one render per emulator frame, only while the game runs on the TV
  useEffect(() => {
    if (!engine || !material) return;
    const off = engine.onFrame(() => {
      material.map!.needsUpdate = true;
      invalidate();
    });
    invalidate();
    return () => {
      off();
      material.map?.dispose();
      material.dispose();
      invalidate();
    };
  }, [engine, material, invalidate]);

  // reset the measurement whenever play (re)starts or pauses
  useEffect(() => {
    sample.current = { elapsed: 0, measured: 0, frames: 0 };
  }, [live, paused]);

  useFrame((_, delta) => {
    if (!live || paused || guardTripped) return;
    const s = sample.current;
    s.elapsed += delta;
    if (s.elapsed < GUARD_SETTLE_S) return;
    s.measured += delta;
    s.frames++;
    if (s.measured < GUARD_WINDOW_S) return;
    const avgMs = (s.measured / s.frames) * 1000;
    if (process.env.NODE_ENV !== "production") (window as unknown as { __tvFrameMs?: number }).__tvFrameMs = +avgMs.toFixed(1);
    sample.current = { elapsed: GUARD_SETTLE_S, measured: 0, frames: 0 };
    const disabled = process.env.NODE_ENV !== "production" && (window as unknown as { __noAutoFallback?: boolean }).__noAutoFallback;
    if (avgMs > GUARD_MS && !disabled) {
      guardTripped = true;
      setGameMode("overlay", "Switched to full screen for smoother play.");
    }
  });

  return (
    <mesh position={position} material={material ?? OFF_MATERIAL}>
      <planeGeometry args={[TV_SCREEN.width, TV_SCREEN.height]} />
    </mesh>
  );
}
