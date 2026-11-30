"use client";

import { lazy, Suspense } from "react";
import { openGame, roomAvailable, useGame } from "./store";

// The overlay, the emulator (jsnes) and the ROM are only downloaded when the game opens.
const MazeMayhem = lazy(() => import("./maze-mayhem"));

export default function GameHost() {
  const { mode, status } = useGame();
  if (mode !== "overlay") return null;
  return (
    <Suspense
      fallback={
        // When the game is already running (moved from the room TV), no loading screen: the view appears as soon as its code is ready
        status === "ready" ? null : (
          <div className="game-overlay" role="dialog" aria-modal="true" aria-label="Maze Mayhem">
            <p className="m-auto text-[15px] text-[#a3a3a0]">Loading the game…</p>
          </div>
        )
      }
    >
      <MazeMayhem />
    </Suspense>
  );
}

/** "Play Maze Mayhem" button for project cards (2D page and the room's Projects panel). */
export function PlayButton({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        // In the 3D room the game plays on the TV; everywhere else in the full-screen overlay
        if (roomAvailable()) window.dispatchEvent(new CustomEvent("maze-play"));
        else openGame(e.currentTarget);
      }}
      className={`inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--accent)] px-3.5 text-[14px] font-medium text-[var(--accent-ink)] transition-[filter] hover:brightness-110 ${className}`}
    >
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
        <path d="M2 1.2v9.6L10.6 6z" fill="currentColor" />
      </svg>
      Play Maze Mayhem
    </button>
  );
}
