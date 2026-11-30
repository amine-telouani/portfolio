"use client";

/*
  The Maze Mayhem engine: one jsnes emulator, shared by every screen that shows the game
  (the full-screen overlay and the TV in the 3D room). Switching screens never recreates it,
  so the game state and audio carry over untouched.

  ROM: public/games/maze-mayhem.nes (built from github.com/amine-telouani/maze-mayhem).
  Emulator: jsnes (Apache-2.0, Copyright 2020 Ben Firshman), loaded on demand.
  Sound is on by default (the game always opens from a click, which lets the browser start audio).
  Muting is remembered in localStorage ("game-sound" = "off").
*/

const ROM_URL = "/games/maze-mayhem.nes";
const FRAME_MS = 1000 / 60.0988; // NTSC frame rate
// The game reads the pad once per emulated frame. A press is held for at least this many emulated frames,
// counted in frames (not milliseconds) so quick taps also register on slow devices.
const MIN_HOLD_FRAMES = 3;

export const BTN = { A: 0, B: 1, SELECT: 2, START: 3, UP: 4, DOWN: 5, LEFT: 6, RIGHT: 7 } as const;

// Same keys as the game's own web player: arrows, Z = A, X = B, Enter = Start, V = Select
export const KEYMAP: Record<string, number> = {
  arrowup: BTN.UP,
  arrowdown: BTN.DOWN,
  arrowleft: BTN.LEFT,
  arrowright: BTN.RIGHT,
  z: BTN.A,
  x: BTN.B,
  enter: BTN.START,
  v: BTN.SELECT
};

// Audio worklet: a small queue the emulator fills once per frame. Caps latency by dropping old chunks.
const WORKLET = `
class NesAudio extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.q = []; this.cur = null; this.i = 0; this.total = 0;
    this.max = (options.processorOptions && options.processorOptions.max) || 6000;
    this.port.onmessage = (e) => {
      if (e.data === "flush") { this.q = []; this.cur = null; this.total = 0; return; }
      this.q.push(e.data); this.total += e.data.length;
      while (this.total > this.max && this.q.length > 1) this.total -= this.q.shift().length;
    };
  }
  process(_inputs, outputs) {
    const out = outputs[0][0];
    for (let k = 0; k < out.length; k++) {
      if (!this.cur || this.i >= this.cur.length) {
        if (this.cur) this.total -= this.cur.length;
        this.cur = this.q.shift() || null; this.i = 0;
      }
      out[k] = this.cur ? this.cur[this.i++] : 0;
    }
    return true;
  }
}
registerProcessor("nes-audio", NesAudio);
`;

export type EngineStatus = "loading" | "ready" | "error";

export type Engine = {
  /** 256x240 canvas holding the latest emulator frame (not attached to the page). */
  canvas: HTMLCanvasElement;
  readonly status: EngineStatus;
  readonly paused: boolean;
  readonly sound: boolean;
  press: (button: number, down: boolean) => void;
  restart: () => void;
  setPaused: (p: boolean) => void;
  setSound: (on: boolean) => Promise<void>;
  /** Starts audio if the browser held it back until a user gesture (call from a key or pointer event). */
  unlockAudio: () => void;
  /** Called after every emulator frame that was drawn. Returns an unsubscribe function. */
  onFrame: (cb: () => void) => () => void;
  /** Called when status, paused or sound change. */
  onChange: (cb: () => void) => () => void;
  /** Stops the loop, closes the AudioContext and drops the emulator. */
  destroy: () => void;
};

export function createEngine(): Engine {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 240;
  // CPU-backed canvas: the TV uploads it as a WebGL texture every frame, and a GPU-backed 2D canvas
  // would force a GPU readback (stall) on each upload
  const g = canvas.getContext("2d", { willReadFrequently: true })!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 256, 240);
  const image = g.createImageData(256, 240);
  const pixels = new Uint32Array(image.data.buffer);

  let status: EngineStatus = "loading";
  let paused = false;
  let sound = typeof window !== "undefined" && window.localStorage.getItem("game-sound") !== "off";
  let destroyed = false;
  let raf = 0;
  let ctx: AudioContext | null = null;
  let scriptNode: ScriptProcessorNode | null = null;
  let push: (chunk: Float32Array) => void = () => undefined;
  let flush: () => void = () => undefined;
  let chunk: number[] = [];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let nes: any = null;
  let frameCount = 0;
  const pressedAtFrame: Record<number, number> = {};
  const pendingRelease = new Set<number>();
  const frameListeners = new Set<() => void>();
  const changeListeners = new Set<() => void>();
  const changed = () => changeListeners.forEach((l) => l());

  const engine: Engine = {
    canvas,
    get status() {
      return status;
    },
    get paused() {
      return paused;
    },
    get sound() {
      return sound;
    },
    press: (b, down) => {
      if (!nes) return;
      if (down) {
        pendingRelease.delete(b);
        pressedAtFrame[b] = frameCount;
        nes.buttonDown(1, b);
      } else if (frameCount - (pressedAtFrame[b] ?? -Infinity) >= MIN_HOLD_FRAMES) {
        nes.buttonUp(1, b);
      } else {
        pendingRelease.add(b); // released in the frame loop once it has been seen long enough
      }
    },
    restart: () => {
      if (!nes) return;
      nes.reloadROM();
      flush();
      chunk = [];
      paused = false;
      changed();
    },
    setPaused: (p) => {
      paused = p;
      changed();
    },
    setSound: async (on) => {
      sound = on;
      window.localStorage.setItem("game-sound", on ? "on" : "off");
      chunk = [];
      flush();
      changed();
      if (!ctx) return;
      if (on) await ctx.resume().catch(() => undefined);
      else await ctx.suspend().catch(() => undefined);
    },
    unlockAudio: () => {
      if (sound && ctx && ctx.state === "suspended") ctx.resume().catch(() => undefined);
    },
    onFrame: (cb) => {
      frameListeners.add(cb);
      return () => frameListeners.delete(cb);
    },
    onChange: (cb) => {
      changeListeners.add(cb);
      return () => changeListeners.delete(cb);
    },
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(raf);
      pendingRelease.clear();
      if (scriptNode) scriptNode.onaudioprocess = null;
      ctx?.close().catch(() => undefined);
      ctx = null;
      nes = null;
      frameListeners.clear();
      changeListeners.clear();
    }
  };

  (async () => {
    try {
      // Created synchronously inside the click that opened the game, so the browser lets it play.
      // Not awaited: if a browser still holds audio back, unlockAudio() resumes it on the next key or tap.
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
      if (sound) ctx.resume().catch(() => undefined);
      else await ctx.suspend().catch(() => undefined);
      if (destroyed || !ctx) return;
      const gain = ctx.createGain();
      gain.gain.value = 0.55;
      gain.connect(ctx.destination);
      const maxQueued = Math.round(ctx.sampleRate * 0.12);
      if (ctx.audioWorklet) {
        const url = URL.createObjectURL(new Blob([WORKLET], { type: "text/javascript" }));
        await ctx.audioWorklet.addModule(url);
        URL.revokeObjectURL(url);
        if (destroyed || !ctx) return;
        const node = new AudioWorkletNode(ctx, "nes-audio", { outputChannelCount: [1], processorOptions: { max: maxQueued } });
        node.connect(gain);
        push = (c) => node.port.postMessage(c, [c.buffer]);
        flush = () => node.port.postMessage("flush");
      } else {
        // Fallback for browsers without AudioWorklet
        const queue: Float32Array[] = [];
        let cur: Float32Array | null = null;
        let i = 0;
        scriptNode = ctx.createScriptProcessor(2048, 0, 1);
        scriptNode.onaudioprocess = (e) => {
          const out = e.outputBuffer.getChannelData(0);
          for (let k = 0; k < out.length; k++) {
            if (!cur || i >= cur.length) {
              cur = queue.shift() ?? null;
              i = 0;
            }
            out[k] = cur ? cur[i++] : 0;
          }
        };
        scriptNode.connect(gain);
        push = (c) => {
          queue.push(c);
          let total = queue.reduce((s, q) => s + q.length, 0);
          while (total > maxQueued && queue.length > 1) total -= queue.shift()!.length;
        };
        flush = () => {
          queue.length = 0;
          cur = null;
        };
      }

      const [{ NES }, rom] = await Promise.all([
        import("jsnes"),
        fetch(ROM_URL).then((r) => {
          if (!r.ok) throw new Error(`ROM request failed: ${r.status}`);
          return r.arrayBuffer();
        })
      ]);
      if (destroyed || !ctx) return;

      nes = new NES({
        sampleRate: ctx.sampleRate,
        emulateSound: true,
        onFrame: (buffer: Uint32Array | number[]) => {
          for (let i = 0; i < 61440; i++) pixels[i] = 0xff000000 | buffer[i];
        },
        onAudioSample: (l: number, r: number) => {
          if (sound) chunk.push((l + r) * 0.5);
        }
      });
      nes.loadROM(new Uint8Array(rom));

      // Fixed-step loop at the NES frame rate, independent of the display refresh rate
      let last = performance.now();
      let acc = 0;
      const tick = (now: number) => {
        if (destroyed) return;
        raf = requestAnimationFrame(tick);
        if (paused) {
          last = now;
          return;
        }
        acc += Math.min(now - last, 100);
        last = now;
        let steps = 0;
        while (acc >= FRAME_MS && steps < 4 && nes) {
          nes.frame();
          frameCount++;
          acc -= FRAME_MS;
          steps++;
          for (const b of pendingRelease) {
            if (frameCount - pressedAtFrame[b] >= MIN_HOLD_FRAMES) {
              nes.buttonUp(1, b);
              pendingRelease.delete(b);
            }
          }
        }
        if (steps) {
          g.putImageData(image, 0, 0);
          if (sound && chunk.length) {
            push(Float32Array.from(chunk));
            chunk = [];
          }
          frameListeners.forEach((l) => l());
        }
      };
      raf = requestAnimationFrame(tick);
      status = "ready";
      changed();
    } catch (err) {
      if (destroyed) return; // torn down mid-boot: not a failure
      console.error("Maze Mayhem failed to load", err);
      status = "error";
      changed();
    }
  })();

  return engine;
}
