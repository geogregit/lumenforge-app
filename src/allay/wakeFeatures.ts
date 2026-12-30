import templates from "./wakeTemplates.json";

const SR = 16000;
const WIN = 400;
const HOP = 160;
const FFT = 512;
const N_MELS = 20;
const KEEP = 13;
const MAX_FRAMES = 36;

type WakeTemplate = { phrase: string; frames: number[][] };

const BANK = templates as { sampleRate: number; threshold: number; templates: WakeTemplate[] };

function hzToMel(hz: number): number {
  return 2595 * Math.log10(1 + hz / 700);
}

function melToHz(mel: number): number {
  return 700 * (10 ** (mel / 2595) - 1);
}

function melFilters(): Float32Array[] {
  const low = hzToMel(80);
  const high = hzToMel(7600);
  const points = Array.from({ length: N_MELS + 2 }, (_, i) => low + ((high - low) * i) / (N_MELS + 1));
  const bins = points.map((mel) => Math.floor(((FFT + 1) * melToHz(mel)) / SR));
  return Array.from({ length: N_MELS }, (_, i) => {
    const filter = new Float32Array(FFT / 2 + 1);
    const left = bins[i] ?? 0;
    const center = bins[i + 1] ?? 0;
    const right = bins[i + 2] ?? 0;
    for (let j = left; j < center; j++) if (center !== left) filter[j] = (j - left) / (center - left);
    for (let j = center; j < right; j++) if (right !== center) filter[j] = (right - j) / (right - center);
    return filter;
  });
}

const FILTERS = melFilters();
const HAMMING = Float32Array.from({ length: WIN }, (_, i) => 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (WIN - 1)));

function fft(real: Float32Array): Float32Array {
  const n = real.length;
  const re = Float32Array.from(real);
  const im = new Float32Array(n);
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const tr = re[i] ?? 0;
      re[i] = re[j] ?? 0;
      re[j] = tr;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = (-2 * Math.PI) / len;
    const wlenRe = Math.cos(angle);
    const wlenIm = Math.sin(angle);
    for (let i = 0; i < n; i += len) {
      let wRe = 1;
      let wIm = 0;
      for (let j = 0; j < len / 2; j++) {
        const even = i + j;
        const odd = even + len / 2;
        const vRe = (re[odd] ?? 0) * wRe - (im[odd] ?? 0) * wIm;
        const vIm = (re[odd] ?? 0) * wIm + (im[odd] ?? 0) * wRe;
        re[odd] = (re[even] ?? 0) - vRe;
        im[odd] = (im[even] ?? 0) - vIm;
        re[even] = (re[even] ?? 0) + vRe;
        im[even] = (im[even] ?? 0) + vIm;
        const nextRe = wRe * wlenRe - wIm * wlenIm;
        wIm = wRe * wlenIm + wIm * wlenRe;
        wRe = nextRe;
      }
    }
  }
  const mag = new Float32Array(n / 2 + 1);
  for (let i = 0; i < mag.length; i++) mag[i] = (re[i] ?? 0) ** 2 + (im[i] ?? 0) ** 2;
  return mag;
}

export function resampleTo16k(input: Float32Array, fromRate: number): Float32Array {
  if (fromRate === SR) return input;
  const target = Math.max(1, Math.round((input.length * SR) / fromRate));
  const out = new Float32Array(target);
  for (let i = 0; i < target; i++) {
    const src = (i * (input.length - 1)) / Math.max(1, target - 1);
    const left = Math.floor(src);
    const right = Math.min(input.length - 1, left + 1);
    const mix = src - left;
    out[i] = (input[left] ?? 0) * (1 - mix) + (input[right] ?? 0) * mix;
  }
  return out;
}

function trim(audio: Float32Array): Float32Array {
  let peak = 0;
  for (let i = 0; i < audio.length; i++) peak = Math.max(peak, Math.abs(audio[i] ?? 0));
  const thresh = Math.max(0.02, peak * 0.12);
  let start = 0;
  let end = audio.length - 1;
  while (start < audio.length && Math.abs(audio[start] ?? 0) < thresh) start++;
  while (end > start && Math.abs(audio[end] ?? 0) < thresh) end--;
  start = Math.max(0, start - 400);
  end = Math.min(audio.length, end + 400);
  return audio.subarray(start, end);
}

function logMel(audio: Float32Array): number[][] {
  const emphasized = new Float32Array(Math.max(audio.length, WIN));
  emphasized[0] = audio[0] ?? 0;
  for (let i = 1; i < audio.length; i++) emphasized[i] = (audio[i] ?? 0) - 0.97 * (audio[i - 1] ?? 0);
  const frames: number[][] = [];
  for (let start = 0; start + WIN <= emphasized.length; start += HOP) {
    const frame = new Float32Array(FFT);
    for (let i = 0; i < WIN; i++) frame[i] = (emphasized[start + i] ?? 0) * (HAMMING[i] ?? 0);
    const spectrum = fft(frame);
    const mel = new Array<number>(N_MELS);
    for (let m = 0; m < N_MELS; m++) {
      let sum = 0;
      const filter = FILTERS[m];
      for (let k = 0; k < spectrum.length; k++) sum += (filter?.[k] ?? 0) * (spectrum[k] ?? 0);
      mel[m] = Math.log(sum + 1e-8);
    }
    frames.push(mel);
  }
  return frames.length ? frames : [new Array<number>(N_MELS).fill(0)];
}

export function wakeSequence(audio: Float32Array): number[][] {
  const mel = logMel(trim(audio));
  const means = new Array<number>(KEEP).fill(0);
  for (const frame of mel) for (let i = 0; i < KEEP; i++) means[i] += frame[i] ?? 0;
  for (let i = 0; i < KEEP; i++) means[i] /= mel.length;
  let seq = mel.map((frame) => frame.slice(0, KEEP).map((value, i) => value - (means[i] ?? 0)));
  if (seq.length > MAX_FRAMES) {
    seq = Array.from({ length: MAX_FRAMES }, (_, i) => seq[Math.round((i * (seq.length - 1)) / (MAX_FRAMES - 1))] ?? []);
  }
  return seq;
}

function dtw(a: number[][], b: number[][]): number {
  const n = a.length;
  const m = b.length;
  const prev = new Float64Array(m + 1).fill(1e9);
  const curr = new Float64Array(m + 1).fill(1e9);
  prev[0] = 0;
  for (let i = 1; i <= n; i++) {
    curr[0] = 1e9;
    const left = a[i - 1] ?? [];
    for (let j = 1; j <= m; j++) {
      const right = b[j - 1] ?? [];
      let cost = 0;
      for (let k = 0; k < KEEP; k++) {
        const delta = (left[k] ?? 0) - (right[k] ?? 0);
        cost += delta * delta;
      }
      cost = Math.sqrt(cost);
      curr[j] = cost + Math.min(prev[j] ?? 1e9, curr[j - 1] ?? 1e9, prev[j - 1] ?? 1e9);
    }
    prev.set(curr);
  }
  return (prev[m] ?? 1e9) / (n + m);
}

export function scoreWakeClip(audio: Float32Array, sampleRate = SR): { distance: number; woke: boolean; duration: number } {
  const clip = resampleTo16k(audio, sampleRate);
  const duration = clip.length / SR;
  if (duration < 0.28 || duration > 1.8) return { distance: 99, woke: false, duration };
  const seq = wakeSequence(clip);
  let best = 99;
  for (const template of BANK.templates) best = Math.min(best, dtw(seq, template.frames));
  return { distance: best, woke: best <= BANK.threshold, duration };
}

export const WAKE_THRESHOLD = BANK.threshold;
