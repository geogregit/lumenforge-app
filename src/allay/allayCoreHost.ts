import {
  STATE_PROFILES,
  createConsciousnessEngine,
  type AllayCoreEngine,
  type AllayCoreLiveAudio,
  type AllayCoreStateName,
} from "./allayCoreEngine";

export const ALLAY_CORE_STATES: AllayCoreStateName[] = ["standby", "listening", "thinking", "speaking", "executing"];

export type AllayCoreApi = {
  setState: (name: string) => AllayCoreStateName;
  pulseCommand: (intensity?: number) => void;
  setAudioLevel: (level: number, bands?: Partial<AllayCoreLiveAudio>) => void;
  getState: () => AllayCoreStateName;
  setDemoVoice: (on: boolean) => void;
};

declare global {
  interface Window {
    AllayCore?: AllayCoreApi;
  }
}

export function isAllayCoreState(value: string): value is AllayCoreStateName {
  return ALLAY_CORE_STATES.includes(value as AllayCoreStateName);
}

export function particleBudget(width: number): number {
  return width <= 720 ? 22000 : 36000;
}

export function coreZoom(): number {
  return 5.15;
}

type Host = {
  engine: AllayCoreEngine;
  canvas: HTMLCanvasElement;
  api: AllayCoreApi;
  dispose: () => void;
};

function bandsFromLevel(level: number, bands?: Partial<AllayCoreLiveAudio>): AllayCoreLiveAudio {
  const clamped = Math.max(0, Math.min(1.4, level));
  return {
    bass: bands?.bass ?? clamped,
    mid: bands?.mid ?? clamped * 0.86,
    high: bands?.high ?? clamped * 0.72,
  };
}

export function mountAllayCore(canvas: HTMLCanvasElement): Host {
  const mobile = window.matchMedia("(max-width: 720px), (pointer: coarse)").matches;
  const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 1.75);
  const engine = createConsciousnessEngine(canvas, {
    maxParticles: particleBudget(window.innerWidth),
    dpr,
    zoom: coreZoom(),
    pointScale: mobile ? 0.46 : 0.52,
  });

  let current: AllayCoreStateName = "standby";
  let raf = 0;
  let last = performance.now();
  let elapsed = 0;
  let disposed = false;
  let hidden = document.hidden;

  const applyState = (name: string): AllayCoreStateName => {
    const next = isAllayCoreState(name) ? name : "standby";
    current = next;
    engine.state.targetState = next;
    canvas.dataset.state = next;
    return next;
  };

  const api: AllayCoreApi = {
    setState: applyState,
    pulseCommand: (intensity = 1) => {
      engine.triggerWave(intensity);
      canvas.dataset.pulse = String(Date.now());
    },
    setAudioLevel: (level, bands) => {
      engine.state.liveAudio = bandsFromLevel(level, bands);
    },
    getState: () => current,
    setDemoVoice: (on) => {
      engine.state.demoVoice = Boolean(on);
    },
  };

  const resize = () => {
    const width = canvas.clientWidth || canvas.parentElement?.clientWidth || 120;
    const height = canvas.clientHeight || canvas.parentElement?.clientHeight || 120;
    engine.resize(width, height, dpr);
    engine.setPointScale(width >= 280 ? 1 : width >= 160 ? 0.74 : mobile ? 0.46 : 0.52);
  };
  resize();

  const tick = (now: number) => {
    if (disposed) return;
    raf = window.requestAnimationFrame(tick);
    if (hidden) {
      last = now;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    elapsed += dt;
    engine.state.yaw += dt * 0.08;
    engine.renderAt(elapsed, dt);
  };
  raf = window.requestAnimationFrame(tick);

  const onVisibility = () => {
    hidden = document.hidden;
    last = performance.now();
  };
  document.addEventListener("visibilitychange", onVisibility);

  const onCoreEvent = (event: Event) => {
    const detail = (event as CustomEvent<{ type?: string; state?: string; level?: number; intensity?: number; bands?: Partial<AllayCoreLiveAudio> }>).detail;
    if (!detail || typeof detail !== "object") return;
    if (detail.type === "setState" && detail.state) api.setState(detail.state);
    if (detail.type === "pulseCommand") api.pulseCommand(detail.intensity);
    if (detail.type === "setAudioLevel") api.setAudioLevel(detail.level ?? 0, detail.bands);
  };
  window.addEventListener("allay-core-event", onCoreEvent);

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);

  window.AllayCore = api;
  applyState("standby");

  return {
    engine,
    canvas,
    api,
    dispose: () => {
      disposed = true;
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("allay-core-event", onCoreEvent);
      if (window.AllayCore === api) delete window.AllayCore;
      engine.dispose();
    },
  };
}

export function emitAllayCoreEvent(detail: { type: string; state?: string; level?: number; intensity?: number; bands?: Partial<AllayCoreLiveAudio> }) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("allay-core-event", { detail }));
}

export { STATE_PROFILES };
