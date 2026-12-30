export type AllayCoreStateName = "standby" | "listening" | "thinking" | "speaking" | "executing";

export type AllayCoreLiveAudio = {
  bass: number;
  mid: number;
  high: number;
};

export type AllayCoreEngineState = {
  targetState: AllayCoreStateName | string;
  cur: Record<string, number>;
  yaw: number;
  pitch: number;
  zoom: number;
  demoVoice: boolean;
  liveAudio: AllayCoreLiveAudio | null;
  bass: number;
  mid: number;
  high: number;
  waveCursor: number;
};

export type AllayCoreEngine = {
  state: AllayCoreEngineState;
  renderAt: (elapsed: number, dt: number) => void;
  triggerWave: (intensity?: number) => void;
  geom: { partCount: number; splineVertexCount: number };
  resize: (cssWidth: number, cssHeight: number, dpr?: number) => void;
  setPointScale: (next: number) => void;
  dispose: () => void;
  gl: WebGLRenderingContext | WebGL2RenderingContext;
};

export const STATE_PROFILES: Record<AllayCoreStateName, Record<string, number>>;

export function createConsciousnessEngine(
  canvas: HTMLCanvasElement,
  opts?: { maxParticles?: number; dpr?: number; zoom?: number; pointScale?: number },
): AllayCoreEngine;
