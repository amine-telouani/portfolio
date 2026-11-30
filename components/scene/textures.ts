import * as THREE from "three";

/** Draws onto a canvas and returns it as a texture. All scene artwork is generated here, no external images. */
export function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d")!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

const FONT_DISPLAY = "'Archivo', 'Arial Black', sans-serif";
const FONT_BODY = "'IBM Plex Sans', Arial, sans-serif";

function fontFamily(varName: string, fallback: string) {
  // next/font exposes the real (hashed) family names through CSS variables on <body>
  const v = getComputedStyle(document.body).getPropertyValue(varName).trim();
  return v ? `${v}, ${fallback}` : fallback;
}

export const fonts = {
  display: () => fontFamily("--font-display", FONT_DISPLAY),
  body: () => fontFamily("--font-body", FONT_BODY)
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Monitor: the detector's Streamlit app in its starting state, drawn from streamlit_app.py.
 * Title, intro line and uploader label come from the app code; "Drag and drop file here",
 * "Limit 200MB per file" and "Browse files" are Streamlit's own uploader text. No result is shown.
 */
export function monitorTexture() {
  return canvasTexture(1024, 576, (ctx) => {
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 1024, 576);
    // Streamlit's thin decoration bar at the top of every app
    const bar = ctx.createLinearGradient(0, 0, 1024, 0);
    bar.addColorStop(0, "#FF4B4B");
    bar.addColorStop(1, "#FFFD80");
    ctx.fillStyle = bar;
    ctx.fillRect(0, 0, 1024, 6);

    const x = 150;
    ctx.fillStyle = "#31333F";
    ctx.font = `700 58px ${fonts.body()}`;
    ctx.fillText("Deepfake Detector", x, 130);
    ctx.font = `400 25px ${fonts.body()}`;
    ctx.fillText("Upload an image to check if it's REAL or AI-GENERATED.", x, 188);
    ctx.font = `400 19px ${fonts.body()}`;
    ctx.fillText("Choose an image", x, 250);

    // file uploader drop zone
    const w = 724, y = 266, h = 118;
    ctx.fillStyle = "#F0F2F6";
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    // cloud upload icon
    ctx.strokeStyle = "#808495";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const cx = x + 52, cy = y + 58;
    ctx.beginPath();
    ctx.arc(cx - 10, cy + 4, 13, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(cx + 4, cy - 8, 17, Math.PI, Math.PI * 1.9);
    ctx.arc(cx + 20, cy + 4, 12, Math.PI * 1.5, Math.PI * 0.5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 4, cy + 18);
    ctx.lineTo(cx + 4, cy - 2);
    ctx.moveTo(cx - 4, cy + 6);
    ctx.lineTo(cx + 4, cy - 2);
    ctx.lineTo(cx + 12, cy + 6);
    ctx.stroke();
    ctx.fillStyle = "#31333F";
    ctx.font = `400 23px ${fonts.body()}`;
    ctx.fillText("Drag and drop file here", x + 104, y + 54);
    ctx.fillStyle = "#808495";
    ctx.font = `400 18px ${fonts.body()}`;
    ctx.fillText("Limit 200MB per file • JPG, JPEG, PNG", x + 104, y + 84);
    // Browse files button
    const bw = 148, bh = 46, bx = x + w - bw - 26, by = y + (h - bh) / 2;
    ctx.fillStyle = "#FFFFFF";
    roundRect(ctx, bx, by, bw, bh, 8);
    ctx.fill();
    ctx.strokeStyle = "#D6D6D9";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#31333F";
    ctx.font = `400 20px ${fonts.body()}`;
    ctx.textAlign = "center";
    ctx.fillText("Browse files", bx + bw / 2, by + 30);
    ctx.textAlign = "left";
  });
}

/**
 * Tablet: BloodMatcher's "New urgent request" form, using field labels from the project's frontend.
 * Fields are left empty: no invented values.
 */
export function bloodMatcherTexture() {
  return canvasTexture(768, 512, (ctx) => {
    ctx.fillStyle = "#F7F5F2";
    ctx.fillRect(0, 0, 768, 512);
    // header with wordmark
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 768, 70);
    ctx.fillStyle = "#E6E1DA";
    ctx.fillRect(0, 70, 768, 2);
    ctx.fillStyle = "#C7313A";
    ctx.beginPath();
    // blood drop mark
    ctx.moveTo(44, 18);
    ctx.bezierCurveTo(30, 36, 28, 44, 28, 48);
    ctx.arc(44, 48, 16, Math.PI, 0, true);
    ctx.bezierCurveTo(60, 44, 58, 36, 44, 18);
    ctx.fill();
    ctx.fillStyle = "#1E1A1A";
    ctx.font = `700 30px ${fonts.display()}`;
    ctx.fillText("Blood Matcher", 74, 47);

    ctx.fillStyle = "#1E1A1A";
    ctx.font = `600 34px ${fonts.display()}`;
    ctx.fillText("New urgent request", 40, 128);
    ctx.fillStyle = "#6B625C";
    ctx.font = `400 20px ${fonts.body()}`;
    ctx.fillText("Urgent request → compatible donors", 40, 162);

    const fields: [string, number, number][] = [
      ["Blood type needed", 40, 200],
      ["Units", 404, 200],
      ["Urgency", 40, 300],
      ["Search radius", 404, 300]
    ];
    for (const [label, fx, fy] of fields) {
      ctx.fillStyle = "#3A3330";
      ctx.font = `500 19px ${fonts.body()}`;
      ctx.fillText(label, fx, fy);
      ctx.fillStyle = "#FFFFFF";
      roundRect(ctx, fx, fy + 12, 324, 52, 8);
      ctx.fill();
      ctx.strokeStyle = "#D9D2CA";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.fillStyle = "#C7313A";
    roundRect(ctx, 40, 412, 210, 56, 10);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = `600 22px ${fonts.body()}`;
    ctx.textAlign = "center";
    ctx.fillText("New request", 145, 448);
    ctx.textAlign = "left";
  });
}

/** Wall clock face: tick marks only. */
export function clockTexture() {
  return canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = "#EDEAE4";
    ctx.beginPath();
    ctx.arc(128, 128, 126, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#2A2C31";
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2;
      const major = i % 5 === 0;
      ctx.lineWidth = major ? 7 : 2;
      const r1 = major ? 92 : 104;
      ctx.beginPath();
      ctx.moveTo(128 + Math.sin(a) * r1, 128 - Math.cos(a) * r1);
      ctx.lineTo(128 + Math.sin(a) * 114, 128 - Math.cos(a) * 114);
      ctx.stroke();
    }
    // hands
    ctx.lineCap = "round";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.sin(-0.9) * 56, 128 - Math.cos(-0.9) * 56);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.sin(1.95) * 84, 128 - Math.cos(1.95) * 84);
    ctx.stroke();
    ctx.fillStyle = "#2A2C31";
    ctx.beginPath();
    ctx.arc(128, 128, 9, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Laptop: the GitHub profile address over abstract code lines (no invented activity data). */
export function laptopTexture() {
  return canvasTexture(768, 480, (ctx) => {
    ctx.fillStyle = "#0E161B";
    ctx.fillRect(0, 0, 768, 480);
    ctx.fillStyle = "#5CE1E6";
    ctx.font = `500 30px ${fonts.body()}`;
    ctx.fillText("github.com/amine-telouani", 40, 64);
    const widths = [0.62, 0.4, 0.75, 0.3, 0.55, 0.68, 0.22, 0.5, 0.36];
    widths.forEach((w, i) => {
      ctx.fillStyle = i % 3 === 0 ? "rgba(92,225,230,0.55)" : "rgba(236,234,229,0.28)";
      const indent = (i % 4) * 28;
      ctx.fillRect(40 + indent, 110 + i * 38, (768 - 120) * w, 14);
    });
  });
}

/** Whiteboard: a timeline with the two experience entries, written as on the 2D page. */
export function whiteboardTexture() {
  return canvasTexture(1024, 600, (ctx) => {
    ctx.fillStyle = "#EEF0F2";
    ctx.fillRect(0, 0, 1024, 600);
    ctx.strokeStyle = "#2A3142";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(90, 330);
    ctx.lineTo(940, 330);
    ctx.stroke();
    const notes = [
      { x: 170, title: "innovpal", sub: "Summer 2026", color: "#FFD27A" },
      { x: 560, title: "Orange Digital Center", sub: "3 days", color: "#BFE9EC" }
    ];
    for (const n of notes) {
      ctx.fillStyle = "#2A3142";
      ctx.beginPath();
      ctx.arc(n.x + 60, 330, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(n.x, 120);
      ctx.rotate(-0.025);
      ctx.fillStyle = n.color;
      ctx.fillRect(0, 0, 300, 170);
      ctx.fillStyle = "#1B1E24";
      ctx.font = `600 34px ${fonts.display()}`;
      wrap(ctx, n.title, 22, 58, 260, 40);
      ctx.font = `400 28px ${fonts.body()}`;
      ctx.fillText(n.sub, 22, 146);
      ctx.restore();
    }
    ctx.fillStyle = "#2A3142";
    ctx.font = `600 36px ${fonts.display()}`;
    ctx.fillText("Experience and training", 90, 470);
  });
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number): number {
  const words = text.split(" ");
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > max && line) {
      ctx.fillText(line, x, y);
      line = w;
      y += lh;
    } else line = test;
  }
  ctx.fillText(line, x, y);
  return y;
}

/** Binder spine with a vertical skills label. */
export function spineTexture(label: string, color: string) {
  return canvasTexture(128, 512, (ctx) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 128, 512);
    ctx.fillStyle = "#F2F0EB";
    ctx.fillRect(18, 60, 92, 330);
    ctx.save();
    ctx.translate(64, 225);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = "#1B1E24";
    ctx.font = `600 46px ${fonts.display()}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 0, 2);
    ctx.restore();
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.beginPath();
    ctx.arc(64, 450, 16, 0, Math.PI * 2);
    ctx.fill();
  });
}

/** Cartridge label: the game title, clearly legible, with a small maze drawing. */
export function cartridgeTexture() {
  return canvasTexture(512, 384, (ctx) => {
    ctx.fillStyle = "#1B1E24";
    ctx.fillRect(0, 0, 512, 384);
    ctx.fillStyle = "#FFB23F";
    ctx.fillRect(16, 16, 480, 352);
    // tiny maze motif
    ctx.strokeStyle = "#1B1E24";
    ctx.lineWidth = 8;
    const cell = 34;
    const ox = 46, oy = 40;
    const walls: [number, number, number, number][] = [
      [0, 0, 12, 0], [0, 0, 0, 4], [12, 0, 12, 4], [0, 4, 5, 4], [7, 4, 12, 4],
      [2, 0, 2, 2], [4, 1, 4, 3], [6, 0, 6, 2], [8, 2, 8, 4], [10, 1, 10, 3], [2, 2, 4, 2], [6, 2, 8, 2]
    ];
    for (const [x1, y1, x2, y2] of walls) {
      ctx.beginPath();
      ctx.moveTo(ox + x1 * cell * 0.88, oy + y1 * cell * 0.7);
      ctx.lineTo(ox + x2 * cell * 0.88, oy + y2 * cell * 0.7);
      ctx.stroke();
    }
    ctx.fillStyle = "#1B1E24";
    ctx.textAlign = "center";
    ctx.font = `800 76px ${fonts.display()}`;
    ctx.fillText("Maze", 256, 258);
    ctx.fillText("Mayhem", 256, 336);
  });
}

/** Badge card for the About object. */
export function badgeTexture() {
  return canvasTexture(256, 360, (ctx) => {
    ctx.fillStyle = "#F2F0EB";
    ctx.fillRect(0, 0, 256, 360);
    ctx.fillStyle = "#2A3142";
    ctx.fillRect(0, 0, 256, 70);
    ctx.fillStyle = "#F2F0EB";
    ctx.font = `700 40px ${fonts.display()}`;
    ctx.textAlign = "center";
    ctx.fillText("ENSAM", 128, 50);
    ctx.fillStyle = "#1B1E24";
    ctx.font = `500 30px ${fonts.body()}`;
    ctx.fillText("Casablanca", 128, 130);
    ctx.font = `600 32px ${fonts.display()}`;
    ctx.fillText("Amine", 128, 230);
    ctx.fillText("Telouani", 128, 272);
  });
}

/** Intro poster: the site headline from the shared content (kicker, title, intro), nothing added. */
export function posterTexture(kicker: string, title: string, intro: string) {
  return canvasTexture(1024, 768, (ctx) => {
    ctx.fillStyle = "#1B1E24";
    ctx.fillRect(0, 0, 1024, 768);
    ctx.fillStyle = "#FFB23F";
    ctx.beginPath();
    ctx.arc(76, 104, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `500 34px ${fonts.body()}`;
    ctx.fillText(kicker, 100, 116);
    ctx.fillStyle = "#ECEAE5";
    ctx.font = `700 74px ${fonts.display()}`;
    const y = wrap(ctx, title, 64, 230, 900, 86);
    ctx.fillStyle = "#A3A3A0";
    ctx.font = `400 34px ${fonts.body()}`;
    wrap(ctx, intro, 64, y + 92, 900, 48);
  });
}
