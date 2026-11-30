"use client";

import { Component, useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { hero } from "../content/portfolio-data";
import { PanelContent } from "./room-panels";
import type { SceneProps } from "./scene/scene-canvas";
import { HOTSPOTS, MENU, hotspot, type Hotspot } from "./scene/sections";
import { viewFromUrl, type ViewId } from "./scene/views";
import { TOTAL, isFound, markFound, useProgress } from "./scene/progress";
import TvHud from "./game/tv-hud";
import { getEngine, getGameMode, openGame, setGameMode, useGame } from "./game/store";
import { emitUse } from "./scene/events";
import { play, setSoundEnabled, useSoundEnabled } from "./scene/sfx";

const CONSOLE_HINT = '.scene-layer [aria-label="Game console: Play Maze Mayhem"]';

/*
  Decides between the 3D room and the 2D page.
  An inline script in the layout sets <html data-mode="3d"> before paint when the visitor has a wide screen,
  a fine pointer, no reduced-motion preference, working WebGL and hasn't chosen the simple view.
  The 2D page is always server-rendered underneath, so search engines, no-JS visitors and fallbacks get full content.
*/

const STAGES = [
  { label: "Loading 3D engine", pct: 12 },
  { label: "Building the room", pct: 45 },
  { label: "Preparing lights and shadows", pct: 75 },
  { label: "Ready", pct: 100 }
] as const;

class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function Experience() {
  const [active, setActive] = useState(false);
  const [Scene, setScene] = useState<ComponentType<SceneProps> | null>(null);
  const [stage, setStage] = useState(0);
  const [loaderGone, setLoaderGone] = useState(false);

  const [view, setView] = useState<ViewId>("room");
  const viewRef = useRef(view);
  viewRef.current = view;
  const game = useGame();
  const soundOn = useSoundEnabled();
  const [hintsVisible, setHintsVisible] = useState(true);
  const [howToOpen, setHowToOpen] = useState(false);
  const [rewardOpen, setRewardOpen] = useState(false);
  const progress = useProgress();
  const [sectionsOpen, setSectionsOpen] = useState(false);
  const sectionsRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLElement>(null);

  const spot = view === "room" ? undefined : hotspot(view);
  const panel = spot?.panel;

  const exitTo2D = useCallback((remember: boolean) => {
    if (remember) window.localStorage.setItem("view", "simple");
    // the room is going away: a game on its TV continues in the full-screen overlay, same state
    if (getGameMode() === "tv") setGameMode("overlay", "The room screen stopped. The game continues here.");
    delete document.documentElement.dataset.mode;
    document.body.style.cursor = "";
    setActive(false);
  }, []);

  useEffect(() => {
    if (document.documentElement.dataset.mode !== "3d") return;
    setActive(true);
    const fromUrl = viewFromUrl();
    setView(fromUrl);
    if (fromUrl !== "room") markFound(fromUrl); // a deep link counts as a visit
    setHintsVisible(window.localStorage.getItem("hints") !== "off");
    setHowToOpen(window.localStorage.getItem("room-howto-seen") !== "1");
    import("./scene/scene-canvas")
      .then((m) => {
        setScene(() => m.default);
        setStage(1);
      })
      .catch(() => exitTo2D(false));
  }, [exitTo2D]);

  const onBuilt = useCallback(() => setStage((s) => Math.max(s, 2)), []);
  const onReady = useCallback(() => {
    setStage(3);
    window.setTimeout(() => setLoaderGone(true), 650);
  }, []);

  // Plays Maze Mayhem on the room TV: close any panel, fly to the TV, then start the game
  const startTv = useCallback((opener: HTMLElement | null) => {
    setView("room");
    returnFocus.current = null;
    openGame(opener, CONSOLE_HINT, "tv");
    // hold the game still while the camera flies to the screen
    getEngine()?.setPaused(true);
    window.setTimeout(() => getEngine()?.setPaused(false), 750);
  }, []);

  // "Play Maze Mayhem" on the project card (room panel) asks for the TV through this event
  useEffect(() => {
    const onPlay = () => {
      visitRef.current("console");
      startTv(null);
    };
    window.addEventListener("maze-play", onPlay);
    return () => window.removeEventListener("maze-play", onPlay);
  }, [startTv]);

  // The game moved onto the TV (e.g. "Back to room screen" from full screen): show the room, no panel
  useEffect(() => {
    if (game.mode === "tv") setView("room");
  }, [game.mode]);

  // Counts a section as found and picks the matching sound; the reward toast never blocks anything
  const visitRef = useRef<(id: Hotspot["id"]) => void>(() => undefined);
  const visit = (id: Hotspot["id"]) => {
    const r = markFound(id);
    if (r.justCompleted) {
      play("reward");
      setRewardOpen(true);
    } else play(r.isNew ? "found" : "open");
  };
  visitRef.current = visit;

  const select = useCallback((id: Hotspot["id"]) => {
    // The console plays the real game instead of opening a panel
    emitUse(id);
    if (hotspot(id)?.action === "game") {
      visit(id); // sound plays before the game takes over the audio
      const active = document.activeElement;
      startTv(active instanceof HTMLElement && active !== document.body ? active : null);
      return;
    }
    visit(id);
    const el = document.activeElement;
    if (!returnFocus.current && el instanceof HTMLElement && el !== document.body) returnFocus.current = el;
    setView(id);
  }, []);

  const back = useCallback(() => {
    if (viewRef.current !== "room") play("close");
    setView("room");
    const el = returnFocus.current;
    returnFocus.current = null;
    if (!el) return;
    // Return focus to whatever opened the panel. Hints unmount while a panel is open,
    // so if the original button is gone, find its remounted twin by label.
    const label = el.getAttribute("aria-label");
    let tries = 0;
    const restore = () => {
      const target = el.isConnected
        ? el
        : label
          ? document.querySelector<HTMLElement>(`.scene-layer [aria-label="${CSS.escape(label)}"]`)
          : null;
      if (target) target.focus();
      else if (tries++ < 20) window.setTimeout(restore, 50);
    };
    window.setTimeout(restore, 50);
  }, []);

  // Keep the address bar in sync so a section can be linked directly
  useEffect(() => {
    if (!active) return;
    const url = new URL(window.location.href);
    if (view === "room") url.searchParams.delete("view");
    else url.searchParams.set("view", view);
    window.history.replaceState(null, "", url);
  }, [view, active]);

  // Esc goes back to the room
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && view !== "room") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, view, back]);

  // When a panel opens: focus its heading, and scroll to a specific item when the object asks for one
  useEffect(() => {
    if (!panel || !panelRef.current) return;
    const root = panelRef.current;
    root.scrollTop = 0;
    const t = window.setTimeout(() => {
      root.querySelector<HTMLElement>("#panel-title")?.focus({ preventScroll: true });
      if (spot?.focus) {
        const target = root.querySelector<HTMLElement>(`#${spot.focus}`);
        if (target) {
          target.scrollIntoView({ block: "start", behavior: "smooth" });
          target.classList.remove("room-project--flash");
          void target.offsetWidth;
          target.classList.add("room-project--flash");
        }
      }
    }, 380);
    return () => window.clearTimeout(t);
  }, [panel, spot?.focus, view]);

  // the reward toast dismisses itself after a few seconds
  useEffect(() => {
    if (!rewardOpen) return;
    const t = window.setTimeout(() => setRewardOpen(false), 8000);
    return () => window.clearTimeout(t);
  }, [rewardOpen]);

  const closeHowTo = () => {
    setHowToOpen(false);
    window.localStorage.setItem("room-howto-seen", "1");
  };

  // close the sections list when clicking anywhere else
  useEffect(() => {
    if (!sectionsOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!sectionsRef.current?.contains(e.target as Node)) setSectionsOpen(false);
    };
    window.addEventListener("pointerdown", onDown, true);
    return () => window.removeEventListener("pointerdown", onDown, true);
  }, [sectionsOpen]);

  const toggleHints = () => {
    setHintsVisible((v) => {
      window.localStorage.setItem("hints", v ? "off" : "on");
      return !v;
    });
  };

  if (!active) return null;

  const current = STAGES[stage];
  const panelOpen = Boolean(panel);

  return (
    <div className="scene-layer">
      <h1 className="sr-only">Amine Telouani: interactive 3D room portfolio</h1>
      {Scene ? (
        <SceneBoundary onError={() => exitTo2D(false)}>
          <div className="absolute inset-0">
            <Scene
              view={view}
              panelOpen={panelOpen}
              paused={game.mode === "overlay"}
              playing={game.mode === "tv"}
              hintsVisible={hintsVisible}
              onSelect={select}
              onBack={back}
              onBuilt={onBuilt}
              onReady={onReady}
              onContextLost={() => exitTo2D(false)}
              complete={progress.complete}
            />
          </div>
        </SceneBoundary>
      ) : null}

      {/* Top bar: name, quick menu, hint toggle, simple view */}
      <header
        inert={game.mode === "tv"}
        className={`pointer-events-none absolute inset-x-0 top-0 z-30 flex h-16 items-center justify-between gap-6 px-6 transition-opacity sm:px-8 ${game.mode === "tv" ? "opacity-40" : ""}`}
      >
        <button
          type="button"
          onClick={back}
          aria-label="Amine Telouani, back to the room overview"
          className="pointer-events-auto text-[17px] font-semibold tracking-[0.02em] [font-family:var(--font-display)] [font-variation-settings:'wdth'_125]"
        >
          AT<span className="text-[var(--accent)]">.</span>
        </button>
        <nav aria-label="Sections" className="scene-bar pointer-events-auto">
          {MENU.map((item) => (
            <button
              key={item.view}
              type="button"
              onClick={() => select(item.view)}
              aria-current={view === item.view ? "true" : undefined}
              className="scene-bar__item"
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="pointer-events-auto flex items-center gap-2">
          <div
            ref={sectionsRef}
            className="relative"
            // Esc closes the list from the counter button or from inside the list
            onKeyDown={(e) => {
              if (e.key === "Escape" && sectionsOpen) {
                e.stopPropagation();
                setSectionsOpen(false);
                sectionsRef.current?.querySelector<HTMLElement>("button")?.focus();
              }
            }}
          >
            <button
              type="button"
              onClick={() => setSectionsOpen((o) => !o)}
              aria-expanded={sectionsOpen}
              aria-controls="sections-list"
              className={`scene-chip scene-progress ${progress.complete ? "scene-progress--done" : ""}`}
            >
              <span className="hidden xl:inline">Sections found&nbsp;</span>
              <span className="sr-only xl:hidden">Sections found </span>
              <span className="tabular font-medium text-[var(--foreground)]" aria-live="polite">
                {progress.count}/{TOTAL}
              </span>
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className={`ml-1.5 transition-transform ${sectionsOpen ? "rotate-180" : ""}`}>
                <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            {sectionsOpen ? (
              <div
                id="sections-list"
                className="scene-sections"
              >
                <p className="scene-sections__head">
                  {progress.count} of {TOTAL} found
                </p>
                <ul className="m-0 list-none p-0">
                  {HOTSPOTS.map((h) => {
                    const done = isFound(h.id);
                    return (
                      <li key={h.id}>
                        <button
                          type="button"
                          className="scene-sections__item"
                          onClick={() => {
                            setSectionsOpen(false);
                            select(h.id);
                          }}
                        >
                          <span className={`scene-sections__mark ${done ? "scene-sections__mark--done" : ""}`} aria-hidden="true">
                            {done ? (
                              <svg width="10" height="10" viewBox="0 0 12 12">
                                <path d="M2.5 6.5 5 9l4.5-5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            ) : null}
                          </span>
                          <span className="flex-1 text-left">
                            {h.title}
                            <span className="block text-[12px] text-[var(--muted)]">{h.object}</span>
                          </span>
                          <span className="sr-only">{done ? "found" : "not found yet"}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </div>
          <button type="button" onClick={() => setHowToOpen(true)} className="scene-chip" aria-label="How to play" aria-expanded={howToOpen}>
            <span aria-hidden="true" className="font-semibold">?</span>
            <span className="ml-1.5 hidden xl:inline">How to play</span>
          </button>
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundOn)}
            aria-pressed={soundOn}
            aria-label="Room sound"
            className="scene-chip"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mr-1.5">
              <path d="M4 9v6h4l5 4V5L8 9H4z" />
              {soundOn ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
            </svg>
            <span className="hidden lg:inline">{soundOn ? "Sound on" : "Sound off"}</span>
          </button>
          <button type="button" onClick={toggleHints} aria-pressed={!hintsVisible} className="scene-chip">
            {hintsVisible ? "Hide hints" : "Show hints"}
          </button>
          <button type="button" onClick={() => exitTo2D(true)} className="scene-chip">
            Simple view
          </button>
        </div>
      </header>

      {/* The intro lives on the poster in the room (the "intro" section); screen readers still get it here */}
      <section aria-label="Introduction" className="sr-only">
        <p>{hero.kicker}</p>
        <p>{hero.title}</p>
        <p>{hero.intro}</p>
      </section>

      {/* How to play: shown on the first visit, reopenable from the top bar, never blocking */}
      {howToOpen && loaderGone && !game.mode ? (
        <section className="scene-howto" aria-labelledby="howto-title">
          <div className="flex items-start justify-between gap-4">
            <h2 id="howto-title" className="text-[18px] [font-variation-settings:'wdth'_112]">
              How to play
            </h2>
            <button type="button" onClick={closeHowTo} className="scene-chip h-8" aria-label="Close how to play">
              Close
            </button>
          </div>
          <ul className="m-0 mt-3 list-none space-y-2 p-0 text-[14px] leading-6 text-[var(--muted)]">
            <li>Click an object, or its amber marker, to open a section.</li>
            <li>
              Walk by clicking the floor, or with <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or the arrow keys.
            </li>
            <li>
              Next to an object, press <kbd>E</kbd> to use it. <kbd>Esc</kbd> goes back.
            </li>
            <li>Find all {TOTAL} sections. The game console plays Maze Mayhem.</li>
            <li>In a hurry? Use the menu above, or Simple view.</li>
          </ul>
          <button type="button" onClick={closeHowTo} className="mt-4 inline-flex h-9 items-center rounded-lg bg-[var(--accent)] px-4 text-[14px] font-medium text-[var(--accent-ink)]">
            Got it
          </button>
        </section>
      ) : null}

      {/* Reward when every section has been found */}
      {game.mode === "tv" ? <TvHud /> : null}

      {rewardOpen && !game.mode ? (
        <div className="scene-toast" role="status">
          <span aria-hidden="true" className="scene-toast__star">★</span>
          <p>You found every section.</p>
          <button type="button" onClick={() => setRewardOpen(false)} className="scene-chip h-8">
            Close
          </button>
        </div>
      ) : null}

      {/* Section panel */}
      <aside
        ref={panelRef}
        aria-labelledby={panelOpen ? "panel-title" : undefined}
        aria-hidden={!panelOpen}
        inert={!panelOpen}
        className={`scene-panel ${panelOpen ? "scene-panel--open" : ""}`}
      >
        <div className="sticky top-0 z-10 -mx-6 mb-5 flex items-center justify-between bg-[color-mix(in_srgb,var(--background)_92%,transparent)] px-6 py-3 backdrop-blur">
          <button type="button" onClick={back} className="scene-chip">
            <span aria-hidden="true" className="mr-1.5">
              ←
            </span>
            Back to room
          </button>
          {spot ? <span className="text-[13px] text-[var(--muted)]">{spot.object}</span> : null}
        </div>
        {panel ? (
          <div key={view} className="room-panel-body">
            <PanelContent id={panel} />
          </div>
        ) : null}
      </aside>

      {!loaderGone ? (
        <div
          className={`scene-loader ${stage === 3 ? "scene-loader--done" : ""}`}
          role="progressbar"
          aria-label="Loading the 3D room"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={current.pct}
          aria-valuetext={current.label}
        >
          <div className="w-[260px]">
            <p className="text-[20px] font-semibold [font-family:var(--font-display)] [font-variation-settings:'wdth'_118]">
              Amine Telouani
            </p>
            <div className="mt-5 h-[3px] overflow-hidden rounded-full bg-[var(--line)]">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-[width] duration-500 ease-out"
                style={{ width: `${current.pct}%` }}
              />
            </div>
            <p className="mt-3 flex justify-between text-[13px] text-[var(--muted)]">
              <span>{current.label}</span>
              <span className="tabular">{current.pct}%</span>
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
