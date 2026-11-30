"use client";

import { CameraControls, Html } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { palette } from "./palette";
import { sceneEvents } from "./events";
import { play } from "./sfx";
import { HOTSPOTS, type Hotspot } from "./sections";
import { VIEWS, type ViewId } from "./views";

/* ---------- shared UI state inside the canvas ---------- */

type SceneUI = {
  view: ViewId;
  hovered: ViewId | null;
  setHovered: (id: ViewId | null) => void;
  select: (id: Hotspot["id"]) => void;
  back: () => void;
  /** Object the avatar is standing next to (usable with E). */
  near: Hotspot["id"] | null;
  walkTo: (x: number, z: number) => void;
  walkToObject: (id: Hotspot["id"]) => void;
  /** Maze Mayhem is running on the TV: the room ignores pointer input. */
  playing: boolean;
};

export const SceneUIContext = createContext<SceneUI | null>(null);
const useSceneUI = () => {
  const ui = useContext(SceneUIContext);
  if (!ui) throw new Error("SceneUIContext missing");
  return ui;
};

/* ---------- hover highlight: a warm amber glow on the hovered object's surfaces ---------- */

const highlightCache = new WeakMap<THREE.Material, THREE.Material>();

function highlightOf(material: THREE.Material) {
  let h = highlightCache.get(material);
  if (h) return h;
  const std = material as THREE.MeshStandardMaterial;
  // Screens and labels already glow through an emissive map: leave them untouched
  if (!("emissive" in std) || std.emissiveMap) {
    highlightCache.set(material, material);
    return material;
  }
  const clone = std.clone();
  clone.emissive = new THREE.Color(palette.lamp);
  clone.emissiveIntensity = 0.6;
  highlightCache.set(material, clone);
  return clone;
}

function setHighlight(root: THREE.Object3D, on: boolean) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (on) {
      if (mesh.userData.baseMaterial) return;
      mesh.userData.baseMaterial = mesh.material;
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(highlightOf) : highlightOf(mesh.material);
    } else if (mesh.userData.baseMaterial) {
      mesh.material = mesh.userData.baseMaterial;
      delete mesh.userData.baseMaterial;
    }
  });
}

const PULSE_S = 0.38;

/**
 * Wraps an object so it can be hovered and clicked.
 * Reactions: it lifts slightly while hovered (or while the avatar stands next to it) and pulses when used.
 * Animation runs only while values are changing, so idle frames stay at zero.
 */
export function Clickable({ id, children }: { id: Hotspot["id"]; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const anim = useRef<THREE.Group>(null);
  const { hovered, setHovered, select, near: nearRaw, walkToObject, view, playing } = useSceneUI();
  const near = playing ? null : nearRaw;
  const invalidate = useThree((s) => s.invalidate);
  const isHovered = hovered === id || (hovered === null && near === id);
  const lift = useRef(0);
  const pulseStart = useRef(-1);
  const spot = HOTSPOTS.find((h) => h.id === id)!;
  const pivot: [number, number, number] = [spot.hint[0], Math.max(0, spot.hint[1] - 0.45), spot.hint[2]];

  useEffect(() => {
    if (!ref.current) return;
    setHighlight(ref.current, isHovered);
    invalidate();
  }, [isHovered, invalidate]);

  // pulse when this object is used, from any route (click, hint, E, menu)
  useEffect(() => {
    const onUse = (e: Event) => {
      if ((e as CustomEvent).detail !== id) return;
      pulseStart.current = performance.now() / 1000;
      invalidate();
    };
    sceneEvents.addEventListener("use", onUse);
    return () => sceneEvents.removeEventListener("use", onUse);
  }, [id, invalidate]);
  useEffect(() => {
    if (view === id) {
      pulseStart.current = performance.now() / 1000;
      invalidate();
    }
  }, [view, id, invalidate]);

  useFrame((_, delta) => {
    const g = anim.current;
    if (!g) return;
    const target = isHovered ? 0.035 : 0;
    lift.current += (target - lift.current) * Math.min(1, delta * 14);
    if (Math.abs(target - lift.current) < 0.0005) lift.current = target;
    let scale = 1;
    if (pulseStart.current >= 0) {
      const t = performance.now() / 1000 - pulseStart.current;
      if (t < PULSE_S) scale = 1 + 0.06 * Math.sin((Math.PI * t) / PULSE_S);
      else pulseStart.current = -1;
    }
    g.position.y = lift.current;
    g.scale.setScalar(scale);
    if (lift.current !== target || pulseStart.current >= 0) invalidate();
  });

  return (
    <group
      ref={ref}
      onPointerOver={(e) => {
        e.stopPropagation();
        if (playing) return;
        if (hovered !== id) play("hover");
        setHovered(id);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        if (hovered === id) setHovered(null);
        document.body.style.cursor = "";
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (playing) return;
        select(id); // content opens immediately...
        walkToObject(id); // ...while the avatar walks over in parallel
      }}
    >
      {/* pivot at the object so scaling pulses in place */}
      <group position={pivot}>
        <group ref={anim}>
          <group position={[-pivot[0], -pivot[1], -pivot[2]]}>{children}</group>
        </group>
      </group>
    </group>
  );
}

/**
 * One warm light that moves to the hovered object. It always exists (intensity 0 when idle)
 * so hovering never changes the light count, which would force every shader to recompile.
 */
export function HoverLight() {
  const { hovered: pointerHover, near, playing } = useSceneUI();
  const hovered = playing ? null : pointerHover ?? near;
  const ref = useRef<THREE.PointLight>(null);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const light = ref.current;
    if (!light) return;
    const spot = HOTSPOTS.find((h) => h.id === hovered);
    if (spot) {
      light.position.set(spot.hint[0] + 0.35, spot.hint[1] - 0.15, spot.hint[2] + 0.45);
      light.intensity = 2.6;
    } else light.intensity = 0;
    invalidate();
  }, [hovered, invalidate]);
  return <pointLight ref={ref} color={palette.lamp} intensity={0} distance={2.2} decay={1.6} />;
}

/** Non-clickable surfaces (room, desk, chair): clicking them while a section is open goes back to the room. */
export function Backdrop({ children }: { children: ReactNode }) {
  const { view, back, walkTo, playing } = useSceneUI();
  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        if (playing) return;
        if (view !== "room") back();
        // in the overview, clicking the floor walks the avatar there
        else if (e.point.y < 0.1) walkTo(e.point.x, e.point.z);
      }}
    >
      {children}
    </group>
  );
}

/* ---------- hints: a pulsing marker above each object, with its label ---------- */

export function Hints({ visible }: { visible: boolean }) {
  const { hovered, setHovered, select, view, near } = useSceneUI();
  if (view !== "room") return null;
  return (
    <>
      {HOTSPOTS.map((h) => {
        const isNear = near === h.id;
        const active = hovered === h.id || isNear;
        if (!visible && !active) return null;
        return (
          <Html key={h.id} position={h.hint} center zIndexRange={[20, 10]}>
            <button
              type="button"
              className={`scene-hint ${active ? "scene-hint--active" : ""} ${visible ? "" : "scene-hint--quiet"}`}
              // Html renders inside the canvas container: keep these events from reaching the
              // 3D event system, which would read a keyboard click as a click on empty space
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                select(h.id);
              }}
              onMouseEnter={() => setHovered(h.id)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(h.id)}
              onBlur={() => setHovered(null)}
              aria-label={h.action === "game" ? `${h.object}: ${h.title}` : `${h.object}: open ${h.title}`}
            >
              <span className="scene-hint__dot" aria-hidden="true" />
              <span className="scene-hint__label" aria-hidden="true">
                <span className="scene-hint__object">{h.object}</span>
                {h.title}
                {isNear ? (
                  <span className="scene-hint__use">
                    <kbd>E</kbd> to use
                  </span>
                ) : null}
              </span>
            </button>
          </Html>
        );
      })}
    </>
  );
}

/* ---------- camera: glides between the overview and each object ---------- */

const PANEL_WIDTH = 440;

export function CameraRig({ view, panelOpen }: { view: ViewId; panelOpen: boolean }) {
  const ref = useRef<CameraControls>(null);
  const first = useRef(true);
  const { size, camera } = useThree();

  useEffect(() => {
    const controls = ref.current;
    if (!controls) return;
    const v = VIEWS[view];
    const animate = !first.current;
    first.current = false;

    // Shift the framing left so the object stays visible beside the panel
    let offsetX = 0;
    if (panelOpen && view !== "room") {
      const d = new THREE.Vector3(...v.position).distanceTo(new THREE.Vector3(...v.target));
      const fov = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180;
      const worldPerPx = (2 * d * Math.tan(fov / 2)) / size.height;
      offsetX = (Math.min(PANEL_WIDTH, size.width * 0.45) / 2) * worldPerPx;
    }
    controls.setFocalOffset(offsetX, 0, 0, animate);
    controls.setLookAt(...v.position, ...v.target, animate);
  }, [view, panelOpen, size.width, size.height, camera]);

  return (
    <CameraControls
      ref={ref}
      makeDefault
      smoothTime={0.5}
      // Navigation happens by clicking objects and the menu, not by dragging
      mouseButtons={{ left: 0, middle: 0, right: 0, wheel: 0 }}
      touches={{ one: 0, two: 0, three: 0 }}
    />
  );
}
