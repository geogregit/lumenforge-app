export type AllaySpeechBands = { bass: number; mid: number; high: number; level: number };

export function envelopeLevel(elapsedMs: number): AllaySpeechBands {
  const t = elapsedMs / 1000;
  const gate = Math.max(0, Math.sin(t * 1.1) * 0.65 + 0.55);
  const syl = Math.pow(0.5 + 0.5 * Math.sin(t * 8.2 + Math.sin(t * 2.5) * 1.3), 1.8);
  const level = gate * syl;
  return {
    level,
    bass: level * 0.85,
    mid: level * (0.65 + 0.35 * Math.sin(t * 13.1)),
    high: level * (0.55 + 0.45 * Math.cos(t * 18.7)),
  };
}

export function bandsFromAnalyser(analyser: AnalyserNode, buffer: Uint8Array): AllaySpeechBands {
  analyser.getByteFrequencyData(buffer as Uint8Array<ArrayBuffer>);
  const slice = (from: number, to: number) => {
    let sum = 0;
    const end = Math.min(buffer.length, to);
    for (let i = from; i < end; i++) sum += buffer[i] ?? 0;
    return end > from ? sum / ((end - from) * 255) : 0;
  };
  const bass = slice(0, 6);
  const mid = slice(6, 24);
  const high = slice(24, 64);
  const level = Math.min(1.4, bass * 0.5 + mid * 0.35 + high * 0.25);
  return { bass, mid, high, level };
}

export async function connectMediaAnalyser(audio: HTMLAudioElement): Promise<{ analyser: AnalyserNode; close: () => void } | null> {
  const AudioCtx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") await ctx.resume();
    const source = ctx.createMediaElementSource(audio);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.72;
    source.connect(analyser);
    analyser.connect(ctx.destination);
    return {
      analyser,
      close: () => {
        source.disconnect();
        analyser.disconnect();
        void ctx.close();
      },
    };
  } catch {
    return null;
  }
}

export async function connectMicAnalyser(): Promise<{ analyser: AnalyserNode; close: () => void } | null> {
  if (!navigator.mediaDevices?.getUserMedia) return null;
  // Callers that need the Allay microphone must reuse the shared stream. This helper is unused by wake and conversation.
  const AudioCtx = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") await ctx.resume();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.7;
    source.connect(analyser);
    return {
      analyser,
      close: () => {
        source.disconnect();
        analyser.disconnect();
        for (const track of stream.getTracks()) track.stop();
        void ctx.close();
      },
    };
  } catch {
    return null;
  }
}
