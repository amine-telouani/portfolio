"use client";

import { useSyncExternalStore } from "react";
import { isGameOpen, subscribeGame } from "../game/store";

/*
  Room sound effects, synthesised with WebAudio (oscillators + envelopes; no audio files).
  Muted by default. The choice is saved in localStorage ("room-sound" = "on" | "off").
  The AudioContext is only created after the visitor turns sound on (a user gesture).
*/

export type Sfx = "hover" | "open" | "close" | "step" | "found" | "reward";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = false;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  enabled = window.localStorage.getItem("room-sound") === "on";
  // Sound was left on last visit: create the AudioContext on the first gesture, never before
  if (enabled) {
    const onGesture = () => {
      window.removeEventListener("pointerdown", onGesture, true);
      window.removeEventListener("keydown", onGesture, true);
      if (enabled) ensureContext().resume().catch(() => undefined);
    };
    window.addEventListener("pointerdown", onGesture, true);
    window.addEventListener("keydown", onGesture, true);
  }
}

// While Maze Mayhem is open it owns the audio: the room's context is suspended so only one runs at a time
let gameWatch = false;
function watchGame() {
  if (gameWatch) return;
  gameWatch = true;
  let wasOpen = isGameOpen();
  subscribeGame(() => {
    const open = isGameOpen();
    if (open === wasOpen || !ctx) return;
    wasOpen = open;
    if (open) ctx.suspend().catch(() => undefined);
    else if (enabled) ctx.resume().catch(() => undefined);
  });
}

function ensureContext() {
  watchGame();
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.22;
  master.connect(ctx.destination);
  return ctx;
}

export function setSoundEnabled(on: boolean) {
  load();
  enabled = on;
  window.localStorage.setItem("room-sound", on ? "on" : "off");
  if (on) {
    ensureContext().resume().catch(() => undefined);
    play("open");
  } else ctx?.suspend().catch(() => undefined);
  listeners.forEach((l) => l());
}

export function useSoundEnabled() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => {
      load();
      return enabled;
    },
    () => false
  );
}

/** One enveloped oscillator note. */
function tone(type: OscillatorType, freq: number, start: number, dur: number, peak: number, endFreq?: number) {
  const c = ctx!;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + Math.min(0.012, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(master!);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

/** Short filtered noise burst (footstep). */
function noise(start: number, dur: number, peak: number, cutoff: number) {
  const c = ctx!;
  const len = Math.ceil(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = cutoff;
  const g = c.createGain();
  g.gain.value = peak;
  src.connect(f).connect(g).connect(master!);
  src.start(start);
}

let lastStep = 0;

export function play(name: Sfx) {
  load();
  // The Maze Mayhem overlay owns the audio while it is open
  if (!enabled || !ctx || ctx.state !== "running" || isGameOpen()) return;
  const t = ctx.currentTime + 0.005;
  switch (name) {
    case "hover":
      tone("triangle", 880, t, 0.06, 0.25);
      break;
    case "open":
      tone("sine", 392, t, 0.12, 0.35, 523);
      tone("triangle", 784, t + 0.05, 0.14, 0.18);
      break;
    case "close":
      tone("sine", 523, t, 0.12, 0.3, 349);
      break;
    case "step": {
      if (t - lastStep < 0.22) return;
      lastStep = t;
      noise(t, 0.05, 0.35, 900);
      break;
    }
    case "found":
      [659, 784, 988].forEach((f, i) => tone("triangle", f, t + i * 0.07, 0.16, 0.25));
      break;
    case "reward":
      [523, 659, 784, 1047].forEach((f, i) => tone("triangle", f, t + i * 0.09, 0.28, 0.28));
      tone("sine", 262, t, 0.6, 0.15);
      break;
  }
}
