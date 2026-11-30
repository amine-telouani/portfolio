"use client";

import { useSyncExternalStore } from "react";
import { createEngine, KEYMAP, type Engine } from "./engine";

/*
  Shared state for Maze Mayhem. It owns the single emulator (engine) and which screen shows it:
  - "overlay": the full-screen overlay (2D page, phones, or "Full screen" from the room)
  - "tv":      the TV inside the 3D room
  Switching screens keeps the same engine, so the game state and audio carry over.
*/

export type GameMode = "tv" | "overlay";

type Snapshot = {
  mode: GameMode | null;
  status: Engine["status"] | null;
  paused: boolean;
  sound: boolean;
  /** Short UI message, e.g. after an automatic switch to full screen. */
  notice: string | null;
};

const CLOSED: Snapshot = { mode: null, status: null, paused: false, sound: false, notice: null };

let snapshot: Snapshot = CLOSED;
let engine: Engine | null = null;
let returnFocus: HTMLElement | null = null;
let returnLabel: string | null = null;
let fallbackSelector: string | null = null;
let offEngine: (() => void) | null = null;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

function refresh(patch: Partial<Snapshot> = {}) {
  snapshot = {
    ...snapshot,
    status: engine?.status ?? null,
    paused: engine?.paused ?? false,
    sound: engine?.sound ?? false,
    ...patch
  };
  emit();
}

/** Everything outside the game is made inert while it is open. */
function setBackgroundInert(on: boolean) {
  for (const el of document.querySelectorAll<HTMLElement>("#page2d, .scene-layer")) {
    if (on) el.setAttribute("inert", "");
    else el.removeAttribute("inert");
  }
}

/**
 * While the game is open, every key goes to it and nothing reaches the room or the menu.
 * Attached once when the game opens (not per view), so keys keep working while it moves
 * between the TV and the full-screen view.
 */
function onKeyDown(e: KeyboardEvent) {
  engine?.unlockAudio();
  if (e.ctrlKey || e.metaKey || e.altKey) return; // keep browser shortcuts
  e.stopImmediatePropagation();
  if (e.key === "Escape") {
    e.preventDefault();
    closeGame();
    return;
  }
  if (e.key === "Tab") return; // move between the game's own buttons
  const b = KEYMAP[e.key.toLowerCase()];
  if (b !== undefined) {
    e.preventDefault();
    if (!e.repeat) engine?.press(b, true);
  }
}

function onPointerDown() {
  engine?.unlockAudio();
}

function onKeyUp(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  e.stopImmediatePropagation();
  const b = KEYMAP[e.key.toLowerCase()];
  if (b !== undefined) {
    e.preventDefault();
    engine?.press(b, false);
  }
}

function onVisibility() {
  if (document.hidden && engine) engine.setPaused(true);
}

export function getEngine() {
  return engine;
}

/** True when the 3D room is on screen and can show the game on its TV. */
export const roomAvailable = () => document.documentElement.dataset.mode === "3d";

export function openGame(opener?: HTMLElement | null, fallback?: string, mode: GameMode = "overlay") {
  if (snapshot.mode) return;
  const active = opener ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
  returnFocus = active && active !== document.body ? active : null;
  returnLabel = returnFocus?.getAttribute("aria-label") ?? null;
  fallbackSelector = fallback ?? null;

  engine = createEngine();
  // test hook (development builds only): lets automated checks read the emulator frame
  if (process.env.NODE_ENV !== "production") (window as unknown as { __mazeEngine?: Engine }).__mazeEngine = engine;
  offEngine = engine.onChange(() => refresh());
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("pointerdown", onPointerDown, true);
  window.addEventListener("keyup", onKeyUp, true);
  document.documentElement.dataset.game = mode;
  if (mode === "overlay") setBackgroundInert(true);
  refresh({ mode, notice: null });
}

/** Moves the running game to another screen without restarting it. */
export function setGameMode(mode: GameMode, notice: string | null = null) {
  if (!snapshot.mode || snapshot.mode === mode) return;
  document.documentElement.dataset.game = mode;
  setBackgroundInert(mode === "overlay");
  refresh({ mode, notice });
}

export function closeGame() {
  if (!snapshot.mode) return;
  offEngine?.();
  offEngine = null;
  engine?.destroy();
  engine = null;
  document.removeEventListener("visibilitychange", onVisibility);
  window.removeEventListener("keydown", onKeyDown, true);
  window.removeEventListener("pointerdown", onPointerDown, true);
  window.removeEventListener("keyup", onKeyUp, true);
  delete document.documentElement.dataset.game;
  setBackgroundInert(false);
  snapshot = CLOSED;
  emit();

  const el = returnFocus;
  const label = returnLabel;
  const fallback = fallbackSelector;
  returnFocus = returnLabel = fallbackSelector = null;
  // Return focus to the opener; if it was re-rendered, find its twin by label or the given fallback
  let tries = 0;
  const restore = () => {
    const target =
      (el?.isConnected ? el : null) ??
      (label ? document.querySelector<HTMLElement>(`[aria-label="${CSS.escape(label)}"]`) : null) ??
      (fallback ? document.querySelector<HTMLElement>(fallback) : null);
    if (target && !target.closest("[inert]")) target.focus();
    else if (tries++ < 30) window.setTimeout(restore, 50);
  };
  window.setTimeout(restore, 30);
}

/** Loads the game again after a load error. */
export function retryGame() {
  if (!snapshot.mode) return;
  const mode = snapshot.mode;
  offEngine?.();
  engine?.destroy();
  engine = createEngine();
  offEngine = engine.onChange(() => refresh());
  refresh({ mode });
}

export const isGameOpen = () => snapshot.mode !== null;

/** Subscribe to game state changes outside React (used by the room sounds). */
export function subscribeGame(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
export const getGameMode = () => snapshot.mode;

export function useGame() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => snapshot,
    () => CLOSED
  );
}

export function useGameOpen() {
  return useGame().mode !== null;
}
