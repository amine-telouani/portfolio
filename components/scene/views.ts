// Camera poses. Each clickable object has one; "room" is the overview.
export type ViewId = "room" | "intro" | "about" | "projects" | "console" | "bloodmatcher" | "experience" | "background" | "skills" | "github" | "contact" | "tv";

export type View = { position: [number, number, number]; target: [number, number, number] };

export const VIEWS: Record<ViewId, View> = {
  room: { position: [13, 10.4, 13], target: [0, 1.1, 0] },
  intro: { position: [-0.55, 2.15, -0.75], target: [-3.35, 2.05, -0.8] },
  about: { position: [-0.6, 2.4, -1.2], target: [-3.3, 2.0, -2.2] },
  projects: { position: [1.05, 1.55, -0.85], target: [1.0, 1.25, -3.1] },
  console: { position: [4.1, 1.55, 2.95], target: [2.75, 0.6, 1.4] },
  bloodmatcher: { position: [3.85, 1.3, 0.72], target: [2.95, 0.74, -0.2] },
  experience: { position: [-1.1, 2.15, 0.6], target: [-1.7, 2.0, -3.3] },
  background: { position: [0.4, 2.3, 1.6], target: [-2.9, 1.0, 0.4] },
  skills: { position: [2.6, 2.4, -0.5], target: [2.2, 2.35, -3.3] },
  github: { position: [2.9, 1.55, -1.25], target: [2.0, 0.95, -2.75] },
  contact: { position: [0.8, 1.7, -1.3], target: [0.1, 0.85, -2.75] },
  // Playing Maze Mayhem on the TV: straight on to the screen, which fills ~60% of the viewport height
  // at any window size (vertical field of view is fixed), clear of the top bar and the controls strip.
  tv: { position: [3.939, 0.76, 2.207], target: [2.9915, 0.69, 1.2596] }
};

export function viewFromUrl(): ViewId {
  if (typeof window === "undefined") return "room";
  const v = new URLSearchParams(window.location.search).get("view");
  return v && v in VIEWS && v !== "tv" ? (v as ViewId) : "room";
}
