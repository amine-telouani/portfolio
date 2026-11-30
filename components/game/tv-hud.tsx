"use client";

import { useEffect, useRef } from "react";
import { closeGame, getEngine, retryGame, setGameMode, useGame, useGameKeys } from "./store";

/** Controls strip shown while Maze Mayhem plays on the TV in the 3D room. */
export default function TvHud() {
  const game = useGame();
  const ref = useRef<HTMLDivElement>(null);
  const engine = getEngine();
  const ready = game.status === "ready";

  useGameKeys(game.mode === "tv", closeGame);

  useEffect(() => {
    ref.current?.focus();
    // preload the full-screen view so "Full screen" (or an automatic switch) opens without a loading flash
    import("./maze-mayhem").catch(() => undefined);
  }, []);

  return (
    <div ref={ref} tabIndex={-1} className="tv-hud" role="region" aria-label="Maze Mayhem controls">
      <ul className="game-keys tv-hud__keys" aria-label="Controls">
        <li><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> Move</li>
        <li><kbd>Z</kbd> A, <kbd>X</kbd> B: shoot</li>
        <li><kbd>Enter</kbd> Start</li>
        <li><kbd>V</kbd> Select</li>
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        {game.status === "loading" ? <span className="text-[13px] text-[var(--muted)]">Loading the emulator…</span> : null}
        {game.status === "error" ? (
          <>
            <span className="text-[13px] text-[var(--muted)]">The game couldn&apos;t load.</span>
            <button type="button" className="game-chip" onClick={retryGame}>
              Try again
            </button>
          </>
        ) : null}
        {game.paused && ready ? <span className="game-pill-label">Paused</span> : null}
        {game.notice ? (
          <span className="text-[13px] text-[var(--muted)]" role="status">
            {game.notice}
          </span>
        ) : null}
        <button type="button" className={`game-chip ${game.sound ? "" : "game-chip--accent"}`} aria-pressed={game.sound} onClick={() => engine?.setSound(!game.sound)}>
          {game.sound ? "Sound off" : "Sound on"}
        </button>
        <button type="button" className="game-chip" aria-pressed={game.paused} onClick={() => engine?.setPaused(!game.paused)} disabled={!ready}>
          {game.paused ? "Resume" : "Pause"}
        </button>
        <button
          type="button"
          className="game-chip"
          onClick={() => {
            engine?.restart();
            ref.current?.focus();
          }}
          disabled={!ready}
        >
          Restart
        </button>
        <button type="button" className="game-chip" onClick={() => setGameMode("overlay")}>
          Full screen
        </button>
        <button type="button" className="game-chip" onClick={closeGame}>
          Exit <span className="ml-1 text-[12px] opacity-70">Esc</span>
        </button>
      </div>
      <p className="sr-only" aria-live="polite">
        {ready ? (game.paused ? "Game paused" : "Game running on the TV") : ""}
      </p>
    </div>
  );
}
