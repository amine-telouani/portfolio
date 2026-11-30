"use client";

import { useTexture } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { Suspense, use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Avatar, type AvatarHandle } from "./avatar";
import * as THREE from "three";
import {
  BinderShelf,
  Chair,
  Desk,
  KeyboardAndMouse,
  IntroPoster,
  LabBench,
  Laptop,
  MailTray,
  Monitor,
  PortraitAndBadge,
  RetroConsole,
  Whiteboard
} from "./objects";
import { BloodMatcherTablet, Decor, DecorExtras, RewardStar } from "./props";
import Room, { LAMP_POSITION } from "./room";
import { palette } from "./palette";
import { fonts } from "./textures";
import { Backdrop, CameraRig, Clickable, Hints, HoverLight, SceneUIContext } from "./interaction";
import type { Hotspot } from "./sections";
import { VIEWS, type ViewId } from "./views";

export type SceneProps = {
  view: ViewId;
  panelOpen: boolean;
  /** Every section has been found: show the reward star. */
  complete?: boolean;
  /** The game overlay is open: stop rendering the room entirely. */
  paused?: boolean;
  /** Maze Mayhem is playing on the room TV: camera on the TV, room interaction suspended. */
  playing?: boolean;
  hintsVisible: boolean;
  onSelect: (id: Hotspot["id"]) => void;
  onBack: () => void;
  onBuilt: () => void;
  onReady: () => void;
  /** The GPU dropped the WebGL context mid-visit (driver reset, memory pressure). */
  onContextLost: () => void;
};

function Lights() {
  const spot = useRef<THREE.SpotLight>(null);
  const target = useRef<THREE.Object3D>(null);

  useEffect(() => {
    if (spot.current && target.current) spot.current.target = target.current;
  }, []);

  const [lx, ly, lz] = LAMP_POSITION;
  return (
    <>
      {/* near-neutral night fill, only slightly cool, so the walls read as slate rather than navy */}
      <hemisphereLight args={["#B8BFCC", "#3A332D", 1.3]} />
      <ambientLight color="#A3AABA" intensity={0.35} />
      {/* moonlight through the window, no shadows to keep it cheap */}
      <directionalLight position={[-9, 6, 4]} color="#B4C4DE" intensity={0.45} />
      {/* warm key light from the wall lamp: the only shadow caster */}
      <object3D ref={target} position={[0.8, 0, -0.6]} />
      <spotLight
        ref={spot}
        position={[lx, ly - 0.08, lz]}
        color="#FFB866"
        intensity={38}
        angle={1.05}
        penumbra={0.85}
        decay={1.6}
        distance={14}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      {/* soft glow on the wall around the lamp */}
      <pointLight position={[lx, ly + 0.1, lz - 0.1]} color={palette.lamp} intensity={7} distance={5.5} decay={1.6} />
    </>
  );
}

/** Compiles shaders and renders the first frames, then reports that the scene is ready. */
function Ready({ onReady }: { onReady: () => void }) {
  const { gl, scene, camera, invalidate } = useThree();
  useEffect(() => {
    let raf = 0;
    gl.compile(scene, camera);
    invalidate();
    raf = requestAnimationFrame(() => {
      invalidate();
      raf = requestAnimationFrame(onReady);
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

const PHOTO_URL = "/_next/image?url=%2FDSC_0558.JPG&w=640&q=75";

/** Canvas-drawn labels need the web fonts loaded first, or they fall back to system fonts. */
let fontsPromise: Promise<unknown> | null = null;
function useFontsLoaded() {
  fontsPromise ??= Promise.all([
    document.fonts.load(`600 40px ${fonts.display()}`),
    document.fonts.load(`800 76px ${fonts.display()}`),
    document.fonts.load(`500 30px ${fonts.body()}`)
  ]).catch(() => undefined);
  use(fontsPromise);
}

function Furniture() {
  useFontsLoaded();
  const photo = useTexture(PHOTO_URL);
  photo.colorSpace = THREE.SRGBColorSpace;
  return (
    <>
      {/* decor (not clickable) */}
      <Backdrop>
        <Desk />
        <KeyboardAndMouse />
        <Chair />
        <Decor />
        <DecorExtras />
      </Backdrop>
      {/* clickable objects */}
      <Clickable id="projects">
        <Monitor />
      </Clickable>
      <Clickable id="github">
        <Laptop />
      </Clickable>
      <Clickable id="contact">
        <MailTray />
      </Clickable>
      <Clickable id="experience">
        <Whiteboard />
      </Clickable>
      <Clickable id="skills">
        <BinderShelf />
      </Clickable>
      <Clickable id="intro">
        <IntroPoster />
      </Clickable>
      <Clickable id="about">
        <PortraitAndBadge photo={photo} />
      </Clickable>
      <Clickable id="background">
        <LabBench />
      </Clickable>
      <Clickable id="bloodmatcher">
        <BloodMatcherTablet />
      </Clickable>
      <Clickable id="console">
        <RetroConsole />
      </Clickable>
    </>
  );
}

export default function SceneCanvas({
  view,
  panelOpen,
  paused = false,
  playing = false,
  complete = false,
  hintsVisible,
  onSelect,
  onBack,
  onBuilt,
  onReady,
  onContextLost
}: SceneProps) {
  const [hovered, setHovered] = useState<ViewId | null>(null);
  const [near, setNear] = useState<Hotspot["id"] | null>(null);
  const avatar = useRef<AvatarHandle>(null);
  const walkTo = useCallback((x: number, z: number) => avatar.current?.walkTo(x, z), []);
  const walkToObject = useCallback((id: Hotspot["id"]) => avatar.current?.walkToObject(id), []);
  const nearRef = useRef(near);
  nearRef.current = near;
  const useNear = useCallback(() => {
    if (nearRef.current) onSelect(nearRef.current);
  }, [onSelect]);
  const initial = useRef(VIEWS[view]).current;
  const ui = useMemo(
    () => ({ view, hovered, setHovered, select: onSelect, back: onBack, near, walkTo, walkToObject, playing }),
    [view, hovered, onSelect, onBack, near, walkTo, walkToObject, playing]
  );

  // Clear the hover state when the camera leaves the overview or a game starts on the TV
  useEffect(() => {
    setHovered(null);
    document.body.style.cursor = "";
  }, [view, playing]);

  return (
    <Canvas
      shadows
      dpr={[1, 1.5]}
      frameloop={paused ? "never" : "demand"}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      camera={{ position: initial.position, fov: 30, near: 0.1, far: 100 }}
      onPointerMissed={() => {
        if (view !== "room") onBack();
      }}
      onCreated={({ gl }) => {
        // If the GPU drops the context, fall back to the 2D page instead of leaving a dead canvas
        gl.domElement.addEventListener(
          "webglcontextlost",
          (event) => {
            event.preventDefault();
            onContextLost();
          },
          { once: true }
        );
        onBuilt();
      }}
    >
      <SceneUIContext.Provider value={ui}>
        <CameraRig view={playing ? "tv" : view} panelOpen={panelOpen && !playing} />
        <Lights />
        <HoverLight />
        <RewardStar visible={complete} />
        <Avatar ref={avatar} enabled={view === "room" && !panelOpen && !paused && !playing} onNear={setNear} onUse={useNear} />
        <Backdrop>
          <Room />
        </Backdrop>
        {/* Ready mounts only after the fonts and portrait texture have loaded */}
        <Suspense fallback={null}>
          <Furniture />
          {playing ? null : <Hints visible={hintsVisible} />}
          <Ready onReady={onReady} />
        </Suspense>
      </SceneUIContext.Provider>
    </Canvas>
  );
}
