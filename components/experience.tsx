"use client";

import { Component, useCallback, useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { hero } from "../content/portfolio-data";
import { PanelContent } from "./room-panels";
import type { SceneProps } from "./scene/scene-canvas";
import { MENU, hotspot, type Hotspot } from "./scene/sections";
import { viewFromUrl, type ViewId } from "./scene/views";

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
  const [hintsVisible, setHintsVisible] = useState(true);
  const [introSeen, setIntroSeen] = useState(true);
  const returnFocus = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLElement>(null);

  const spot = view === "room" ? undefined : hotspot(view);
  const panel = spot?.panel;

  const exitTo2D = useCallback((remember: boolean) => {
    if (remember) window.localStorage.setItem("view", "simple");
    delete document.documentElement.dataset.mode;
    document.body.style.cursor = "";
    setActive(false);
  }, []);

  useEffect(() => {
    if (document.documentElement.dataset.mode !== "3d") return;
    setActive(true);
    setView(viewFromUrl());
    setHintsVisible(window.localStorage.getItem("hints") !== "off");
    setIntroSeen(window.localStorage.getItem("room-intro-seen") === "1");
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

  const select = useCallback((id: Hotspot["id"]) => {
    const el = document.activeElement;
    if (!returnFocus.current && el instanceof HTMLElement && el !== document.body) returnFocus.current = el;
    setView(id);
    setIntroSeen(true);
    window.localStorage.setItem("room-intro-seen", "1");
  }, []);

  const back = useCallback(() => {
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
              hintsVisible={hintsVisible}
              onSelect={select}
              onBack={back}
              onBuilt={onBuilt}
              onReady={onReady}
              onContextLost={() => exitTo2D(false)}
            />
          </div>
        </SceneBoundary>
      ) : null}

      {/* Top bar: name, quick menu, hint toggle, simple view */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex h-16 items-center justify-between gap-6 px-6 sm:px-8">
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
          <button type="button" onClick={toggleHints} aria-pressed={!hintsVisible} className="scene-chip">
            {hintsVisible ? "Hide hints" : "Show hints"}
          </button>
          <button type="button" onClick={() => exitTo2D(true)} className="scene-chip">
            Simple view
          </button>
        </div>
      </header>

      {/* Intro card in the overview: the page headline, from the shared content */}
      <section aria-label="Introduction" className={`scene-intro ${view === "room" && loaderGone ? "" : "scene-intro--hidden"}`}>
        <p className="flex items-center gap-2 text-[13px] text-[var(--muted)]">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          {hero.kicker}
        </p>
        <h2 className="mt-2 text-[24px] leading-[1.15] [font-variation-settings:'wdth'_112]">{hero.title}</h2>
        <p className="mt-2 text-[15px] leading-6 text-[var(--muted)]">{hero.intro}</p>
      </section>

      {/* First-visit hint */}
      {!introSeen && loaderGone && view === "room" ? (
        <p className="scene-tip" role="status">
          Click an object to open a section, or use the menu.
        </p>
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
