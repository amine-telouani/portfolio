import type { ViewId } from "./views";

export type PanelId = "intro" | "about" | "projects" | "experience" | "background" | "skills" | "github" | "contact";

/** A clickable object: which camera view it flies to, which panel it opens, and where its hint sits. */
export type Hotspot = {
  id: Exclude<ViewId, "room" | "tv">;
  object: string; // what the visitor sees
  title: string; // what it opens
  panel: PanelId;
  focus?: string; // element id to scroll to inside the panel
  action?: "game"; // opens the Maze Mayhem overlay instead of a panel
  hint: [number, number, number];
};

export const HOTSPOTS: Hotspot[] = [
  { id: "intro", object: "Poster", title: "Introduction", panel: "intro", hint: [-3.3, 2.78, -0.8] },
  { id: "about", object: "Portrait and badge", title: "About", panel: "about", hint: [-3.25, 2.78, -2.2] },
  { id: "projects", object: "Monitor", title: "Projects", panel: "projects", hint: [1.0, 1.98, -3.05] },
  { id: "console", object: "Game console", title: "Play Maze Mayhem", panel: "projects", focus: "project-maze-mayhem", action: "game", hint: [2.75, 1.3, 1.4] },
  { id: "bloodmatcher", object: "Tablet", title: "BloodMatcher", panel: "projects", focus: "project-bloodmatcher", hint: [2.95, 1.22, -0.22] },
  { id: "experience", object: "Whiteboard", title: "Experience and training", panel: "experience", hint: [-1.75, 2.95, -3.3] },
  { id: "background", object: "Lab bench", title: "Earlier technical background", panel: "background", hint: [-2.95, 1.62, 0.4] },
  { id: "skills", object: "Binders", title: "Skills", panel: "skills", hint: [2.25, 2.78, -3.2] },
  { id: "github", object: "Laptop", title: "GitHub", panel: "github", hint: [2.1, 1.42, -2.75] },
  { id: "contact", object: "Mail tray", title: "Contact", panel: "contact", hint: [0.12, 1.08, -2.72] }
];

export const hotspot = (id: ViewId) => HOTSPOTS.find((h) => h.id === id);

/** Top menu: quick access to the main sections (each flies to its object). */
export const MENU: { label: string; view: Hotspot["id"] }[] = [
  { label: "About", view: "about" },
  { label: "Projects", view: "projects" },
  { label: "BloodMatcher", view: "bloodmatcher" },
  { label: "Experience", view: "experience" },
  { label: "Skills", view: "skills" },
  { label: "Contact", view: "contact" }
];
