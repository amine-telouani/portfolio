"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const SAMPLES = 220;
const MAX_F = 0.5;
const DB_MIN = -85;
const DB_MAX = 0;
const PAD = { l: 40, r: 8, t: 12, b: 40 };
const START_CURSOR = 0.4;

function noise(i: number) {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x) - 0.5;
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const bump = (c: number, w: number, x: number) => Math.exp(-(((x - c) / w) ** 2));

// Illustrative curves: t runs 0..1 across 0..0.5 cycles per pixel.
function realDb(t: number) {
  const i = Math.round(t * (SAMPLES - 1));
  return -4 - 66 * Math.pow(t, 0.62) + noise(i) * 1.4;
}
function generatedDb(t: number) {
  const i = Math.round(t * (SAMPLES - 1));
  return (
    realDb(t) -
    7 * bump(0.4, 0.14, t) +
    11 * smooth(0.62, 0.95, t) +
    5 * bump(0.5, 0.014, t) +
    4 * bump(0.75, 0.014, t) +
    noise(i + 999) * 1
  );
}

const fmtDb = (v: number) => `${v.toFixed(1).replace("-", "−")} dB`;

function cssVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export default function Spectrum() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sizeRef = useRef({ w: 0, h: 0 });
  const progressRef = useRef(0);
  const cursorRef = useRef(START_CURSOR);
  const [cursor, setCursor] = useState(START_CURSOR);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const { w, h } = sizeRef.current;
    if (!canvas || !w) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const fg = cssVar("--foreground");
    const muted = cssVar("--muted");
    const line = cssVar("--line");
    const surface = cssVar("--surface");
    const accent = cssVar("--accent");
    const family = getComputedStyle(canvas).fontFamily;

    const plotW = w - PAD.l - PAD.r;
    const plotH = h - PAD.t - PAD.b;
    const X = (t: number) => PAD.l + t * plotW;
    const Y = (db: number) => PAD.t + ((DB_MAX - db) / (DB_MAX - DB_MIN)) * plotH;

    // Shaded bands where the two signals differ; labels only where they fit
    ctx.font = `500 12px ${family}`;
    ctx.textAlign = "left";
    for (const b of [
      { from: 0.26, to: 0.54, label: "Generated weaker" },
      { from: 0.66, to: 1, label: "Generated stronger" }
    ]) {
      const bx = X(b.from);
      const bw = X(b.to) - bx;
      ctx.globalAlpha = 0.05;
      ctx.fillStyle = fg;
      ctx.fillRect(bx, PAD.t, bw, plotH);
      ctx.globalAlpha = 1;
      if (ctx.measureText(b.label).width + 16 <= bw) {
        ctx.fillStyle = muted;
        ctx.fillText(b.label, bx + 8, PAD.t + 16);
      }
    }

    // Grid and axes
    ctx.font = `12px ${family}`;
    ctx.lineWidth = 1;
    ctx.strokeStyle = line;
    ctx.fillStyle = muted;
    ctx.textAlign = "right";
    for (const db of [-20, -40, -60, -80]) {
      const y = Math.round(Y(db)) + 0.5;
      ctx.beginPath();
      ctx.moveTo(PAD.l, y);
      ctx.lineTo(w - PAD.r, y);
      ctx.stroke();
      ctx.fillText(`${db}`.replace("-", "−"), PAD.l - 8, y + 4);
    }
    ctx.textAlign = "center";
    for (let f = 0; f <= 5; f++) {
      ctx.fillText((f / 10).toFixed(1), X(f / 5), PAD.t + plotH + 18);
    }
    const axisTitle = "Spatial frequency (cycles per pixel), power in dB";
    ctx.fillText(
      ctx.measureText(axisTitle).width <= plotW ? axisTitle : "Cycles per pixel, power in dB",
      PAD.l + plotW / 2,
      h - 4
    );

    // Curves, revealed left to right
    ctx.save();
    ctx.beginPath();
    ctx.rect(PAD.l - 2, 0, progressRef.current * plotW + 4, h);
    ctx.clip();
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    const series: [(t: number) => number, string, number][] = [
      [realDb, fg, 0.7],
      [generatedDb, accent, 1]
    ];
    for (const [fn, color, alpha] of series) {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.beginPath();
      for (let k = 0; k < SAMPLES; k++) {
        const t = k / (SAMPLES - 1);
        if (k === 0) ctx.moveTo(X(t), Y(fn(t)));
        else ctx.lineTo(X(t), Y(fn(t)));
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Cursor
    const ct = cursorRef.current;
    if (progressRef.current >= ct) {
      const cx = Math.round(X(ct)) + 0.5;
      ctx.strokeStyle = muted;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, PAD.t);
      ctx.lineTo(cx, PAD.t + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const [fn, color] of series) {
        ctx.beginPath();
        ctx.arc(X(ct), Y(fn(ct)), 4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = surface;
        ctx.stroke();
      }
    }
  }, []);

  // Size the canvas to its container
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const resize = () => {
      const w = Math.round(wrap.clientWidth);
      const h = w < 480 ? 220 : 260;
      const dpr = window.devicePixelRatio || 1;
      sizeRef.current = { w, h };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      render();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [render]);

  // Redraw on theme change and once fonts are ready
  useEffect(() => {
    const mo = new MutationObserver(render);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.fonts?.ready.then(render);
    return () => mo.disconnect();
  }, [render]);

  // Draw the curves in once, when the chart scrolls into view
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      progressRef.current = 1;
      render();
      return;
    }
    let raf = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / 1400);
          progressRef.current = 1 - Math.pow(1 - p, 3);
          render();
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.35 }
    );
    io.observe(canvas);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [render]);

  const move = useCallback(
    (t: number) => {
      const next = Math.min(1, Math.max(0, t));
      cursorRef.current = next;
      setCursor(next);
      render();
    },
    [render]
  );

  const fromPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    move((e.clientX - rect.left - PAD.l) / (rect.width - PAD.l - PAD.r));
  };

  const f = cursor * MAX_F;
  const real = realDb(cursor);
  const gen = generatedDb(cursor);

  return (
    <figure className="m-0">
      <dl className="m-0 mb-4 flex flex-wrap gap-x-6 gap-y-2 text-[13px]">
        <div className="flex items-baseline gap-2">
          <dt className="text-[var(--muted)]">Frequency</dt>
          <dd className="tabular m-0 font-medium">{f.toFixed(2)}</dd>
        </div>
        <div className="flex items-baseline gap-2">
          <dt className="flex items-center gap-1.5 text-[var(--muted)]">
            <span aria-hidden="true" className="inline-block h-0.5 w-3.5 bg-[var(--foreground)] opacity-70" />
            Real photo
          </dt>
          <dd className="tabular m-0 font-medium">{fmtDb(real)}</dd>
        </div>
        <div className="flex items-baseline gap-2">
          <dt className="flex items-center gap-1.5 text-[var(--muted)]">
            <span aria-hidden="true" className="inline-block h-0.5 w-3.5 bg-[var(--accent)]" />
            Generated image
          </dt>
          <dd className="tabular m-0 font-medium text-[var(--accent)]">{fmtDb(gen)}</dd>
        </div>
      </dl>
      <div ref={wrapRef} className="w-full">
        <canvas
          ref={canvasRef}
          role="slider"
          tabIndex={0}
          aria-label="Frequency cursor. Use the arrow keys to compare real and generated image energy."
          aria-orientation="horizontal"
          aria-valuemin={0}
          aria-valuemax={MAX_F}
          aria-valuenow={Number(f.toFixed(3))}
          aria-valuetext={`${f.toFixed(2)} cycles per pixel. Real photo ${fmtDb(real)}, generated image ${fmtDb(gen)}`}
          className="block cursor-ew-resize touch-pan-y"
          style={{ fontFamily: "var(--font-body), system-ui, sans-serif" }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            fromPointer(e);
          }}
          onPointerMove={(e) => {
            if (e.pointerType === "mouse" || e.buttons) fromPointer(e);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight" || e.key === "ArrowUp") {
              e.preventDefault();
              move(cursorRef.current + 0.02);
            } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
              e.preventDefault();
              move(cursorRef.current - 0.02);
            }
          }}
        />
      </div>
      <figcaption className="mt-3 text-[13px] leading-5 text-[var(--muted)]">
        Illustrative curves showing the pattern the detector learns from. Drag or use arrow keys to compare.
      </figcaption>
    </figure>
  );
}
