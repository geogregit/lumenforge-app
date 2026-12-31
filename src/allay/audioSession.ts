import { greetingSpeechIsPlaying } from "../../lib/client/greetingSpeech";
import { envelopeLevel, type AllaySpeechBands } from "./voice";

const SILENT_WAV =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQEAAACAgA==";

type LevelListener = (bands: AllaySpeechBands) => void;

let context: AudioContext | null = null;
let audio: HTMLAudioElement | null = null;
let unlocked = false;
let levelPump = 0;
let levelListener: LevelListener | null = null;
let greetingUrl = "";
let playbackEpoch = 0;

function AudioCtx(): typeof AudioContext | null {
  if (typeof window === "undefined") return null;
  return window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext || null;
}

export function allayAudioUnlocked(): boolean {
  return unlocked && Boolean(context && context.state === "running");
}

export function getAllayAudioElement(): HTMLAudioElement | null {
  return audio;
}

function ensureGraph() {
  const Ctor = AudioCtx();
  if (!Ctor) return;
  try {
    if (!context) context = new Ctor();
  } catch (error) {
    console.warn("[Allay speech] AudioContext creation failed", error);
    context = null;
  }
  try {
    if (!audio) {
      audio = new Audio();
      audio.preload = "auto";
      audio.setAttribute("playsinline", "true");
      audio.setAttribute("webkit-playsinline", "true");
    }
  } catch (error) {
    console.warn("[Allay speech] Audio element creation failed", error);
    audio = null;
  }
}

function startLevelPump() {
  stopLevelPump();
  const started = performance.now();
  const tick = () => {
    if (!levelListener) return;
    levelListener(envelopeLevel(performance.now() - started));
    levelPump = window.requestAnimationFrame(tick);
  };
  levelPump = window.requestAnimationFrame(tick);
}

export function stopLevelPump() {
  if (levelPump) window.cancelAnimationFrame(levelPump);
  levelPump = 0;
  levelListener = null;
}

export async function resumeAllayAudio(): Promise<boolean> {
  try {
    ensureGraph();
    if (!context) return false;
    if (context.state === "suspended") {
      try {
        await context.resume();
      } catch (error) {
        console.warn("[Allay speech] AudioContext resume failed", error);
      }
    }
    return context.state === "running";
  } catch (error) {
    console.warn("[Allay speech] AudioContext resume failed", error);
    return false;
  }
}

function speechIsPlaying(): boolean {
  if (!audio || audio.paused) return false;
  const src = audio.currentSrc || audio.src || "";
  return Boolean(src) && !src.startsWith("data:audio/wav");
}

export async function unlockAllayAudio(): Promise<boolean> {
  try {
    ensureGraph();
    if (!context || !audio) return false;
    if (speechIsPlaying() || greetingSpeechIsPlaying()) {
      unlocked = true;
      if (context?.state === "suspended") {
        void resumeAllayAudio();
      }
      return true;
    }
    const running = await resumeAllayAudio();
    if (!running) return false;
    if (unlocked || speechIsPlaying() || greetingSpeechIsPlaying()) {
      unlocked = true;
      return true;
    }
    try {
      const buffer = context.createBuffer(1, 1, context.sampleRate || 22050);
      const node = context.createBufferSource();
      node.buffer = buffer;
      node.connect(context.destination);
      node.start();
    } catch (error) {
      console.warn("[Allay speech] silent buffer unlock failed", error);
    }
    try {
      audio.muted = true;
      audio.src = SILENT_WAV;
      await audio.play();
      audio.pause();
      audio.muted = false;
    } catch (error) {
      audio.muted = false;
      console.warn("[Allay speech] muted audio unlock failed", error);
    }
    unlocked = true;
    return true;
  } catch (error) {
    console.warn("[Allay speech] audio unlock failed", error);
    return false;
  }
}

export function watchAllayAudioVisibility() {
  if (typeof document === "undefined") return () => undefined;
  const onChange = () => {
    if (!document.hidden) void resumeAllayAudio();
  };
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

export async function playAllayUrl(
  url: string,
  onLevel: LevelListener,
  onStarted?: () => void,
): Promise<"played" | "blocked" | "error"> {
  try {
    ensureGraph();
  } catch (error) {
    console.warn("[Allay speech] audio playback failed", error);
    return "error";
  }
  if (!audio) return "error";
  const epoch = playbackEpoch;
  await resumeAllayAudio();
  if (epoch !== playbackEpoch) return "error";
  if (greetingSpeechIsPlaying()) return "blocked";
  levelListener = onLevel;
  audio.muted = false;
  audio.src = url;
  try {
    await audio.play();
    if (epoch !== playbackEpoch) {
      audio.pause();
      return "error";
    }
    onStarted?.();
    startLevelPump();
    await new Promise<void>((resolve, reject) => {
      if (!audio) {
        resolve();
        return;
      }
      audio.onended = () => resolve();
      audio.onerror = () => reject(new Error("audio_element_error"));
    });
    stopLevelPump();
    return "played";
  } catch (error) {
    stopLevelPump();
    const name = error instanceof DOMException ? error.name : "";
    if (name === "NotAllowedError") {
      console.warn("[Allay speech] playback blocked by the browser autoplay policy", error);
      return "blocked";
    }
    console.warn("[Allay speech] audio playback failed", error);
    return "error";
  }
}

export async function decodeGreetingClip(url: string): Promise<boolean> {
  greetingUrl = url;
  ensureGraph();
  return Boolean(url);
}

export function stopDecodedGreeting() {
  if (!audio) return;
  audio.pause();
}

export async function playDecodedGreeting(
  onLevel: LevelListener,
  onStarted?: () => void,
): Promise<"played" | "missing" | "blocked"> {
  if (!greetingUrl) return "missing";
  const played = await playAllayUrl(greetingUrl, onLevel, onStarted);
  if (played === "played") return "played";
  if (played === "blocked") return "blocked";
  return "missing";
}

export function stopAllayPlayback() {
  playbackEpoch += 1;
  stopDecodedGreeting();
  stopLevelPump();
  if (!audio) return;
  audio.onended = null;
  audio.onerror = null;
  audio.pause();
}

export function speakWithEnvelope(onLevel: LevelListener) {
  levelListener = onLevel;
  startLevelPump();
}
