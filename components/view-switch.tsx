"use client";

import { useEffect, useState } from "react";

/** On the 2D page, offers the 3D room again to desktop visitors who chose the simple view. */
export default function ViewSwitch() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const m = (q: string) => window.matchMedia(q).matches;
    const canvas = document.createElement("canvas");
    const webgl = Boolean(window.WebGLRenderingContext && (canvas.getContext("webgl2") || canvas.getContext("webgl")));
    const eligible =
      !m("(max-width: 899px)") && m("(hover: hover) and (pointer: fine)") && !m("(prefers-reduced-motion: reduce)") && webgl;
    setShow(eligible && document.documentElement.dataset.mode !== "3d");
  }, []);

  if (!show) return null;

  return (
    <button
      type="button"
      onClick={() => {
        window.localStorage.removeItem("view");
        window.location.reload();
      }}
      className="hidden h-9 items-center rounded-lg border border-[var(--line)] px-3 text-[14px] text-[var(--muted)] transition-colors hover:border-[var(--line-strong)] hover:text-[var(--foreground)] md:inline-flex"
    >
      3D room
    </button>
  );
}
