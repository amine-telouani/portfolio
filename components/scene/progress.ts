"use client";

import { useSyncExternalStore } from "react";
import { HOTSPOTS } from "./sections";

/*
  Light goal: discover every clickable section in the room. Saved in localStorage.
  Nothing is ever locked behind it; it only counts what the visitor has opened.
*/

const KEY = "room-found";
export const TOTAL = HOTSPOTS.length;

let found = new Set<string>();
let loaded = false;
const listeners = new Set<() => void>();
let snapshot = { count: 0, complete: false };
const SERVER_SNAPSHOT = { count: 0, complete: false };

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    if (Array.isArray(raw)) found = new Set(raw.filter((id) => HOTSPOTS.some((h) => h.id === id)));
  } catch {
    found = new Set();
  }
  snapshot = { count: found.size, complete: found.size >= TOTAL };
}

/** Records a visit. Returns what changed so the caller can celebrate. */
export function markFound(id: string): { isNew: boolean; justCompleted: boolean } {
  load();
  if (found.has(id) || !HOTSPOTS.some((h) => h.id === id)) return { isNew: false, justCompleted: false };
  found.add(id);
  window.localStorage.setItem(KEY, JSON.stringify([...found]));
  const complete = found.size >= TOTAL;
  const justCompleted = complete && !snapshot.complete;
  snapshot = { count: found.size, complete };
  listeners.forEach((l) => l());
  return { isNew: true, justCompleted };
}

export const isFound = (id: string) => {
  load();
  return found.has(id);
};

export function useProgress() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => {
      load();
      return snapshot;
    },
    () => SERVER_SNAPSHOT
  );
}
