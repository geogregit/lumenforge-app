import { ensureAllayMic } from "./micStream";
import { resampleTo16k, scoreWakeClip } from "./wakeFeatures";

export type WakeListenerHandlers = {
  onTranscript: (text: string, final: boolean) => void;
  onError?: (error: string) => void;
};

export type WakeListener = {
  start: () => void;
  stop: () => void;
  pause: () => void;
  resume: () => void;
  running: () => boolean;
};

export function createWakeListener(handlers: WakeListenerHandlers): WakeListener | null {
  if (typeof window === "undefined") return null;

  let wanted = false;
  let paused = false;
  let active = false;
  let context: AudioContext | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let processor: AudioWorkletNode | ScriptProcessorNode | null = null;
  let silent: GainNode | null = null;
  let starting = false;
  const chunks: Float32Array[] = [];
  let speaking = false;
  let silenceMs = 0;
  let voicedMs = 0;
  let noise = 0.01;
  let cooldownUntil = 0;

  const resetUtterance = () => {
    chunks.length = 0;
    speaking = false;
    silenceMs = 0;
    voicedMs = 0;
  };

  const consider = () => {
    if (!chunks.length) return;
    const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const joined = new Float32Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      joined.set(chunk, offset);
      offset += chunk.length;
    }
    resetUtterance();
    if (Date.now() < cooldownUntil) return;
    const rate = context?.sampleRate || 48000;
    const scored = scoreWakeClip(resampleTo16k(joined, rate), 16000);
    if (!scored.woke) return;
    cooldownUntil = Date.now() + 1600;
    handlers.onTranscript("Allay", true);
  };

  const onPcm = (input: Float32Array) => {
    if (!wanted || paused) return;
    let sum = 0;
    for (let i = 0; i < input.length; i++) sum += (input[i] ?? 0) ** 2;
    const rms = Math.sqrt(sum / Math.max(1, input.length));
    noise = noise * 0.95 + Math.min(rms, noise * 3) * 0.05;
    const frameMs = (input.length / (context?.sampleRate || 48000)) * 1000;
    const loud = rms > Math.max(0.02, noise * 3.2);
    if (loud) {
      speaking = true;
      silenceMs = 0;
      voicedMs += frameMs;
      chunks.push(input.slice());
      if (voicedMs > 1800) consider();
      return;
    }
    if (!speaking) return;
    silenceMs += frameMs;
    chunks.push(input.slice());
    if (silenceMs >= 280) consider();
  };

  const detach = () => {
    try {
      processor?.disconnect();
      source?.disconnect();
      silent?.disconnect();
    } catch {
      /* already detached */
    }
    processor = null;
    source = null;
    silent = null;
    active = false;
    resetUtterance();
  };

  const attach = async () => {
    if (!wanted || paused || active || starting) return;
    starting = true;
    try {
      const mic = await ensureAllayMic();
      if (!wanted || paused) return;
      const Ctor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) throw new Error("audio_context");
      context = context ?? new Ctor();
      if (context.state === "suspended") await context.resume();
      source = context.createMediaStreamSource(mic);
      silent = context.createGain();
      silent.gain.value = 0;
      if (context.audioWorklet) {
        await context.audioWorklet.addModule("/allay-wake-worklet.js");
        const node = new AudioWorkletNode(context, "allay-wake");
        node.port.onmessage = (event: MessageEvent<Float32Array>) => onPcm(event.data);
        processor = node;
      } else {
        const node = context.createScriptProcessor(2048, 1, 1);
        node.onaudioprocess = (event) => onPcm(event.inputBuffer.getChannelData(0));
        processor = node;
      }
      source.connect(processor);
      processor.connect(silent);
      silent.connect(context.destination);
      if (!wanted || paused) {
        detach();
        return;
      }
      active = true;
    } catch (error) {
      active = false;
      const reason = error instanceof Error ? error.message : "mic";
      console.warn("[Allay wake] detector failed", reason);
      handlers.onError?.(reason);
    } finally {
      starting = false;
    }
  };

  return {
    start: () => {
      wanted = true;
      paused = false;
      void attach();
    },
    stop: () => {
      wanted = false;
      paused = false;
      detach();
    },
    pause: () => {
      paused = true;
      detach();
    },
    resume: () => {
      if (!wanted) return;
      paused = false;
      void attach();
    },
    running: () => active,
  };
}

export async function microphonePermission(): Promise<"granted" | "denied" | "prompt" | "unknown"> {
  if (typeof navigator === "undefined" || !navigator.permissions?.query) return "unknown";
  try {
    const status = await navigator.permissions.query({ name: "microphone" as PermissionName });
    if (status.state === "granted" || status.state === "denied" || status.state === "prompt") return status.state;
    return "unknown";
  } catch {
    return "unknown";
  }
}

export async function requestMicrophone(): Promise<boolean> {
  try {
    await ensureAllayMic();
    return true;
  } catch {
    return false;
  }
}
