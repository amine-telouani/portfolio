"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { BTN } from "./engine";
import { closeGame, getEngine, retryGame, roomAvailable, setGameMode, useGame, useGameKeys } from "./store";

/*
  Full-screen view of the shared Maze Mayhem engine (see engine.ts). Used on the 2D page, on phones,
  and from the room's "Full screen" button. The engine keeps running when this view closes or
  hands the game back to the room's TV.
*/

function useMedia(query: string) {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return match;
}

export default function MazeMayhem() {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const game = useGame();
  const touch = useMedia("(hover: none), (pointer: coarse)");
  const [canUseRoom, setCanUseRoom] = useState(false);
  const engine = getEngine();

  useGameKeys(game.mode === "overlay", closeGame);

  useEffect(() => setCanUseRoom(roomAvailable()), []);

  // Mirror the engine's frame onto this view's canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!engine || !canvas) return;
    const g = canvas.getContext("2d")!;
    const draw = () => g.drawImage(engine.canvas, 0, 0);
    draw();
    return engine.onFrame(draw);
  }, [engine]);

  // Focus the game on open; no scrolling behind it while playing
  useEffect(() => {
    rootRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const ready = game.status === "ready";

  return (
    <div ref={rootRef} tabIndex={-1} className="game-overlay" role="dialog" aria-modal="true" aria-labelledby="game-title">
      <header className="game-bar">
        <h2 id="game-title" className="text-[20px] leading-none [font-variation-settings:'wdth'_112]">
          Maze Mayhem
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={`game-chip ${game.sound ? "" : "game-chip--accent"}`}
            aria-pressed={game.sound}
            onClick={() => engine?.setSound(!game.sound)}
          >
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
              rootRef.current?.focus();
            }}
            disabled={!ready}
          >
            Restart
          </button>
          {canUseRoom ? (
            <button type="button" className="game-chip" onClick={() => setGameMode("tv")}>
              Back to room screen
            </button>
          ) : null}
          <button type="button" className="game-chip" onClick={closeGame}>
            Exit <span className="ml-1 text-[12px] opacity-70">Esc</span>
          </button>
        </div>
      </header>

      {game.notice ? (
        <p className="game-notice" role="status">
          {game.notice}
        </p>
      ) : null}

      <div className={`game-stage ${touch ? "game-stage--touch" : ""}`}>
        <div className="game-screen-wrap">
          <canvas ref={canvasRef} width={256} height={240} className="game-screen" aria-label="Maze Mayhem game screen" />
          {game.status === "loading" ? <p className="game-status">Loading the emulator…</p> : null}
          {game.status === "error" ? (
            <div className="game-status">
              <p>The game couldn&apos;t load. Check your connection and try again.</p>
              <button type="button" className="game-chip mt-3" onClick={retryGame}>
                Try again
              </button>
            </div>
          ) : null}
          {game.paused && ready ? (
            <p className="game-status game-status--paused">
              <span className="game-pill-label">Paused</span>
            </p>
          ) : null}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {ready ? (game.paused ? "Game paused" : "Game running") : ""} {game.sound ? "Sound on" : "Sound off"}
      </p>

      {touch ? (
        <TouchPad press={(b, d) => getEngine()?.press(b, d)} />
      ) : (
        <ul className="game-keys" aria-label="Controls">
          <li><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd> Move</li>
          <li><kbd>Z</kbd> A, <kbd>X</kbd> B: shoot</li>
          <li><kbd>Enter</kbd> Start: begin or pause</li>
          <li><kbd>V</kbd> Select</li>
          <li><kbd>Esc</kbd> Exit</li>
        </ul>
      )}
    </div>
  );
}

/* ---------- on-screen controls: multi-touch D-pad, A, B, Select, Start ---------- */

export function TouchPad({ press }: { press: (button: number, down: boolean) => void }) {
  const held = useRef(new Map<number, Set<number>>()); // pointer id -> buttons it holds
  const current = useRef(new Set<number>());

  const sync = () => {
    const next = new Set<number>();
    held.current.forEach((s) => s.forEach((b) => next.add(b)));
    current.current.forEach((b) => !next.has(b) && press(b, false));
    next.forEach((b) => !current.current.has(b) && press(b, true));
    current.current = next;
  };

  const buttonsAt = (x: number, y: number): Set<number> => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-btn], [data-dpad]");
    const out = new Set<number>();
    if (!el) return out;
    if (el.dataset.btn) {
      out.add(Number(el.dataset.btn));
      return out;
    }
    // D-pad: 8-way from the touch position relative to the pad's centre
    const r = el.getBoundingClientRect();
    const dx = (x - (r.left + r.width / 2)) / (r.width / 2);
    const dy = (y - (r.top + r.height / 2)) / (r.height / 2);
    const t = 0.32;
    if (dx < -t) out.add(BTN.LEFT);
    if (dx > t) out.add(BTN.RIGHT);
    if (dy < -t) out.add(BTN.UP);
    if (dy > t) out.add(BTN.DOWN);
    return out;
  };

  const onDown = (e: ReactPointerEvent) => {
    e.preventDefault();
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      /* some pointer sources can't be captured; tracking still works through move events */
    }
    held.current.set(e.pointerId, buttonsAt(e.clientX, e.clientY));
    sync();
  };
  const onMove = (e: ReactPointerEvent) => {
    if (!held.current.has(e.pointerId)) return;
    e.preventDefault();
    held.current.set(e.pointerId, buttonsAt(e.clientX, e.clientY));
    sync();
  };
  const onUp = (e: ReactPointerEvent) => {
    held.current.delete(e.pointerId);
    sync();
  };

  useEffect(() => {
    const cur = current.current;
    return () => cur.forEach((b) => press(b, false));
  }, [press]);

  return (
    <div
      className="game-pad"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onContextMenu={(e) => e.preventDefault()}
      aria-label="Touch controls"
    >
      <div className="game-pad__mid">
        <span className="game-pill" data-btn={BTN.SELECT}>Select</span>
        <span className="game-pill" data-btn={BTN.START}>Start</span>
      </div>
      <div className="game-dpad" data-dpad="" aria-label="D-pad">
        <span className="game-dpad__h" aria-hidden="true" />
        <span className="game-dpad__v" aria-hidden="true" />
      </div>
      <div className="game-ab">
        <span className="game-round" data-btn={BTN.B}>B</span>
        <span className="game-round game-round--a" data-btn={BTN.A}>A</span>
      </div>
    </div>
  );
}
