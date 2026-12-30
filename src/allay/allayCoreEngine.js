// Pure WebGL2 / WebGL1 Avengers: Age of Ultron JARVIS/Ultron-inspired 3D AI Consciousness Core Engine
// Sculpted asymmetrical 15-lobe digital nervous system, curved tractography nerve bundles,
// microscopic folded filigree strata, asynchronous regional intelligence, controlled selective bloom.

export const STATE_PROFILES = {
  standby: {
    scale: 0.98,
    breathSpeed: 0.55,
    breathAmp: 0.025,
    turbulence: 0.22,
    impulseSpeed: 0.58,
    impulseFreq: 0.62,
    rebuildSpeed: 0.42,
    flowSpeed: 0.34,
    energy: 1.0,
    audioGain: 0.75,
    regionRate: 0.75,
  },
  listening: {
    scale: 1.01,
    breathSpeed: 0.85,
    breathAmp: 0.032,
    turbulence: 0.34,
    impulseSpeed: 0.95,
    impulseFreq: 0.88,
    rebuildSpeed: 0.68,
    flowSpeed: 0.56,
    energy: 1.12,
    audioGain: 1.75,
    regionRate: 1.15,
  },
  thinking: {
    scale: 1.03,
    breathSpeed: 1.35,
    breathAmp: 0.042,
    turbulence: 0.68,
    impulseSpeed: 2.05,
    impulseFreq: 1.45,
    rebuildSpeed: 1.85,
    flowSpeed: 1.32,
    energy: 1.22,
    audioGain: 0.95,
    regionRate: 2.15,
  },
  speaking: {
    scale: 1.06,
    breathSpeed: 1.12,
    breathAmp: 0.046,
    turbulence: 0.50,
    impulseSpeed: 1.45,
    impulseFreq: 1.18,
    rebuildSpeed: 1.08,
    flowSpeed: 0.95,
    energy: 1.28,
    audioGain: 2.05,
    regionRate: 1.55,
  },
  executing: {
    scale: 1.08,
    breathSpeed: 1.75,
    breathAmp: 0.052,
    turbulence: 0.85,
    impulseSpeed: 2.55,
    impulseFreq: 1.62,
    rebuildSpeed: 2.25,
    flowSpeed: 1.62,
    energy: 1.36,
    audioGain: 1.25,
    regionRate: 2.65,
  },
};

function createRng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mat4Perspective(out, fovy, aspect, near, far) {
  const f = 1.0 / Math.tan(fovy * 0.5);
  const nf = 1.0 / (near - far);
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

function mat4LookAt(out, ex, ey, ez, cx, cy, cz, ux, uy, uz) {
  let zx = ex - cx, zy = ey - cy, zz = ez - cz;
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;
  let xx = uy * zz - uz * zy;
  let xy = uz * zx - ux * zz;
  let xz = ux * zy - uy * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len; xy /= len; xz /= len;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
  out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
  out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
  out[12] = -(xx * ex + xy * ey + xz * ez);
  out[13] = -(yx * ex + yy * ey + yz * ez);
  out[14] = -(zx * ex + zy * ey + zz * ez);
  out[15] = 1;
  return out;
}

function mat4Multiply(out, a, b) {
  for (let c = 0; c < 4; c++) {
    const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
    out[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

// 15 Asymmetrically Sculpted Internal Processing Lobes
// Varied radii, positions, and anisotropic proportions with deliberate dark negative-space cavities between them
const LOBE_DEFS = [
  // 3 Inner Nexus Clusters (offset around a dark central cavity — NO central glowing ball!)
  { c: [0.30, 0.18, 0.22], r: [0.34, 0.28, 0.30], rot: [0.4, 0.6, 0.2], tier: 0 },
  { c: [-0.30, -0.18, 0.24], r: [0.30, 0.34, 0.28], rot: [-0.5, 0.3, 0.8], tier: 0 },
  { c: [0.04, -0.22, -0.32], r: [0.32, 0.28, 0.34], rot: [0.9, -0.4, 0.3], tier: 0 },

  // 7 Mid-Cortex Architectural Lobes (clear dark canyons between them)
  { c: [0.72, 0.38, 0.32], r: [0.46, 0.36, 0.38], rot: [0.3, 0.9, -0.4], tier: 1 },
  { c: [-0.74, 0.32, 0.38], r: [0.46, 0.36, 0.34], rot: [-0.7, 0.5, 0.6], tier: 1 },
  { c: [0.20, 0.76, -0.32], r: [0.44, 0.36, 0.44], rot: [0.8, 0.2, -0.9], tier: 1 },
  { c: [-0.36, -0.72, 0.34], r: [0.42, 0.36, 0.42], rot: [-0.3, -0.8, 0.5], tier: 1 },
  { c: [0.66, -0.46, -0.38], r: [0.44, 0.38, 0.36], rot: [0.6, -0.5, 0.7], tier: 1 },
  { c: [-0.68, -0.22, -0.56], r: [0.46, 0.36, 0.40], rot: [-0.9, 0.4, -0.3], tier: 1 },
  { c: [-0.10, 0.26, 0.78], r: [0.44, 0.36, 0.36], rot: [0.2, -0.7, 0.8], tier: 1 },

  // 5 Outer Protruding Cortical Lobes (cohesive loosely-spherical organic silhouette, distinct from every angle)
  { c: [0.92, 0.08, -0.34], r: [0.38, 0.42, 0.34], rot: [0.5, 1.1, -0.2], tier: 2 },
  { c: [-0.88, 0.44, -0.24], r: [0.38, 0.34, 0.40], rot: [-0.4, 0.8, 0.9], tier: 2 },
  { c: [0.34, -0.86, -0.14], r: [0.40, 0.34, 0.36], rot: [1.1, -0.3, 0.4], tier: 2 },
  { c: [-0.26, 0.84, 0.44], r: [0.38, 0.34, 0.40], rot: [-0.6, -0.9, 0.3], tier: 2 },
  { c: [0.16, -0.28, -0.90], r: [0.40, 0.36, 0.34], rot: [0.7, 0.4, -0.8], tier: 2 },
];

function rotateEuler(x, y, z, rx, ry, rz) {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const y1 = y * cx - z * sx;
  const z1 = y * sx + z * cx;
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const x2 = x * cy + z1 * sy;
  const z2 = -x * sy + z1 * cy;
  const cz = Math.cos(rz), sz = Math.sin(rz);
  return [x2 * cz - y1 * sz, x2 * sz + y1 * cz, z2];
}

function cubicBezier(p0, p1, p2, p3, t) {
  const it = 1 - t;
  const it2 = it * it;
  const t2 = t * t;
  const a = it2 * it;
  const b = 3 * it2 * t;
  const c = 3 * it * t2;
  const d = t2 * t;
  return [
    a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
    a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1],
    a * p0[2] + b * p1[2] + c * p2[2] + d * p3[2],
  ];
}

function cubicBezierTangent(p0, p1, p2, p3, t) {
  const it = 1 - t;
  const a = 3 * it * it;
  const b = 6 * it * t;
  const c = 3 * t * t;
  const tx = a * (p1[0] - p0[0]) + b * (p2[0] - p1[0]) + c * (p3[0] - p2[0]);
  const ty = a * (p1[1] - p0[1]) + b * (p2[1] - p1[1]) + c * (p3[1] - p2[1]);
  const tz = a * (p1[2] - p0[2]) + b * (p2[2] - p1[2]) + c * (p3[2] - p2[2]);
  const l = Math.hypot(tx, ty, tz) || 1;
  return [tx / l, ty / l, tz / l];
}

function buildNeuralArchitecture(maxParticles) {
  const rng = createRng(4042026);
  const lobeCount = LOBE_DEFS.length;

  // Build lobe adjacency graph (nearest 4–5 neighbors per lobe for cohesive tractography bundles)
  const lobeLinks = [];
  const lobeNeighbors = Array.from({ length: lobeCount }, () => []);

  for (let i = 0; i < lobeCount; i++) {
    const a = LOBE_DEFS[i].c;
    const dists = [];
    for (let j = 0; j < lobeCount; j++) {
      if (i === j) continue;
      const b = LOBE_DEFS[j].c;
      const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      dists.push({ j, d });
    }
    dists.sort((p, q) => p.d - q.d);
    const kMax = LOBE_DEFS[i].tier === 0 ? 5 : 4;
    for (let k = 0; k < kMax; k++) {
      const j = dists[k].j;
      if (!lobeNeighbors[i].includes(j)) lobeNeighbors[i].push(j);
      if (!lobeNeighbors[j].includes(i)) lobeNeighbors[j].push(i);
      if (i < j) {
        lobeLinks.push([i, j]);
      }
    }
  }

  const splinePos = [];
  const splineMeta = []; // (arcT, lobeId, seed, weight)
  const majorCurves = [];
  const synapticJunctions = [];

  const pushCurve = (p0, p1, p2, p3, segs, lobeId, seed, weight) => {
    let prev = p0;
    let prevT = 0;
    for (let s = 1; s <= segs; s++) {
      const t = s / segs;
      const cur = cubicBezier(p0, p1, p2, p3, t);
      splinePos.push(prev[0], prev[1], prev[2], cur[0], cur[1], cur[2]);
      splineMeta.push(prevT, lobeId, seed, weight, t, lobeId, seed, weight);
      prev = cur;
      prevT = t;
    }
  };

  const sampleLobePoint = (lobeIdx, rScale) => {
    const lobe = LOBE_DEFS[lobeIdx];
    const u = rng() * 2 - 1;
    const phi = rng() * Math.PI * 2;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    const lx = Math.cos(phi) * s * lobe.r[0] * rScale;
    const ly = u * lobe.r[1] * rScale;
    const lz = Math.sin(phi) * s * lobe.r[2] * rScale;
    const [rx, ry, rz] = rotateEuler(lx, ly, lz, lobe.rot[0], lobe.rot[1], lobe.rot[2]);
    return [lobe.c[0] + rx, lobe.c[1] + ry, lobe.c[2] + rz];
  };

  // 1. Tightly Bundled Curved Anatomical Nerve Tracts (like brain DTI tractography + JARVIS)
  // Multiple parallel curved fibers travel together gracefully around dark cavities!
  for (let li = 0; li < lobeLinks.length; li++) {
    const [i, j] = lobeLinks[li];
    const a = LOBE_DEFS[i].c;
    const b = LOBE_DEFS[j].c;
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const dist = Math.hypot(dx, dy, dz) || 1;

    // Two orthogonal axes perpendicular to link direction
    let px = -dz, py = dx * 0.35 - dz * 0.25, pz = dx;
    const pl = Math.hypot(px, py, pz) || 1;
    px /= pl; py /= pl; pz /= pl;
    const qx = dy * pz - dz * py;
    const qy = dz * px - dx * pz;
    const qz = dx * py - dy * px;
    const ql = Math.hypot(qx, qy, qz) || 1;
    const nx = qx / ql, ny = qy / ql, nz = qz / ql;

    // Shared organic sweep for the entire fiber bundle (so fibers stay cohesive, not chaotic spaghetti!)
    const bundleBowP = (rng() - 0.5) * dist * 0.62;
    const bundleBowQ = (rng() - 0.5) * dist * 0.52;
    const bundleLift = 0.08 + rng() * 0.16;

    const fibersInBundle = 5;
    for (let f = 0; f < fibersInBundle; f++) {
      const spreadA = (f / fibersInBundle) * Math.PI * 2 + rng() * 0.4;
      const radSpread = 0.035 + (f % 3) * 0.025;
      const ox = (Math.cos(spreadA) * px + Math.sin(spreadA) * nx) * radSpread;
      const oy = (Math.cos(spreadA) * py + Math.sin(spreadA) * ny) * radSpread;
      const oz = (Math.cos(spreadA) * pz + Math.sin(spreadA) * nz) * radSpread;

      const p0 = [a[0] + ox * 1.4, a[1] + oy * 1.4, a[2] + oz * 1.4];
      const p3 = [b[0] + ox * 1.4, b[1] + oy * 1.4, b[2] + oz * 1.4];

      const m1x = p0[0] + dx * 0.33, m1y = p0[1] + dy * 0.33, m1z = p0[2] + dz * 0.33;
      const m2x = p0[0] + dx * 0.67, m2y = p0[1] + dy * 0.67, m2z = p0[2] + dz * 0.67;
      const m1L = Math.hypot(m1x, m1y, m1z) || 1;
      const m2L = Math.hypot(m2x, m2y, m2z) || 1;

      const p1 = [
        m1x + px * bundleBowP + nx * bundleBowQ * 0.6 + (m1x / m1L) * bundleLift + ox * 1.8,
        m1y + py * bundleBowP + ny * bundleBowQ * 0.6 + (m1y / m1L) * bundleLift + oy * 1.8,
        m1z + pz * bundleBowP + nz * bundleBowQ * 0.6 + (m1z / m1L) * bundleLift + oz * 1.8,
      ];
      const p2 = [
        m2x + px * bundleBowP * 0.7 - nx * bundleBowQ * 0.5 + (m2x / m2L) * bundleLift + ox * 1.8,
        m2y + py * bundleBowP * 0.7 - ny * bundleBowQ * 0.5 + (m2y / m2L) * bundleLift + oy * 1.8,
        m2z + pz * bundleBowP * 0.7 - nz * bundleBowQ * 0.5 + (m2z / m2L) * bundleLift + oz * 1.8,
      ];

      const seed = rng();
      const weight = f === 0 ? 0.95 : 0.45 + rng() * 0.35;
      pushCurve(p0, p1, p2, p3, 20, i, seed, weight);

      if (f < 2) {
        majorCurves.push({ p0, p1, p2, p3, lobeId: i, seed });
      }
      if (f === 0) {
        synapticJunctions.push({ pos: p0, lobeId: i });
        synapticJunctions.push({ pos: p3, lobeId: j });
      }

      // Organic Y-shaped dendritic sub-branch forking gracefully off the bundle
      if (f < 2 && rng() < 0.8) {
        const splitT = 0.28 + rng() * 0.44;
        const fork = cubicBezier(p0, p1, p2, p3, splitT);
        const tang = cubicBezierTangent(p0, p1, p2, p3, splitT);
        synapticJunctions.push({ pos: fork, lobeId: i });

        const bLen = 0.20 + rng() * 0.26;
        const sAng = rng() * Math.PI * 2;
        const bx = Math.cos(sAng) * px + Math.sin(sAng) * nx;
        const by = Math.cos(sAng) * py + Math.sin(sAng) * ny;
        const bz = Math.cos(sAng) * pz + Math.sin(sAng) * nz;

        const bp1 = [fork[0] + tang[0] * bLen * 0.4 + bx * bLen * 0.18, fork[1] + tang[1] * bLen * 0.4 + by * bLen * 0.18, fork[2] + tang[2] * bLen * 0.4 + bz * bLen * 0.18];
        const bp2 = [fork[0] + tang[0] * bLen * 0.72 + bx * bLen * 0.52, fork[1] + tang[1] * bLen * 0.72 + by * bLen * 0.52, fork[2] + tang[2] * bLen * 0.72 + bz * bLen * 0.52];
        const bp3 = [fork[0] + tang[0] * bLen * 0.86 + bx * bLen * 0.82, fork[1] + tang[1] * bLen * 0.86 + by * bLen * 0.82, fork[2] + tang[2] * bLen * 0.86 + bz * bLen * 0.82];
        pushCurve(fork, bp1, bp2, bp3, 14, i, (seed + 0.23) % 1, weight * 0.7);
      }
    }
  }

  // 2. Curved Micro-Filigree Architectural Ribs Hugging Each Sculpted Lobe
  // (Delicate folded curved contour arcs inside each lobe — NOT flat polygons, NOT orbital rings!)
  for (let i = 0; i < lobeCount; i++) {
    const lobe = LOBE_DEFS[i];
    const ribCount = 14;
    for (let r = 0; r < ribCount; r++) {
      const shellScale = 0.55 + (r % 3) * 0.22;
      const uVal = -0.78 + ((r + 0.5) / ribCount) * 1.56;
      const s = Math.sqrt(Math.max(0.05, 1 - uVal * uVal));
      const startPhi = rng() * Math.PI * 2;
      const arcSpan = 0.7 + rng() * 1.45;
      const foldF = 3 + (i % 3);
      const segs = 14;
      const seed = rng();

      let prev = null;
      let prevT = 0;
      for (let k = 0; k <= segs; k++) {
        const t = k / segs;
        const phi = startPhi + t * arcSpan;
        const fold = 1.0 + 0.14 * Math.sin(phi * foldF + uVal * 4.0 + i);
        const lx = Math.cos(phi) * s * lobe.r[0] * shellScale * fold;
        const ly = uVal * lobe.r[1] * shellScale * fold;
        const lz = Math.sin(phi) * s * lobe.r[2] * shellScale * fold;
        const [rx, ry, rz] = rotateEuler(lx, ly, lz, lobe.rot[0], lobe.rot[1], lobe.rot[2]);
        const pt = [lobe.c[0] + rx, lobe.c[1] + ry, lobe.c[2] + rz];
        if (prev) {
          splinePos.push(prev[0], prev[1], prev[2], pt[0], pt[1], pt[2]);
          splineMeta.push(prevT, i, seed, 0.52, t, i, seed, 0.52);
        }
        prev = pt;
        prevT = t;
      }
    }
  }

  // ========================================================================
  // DENSE MICROSCOPIC PARTICLE ARCHITECTURE (60,000 desktop / 30,000 mobile)
  // ========================================================================
  const partPos = new Float32Array(maxParticles * 3);
  const partMeta = new Float32Array(maxParticles * 4);
  const partExtra = new Float32Array(maxParticles * 3);

  let idx = 0;
  const pushParticle = (x, y, z, phase, lobeId, size, kind, ex, ey, ez) => {
    if (idx >= maxParticles) return;
    partPos[idx * 3] = x;
    partPos[idx * 3 + 1] = y;
    partPos[idx * 3 + 2] = z;
    partMeta[idx * 4] = phase;
    partMeta[idx * 4 + 1] = lobeId;
    partMeta[idx * 4 + 2] = size;
    partMeta[idx * 4 + 3] = kind;
    partExtra[idx * 3] = ex;
    partExtra[idx * 3 + 1] = ey;
    partExtra[idx * 3 + 2] = ez;
    idx++;
  };

  // A. Sculpted Folded Cortical Filigree Membranes (~58% of particles)
  // 4 concentric micro-topographic strata per lobe with carved gyroid void windows
  const filigreeTarget = Math.floor(maxParticles * 0.58);
  const perLobeFiligree = Math.floor(filigreeTarget / lobeCount);

  for (let i = 0; i < lobeCount; i++) {
    const lobe = LOBE_DEFS[i];
    const strataCount = 4;
    const perStrata = Math.floor(perLobeFiligree / strataCount);

    for (let st = 0; st < strataCount; st++) {
      const shellScale = 0.34 + st * 0.23;
      const ridgeFreq = 9 + ((i + st) % 5) * 2;
      const foldFreq = 3 + ((i * 2 + st) % 3);
      const cutPhase = rng() * Math.PI * 2;

      let placed = 0;
      let guard = 0;
      while (placed < perStrata && guard < perStrata * 4) {
        guard++;
        // Tightly structured topographic contour bands
        const bandIdx = Math.floor(rng() * ridgeFreq);
        const uBase = -0.90 + (bandIdx / Math.max(1, ridgeFreq - 1)) * 1.80 + (rng() - 0.5) * 0.042;
        const u = Math.max(-0.98, Math.min(0.98, uBase));
        const phi = rng() * Math.PI * 2;

        // Organic carved negative-space architectural windows
        const gyroid =
          Math.sin(phi * foldFreq + cutPhase) * Math.cos(u * 4.6 + i) +
          Math.cos(phi * (foldFreq - 1) - u * 3.8);
        if (gyroid < -0.25) continue;

        const s = Math.sqrt(Math.max(0, 1 - u * u));
        const fold = 1.0 + 0.16 * Math.sin(phi * foldFreq + u * 4.2 + i) + 0.07 * Math.cos(phi * 5.0 - u * 3.0);
        const lx = Math.cos(phi) * s * lobe.r[0] * shellScale * fold;
        const ly = u * lobe.r[1] * shellScale * fold;
        const lz = Math.sin(phi) * s * lobe.r[2] * shellScale * fold;

        const [rx, ry, rz] = rotateEuler(lx, ly, lz, lobe.rot[0], lobe.rot[1], lobe.rot[2]);
        const wx = lobe.c[0] + rx;
        const wy = lobe.c[1] + ry;
        const wz = lobe.c[2] + rz;

        // Keep exact central origin hollow (zero central star!)
        if (Math.hypot(wx, wy, wz) < 0.15) continue;

        const ridgeBright = 0.52 + 0.48 * Math.pow(Math.max(0, gyroid * 0.5 + 0.5), 1.2);
        pushParticle(wx, wy, wz, rng(), i, 1.35 + rng() * 1.15, 0.0, ridgeBright, 0.45 + st * 0.2, rng());
        placed++;
      }
    }
  }

  // B. Dense Flowing Curved Data-Stream Veins (~22% of particles along major nerve bundles)
  const veinTarget = Math.floor(maxParticles * 0.22);
  const perCurve = Math.max(16, Math.floor(veinTarget / Math.max(1, majorCurves.length)));
  for (let c = 0; c < majorCurves.length && idx < maxParticles; c++) {
    const cv = majorCurves[c];
    for (let k = 0; k < perCurve && idx < maxParticles; k++) {
      const t = rng();
      const pt = cubicBezier(cv.p0, cv.p1, cv.p2, cv.p3, t);
      const tang = cubicBezierTangent(cv.p0, cv.p1, cv.p2, cv.p3, t);
      const jitter = 0.010 + rng() * 0.022;
      pushParticle(
        pt[0] + (rng() - 0.5) * jitter,
        pt[1] + (rng() - 0.5) * jitter,
        pt[2] + (rng() - 0.5) * jitter,
        t,
        cv.lobeId,
        1.25 + rng() * 1.05,
        1.0,
        tang[0],
        tang[1],
        tang[2]
      );
    }
  }

  // C. Delicate Organic Dendritic Fringes (~12% of particles defining organic irregular edges)
  const dendriteTarget = Math.floor(maxParticles * 0.12);
  const branchCount = 260;
  const ptsPerBranch = Math.max(10, Math.floor(dendriteTarget / branchCount));
  for (let b = 0; b < branchCount && idx < maxParticles; b++) {
    const lobeIdx = b % lobeCount;
    const lobe = LOBE_DEFS[lobeIdx];
    const start = sampleLobePoint(lobeIdx, 0.78 + rng() * 0.22);
    const outDir = [start[0] - lobe.c[0], start[1] - lobe.c[1], start[2] - lobe.c[2]];
    const ol = Math.hypot(outDir[0], outDir[1], outDir[2]) || 1;
    outDir[0] /= ol; outDir[1] /= ol; outDir[2] /= ol;

    const len = 0.16 + rng() * 0.26;
    const bend = [(rng() - 0.5) * 0.20, (rng() - 0.5) * 0.20, (rng() - 0.5) * 0.20];
    const p1 = [start[0] + outDir[0] * len * 0.35 + bend[0] * 0.5, start[1] + outDir[1] * len * 0.35 + bend[1] * 0.5, start[2] + outDir[2] * len * 0.35 + bend[2] * 0.5];
    const p2 = [start[0] + outDir[0] * len * 0.75 + bend[0], start[1] + outDir[1] * len * 0.75 + bend[1], start[2] + outDir[2] * len * 0.75 + bend[2]];
    const p3 = [start[0] + outDir[0] * len + bend[0] * 1.25, start[1] + outDir[1] * len + bend[1] * 1.25, start[2] + outDir[2] * len + bend[2] * 1.25];

    for (let s = 0; s < ptsPerBranch && idx < maxParticles; s++) {
      const t = s / ptsPerBranch;
      const pt = cubicBezier(start, p1, p2, p3, t);
      const j = (1.0 - t * 0.55) * 0.012;
      pushParticle(
        pt[0] + (rng() - 0.5) * j,
        pt[1] + (rng() - 0.5) * j,
        pt[2] + (rng() - 0.5) * j,
        t,
        lobeIdx,
        (1.0 - t * 0.4) * (1.2 + rng() * 0.85),
        2.0,
        1.0 - t * 0.45,
        0.75,
        rng()
      );
    }
  }

  // D. Tight Synaptic Junction Clusters at branch intersections
  while (idx < maxParticles && synapticJunctions.length > 0) {
    const junc = synapticJunctions[idx % synapticJunctions.length];
    const u = rng() * 2 - 1;
    const phi = rng() * Math.PI * 2;
    const s = Math.sqrt(Math.max(0, 1 - u * u));
    const r = Math.pow(rng(), 1.8) * 0.055;
    pushParticle(
      junc.pos[0] + Math.cos(phi) * s * r,
      junc.pos[1] + u * r,
      junc.pos[2] + Math.sin(phi) * s * r,
      rng(),
      junc.lobeId,
      1.6 + rng() * 1.35,
      3.0,
      1.0,
      1.0,
      rng()
    );
  }

  return {
    partPos,
    partMeta,
    partExtra,
    partCount: idx,
    splinePos: new Float32Array(splinePos),
    splineMeta: new Float32Array(splineMeta),
    splineVertexCount: splinePos.length / 3,
    lobeNeighbors,
  };
}

// ============================================================================
// GLSL SHADERS (Premultiplied Pure Additive — Crisp Microscopic Detail)
// ============================================================================

const NOISE_GLSL = `
vec3 mod289v3(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289v4(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289v4(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289v3(i);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0))
    + i.y + vec4(0.0, i1.y, i2.y, 1.0))
    + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float getLobeAct(float id, float acts[15]) {
  int idx = int(id + 0.5);
  float v = acts[0];
  for (int i = 0; i < 15; i++) {
    if (i == idx) v = acts[i];
  }
  return v;
}
`;

const PARTICLE_VS = `
precision highp float;
attribute vec3 aPos;
attribute vec4 aMeta;  // x: phase/t, y: lobeId, z: size, w: kind
attribute vec3 aExtra;

uniform mat4 uViewProj;
uniform float uTime;
uniform float uDpr;
uniform float uZoom;
uniform float uScale;
uniform float uBreath;
uniform float uTurbulence;
uniform float uFlowSpeed;
uniform float uEnergy;
uniform float uAudioBass;
uniform float uAudioMid;
uniform float uAudioHigh;
uniform float uLobeAct[15];
uniform vec4 uWaves[4];
uniform float uWaveAlpha[4];

varying float vDepth;
varying float vAct;
varying float vKind;
varying float vHot;
varying float vLum;
${NOISE_GLSL}

void main() {
  float phase = aMeta.x;
  float lobeId = aMeta.y;
  float baseSize = aMeta.z;
  float kind = aMeta.w;
  float lobeAct = getLobeAct(lobeId, uLobeAct);

  vec3 pos = aPos;

  // Subtle organic 3D breathing & cortical flexing
  vec3 np = pos * 1.25 + vec3(uTime * 0.16, -uTime * 0.13, uTime * 0.15);
  vec3 warp = vec3(
    snoise(np + vec3(0.0, 9.2, 3.7)),
    snoise(np + vec3(14.8, 0.0, 6.1)),
    snoise(np + vec3(5.3, 19.4, 0.0))
  );
  pos += warp * (0.020 + uTurbulence * 0.038 + lobeAct * 0.016);

  if (kind > 0.5 && kind < 1.5) {
    float drift = sin(uTime * (1.2 + uFlowSpeed) + phase * 12.566) * 0.014;
    pos += aExtra * drift;
  }

  float radial = uScale * (1.0 + uBreath + lobeAct * 0.025 + uAudioBass * 0.075);
  pos *= radial;

  float waveHit = 0.0;
  for (int w = 0; w < 4; w++) {
    float d = abs(length(pos - uWaves[w].xyz) - uWaves[w].w);
    waveHit += exp(-d * d * 24.0) * uWaveAlpha[w];
  }
  pos += normalize(pos + vec3(0.0001)) * waveHit * 0.04;

  vec4 clip = uViewProj * vec4(pos, 1.0);
  gl_Position = clip;

  // True 3D camera-depth hierarchy (0.0 = closest foreground, 1.0 = farthest background)
  float depthNorm = clamp((clip.w - (uZoom - 1.45)) / 2.9, 0.0, 1.0);
  vDepth = depthNorm;
  vKind = kind;

  float veinPulse = 0.0;
  if (kind > 0.5 && kind < 1.5) {
    float vp = fract(phase - uTime * (0.48 + uFlowSpeed * 0.65) + lobeId * 0.13);
    veinPulse = exp(-vp * vp * 85.0) * (0.55 + lobeAct * 0.95);
  }

  float synFire = 0.0;
  if (kind > 2.5) {
    float tw = pow(0.5 + 0.5 * sin(uTime * 4.6 + phase * 37.0), 5.0);
    synFire = (0.18 + lobeAct * 0.85 + uAudioHigh * 0.75) * (0.35 + tw * 0.85);
  }

  float hot = clamp(veinPulse * 1.15 + synFire * 0.85 + waveHit * 1.25 + lobeAct * 0.22 * uAudioMid, 0.0, 1.5);
  vAct = clamp(lobeAct + uAudioMid * 0.35, 0.0, 1.5);
  vHot = hot;

  // Crisp microscopic point sizes (filigree slightly richer, synapses razor-sharp pinpoints)
  float depthSize = mix(1.22, 0.74, depthNorm);
  float kindScale = (kind > 2.5) ? 0.74 : ((kind < 0.5) ? 1.12 : 0.96);
  float pt = baseSize * kindScale * depthSize * uDpr * (1.0 + hot * 0.22);
  gl_PointSize = clamp(pt, 1.15, 3.8 * uDpr);

  // Boost folded filigree strata visibility in rich cobalt/electric blue while keeping synapses crisp!
  float ridgeFactor = (kind < 0.5) ? (aExtra.x * 1.45) : ((kind > 2.5) ? 0.52 : 0.92);
  float depthFade = mix(0.54, 0.14, depthNorm);
  vLum = clamp(depthFade * ridgeFactor * (0.62 + lobeAct * 0.55 + hot * 0.72) * uEnergy, 0.025, 1.25);
}
`;

const PARTICLE_FS = `
precision highp float;
varying float vDepth;
varying float vAct;
varying float vKind;
varying float vHot;
varying float vLum;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float d = length(uv) * 2.0;
  if (d > 1.0) discard;

  float shape = exp(-d * d * 2.8);

  vec3 deepCobalt = vec3(0.035, 0.17, 0.52);
  vec3 sapphire   = vec3(0.06, 0.35, 0.84);
  vec3 elecBlue   = vec3(0.08, 0.58, 1.0);
  vec3 crispCyan  = vec3(0.20, 0.92, 1.0);
  vec3 iceWhite   = vec3(0.92, 0.99, 1.0);

  vec3 col = mix(elecBlue, deepCobalt, smoothstep(0.10, 0.88, vDepth));
  col = mix(col, sapphire, smoothstep(0.35, 0.82, vDepth) * 0.42);

  float cyanMix = clamp((1.0 - vDepth * 0.52) * (vAct * 0.65 + (vKind > 0.5 ? 0.22 : 0.0)), 0.0, 1.0);
  col = mix(col, crispCyan, cyanMix);

  float whiteMix = clamp((vHot - 0.66) * 1.35, 0.0, 1.0);
  col = mix(col, iceWhite, whiteMix);

  float e = shape * vLum * (0.72 + whiteMix * 0.95);
  gl_FragColor = vec4(col * e, e);
}
`;

const SPLINE_VS = `
precision highp float;
attribute vec3 aPos;
attribute vec4 aMeta; // x: arcT (0..1), y: lobeId, z: seed, w: weight

uniform mat4 uViewProj;
uniform float uTime;
uniform float uZoom;
uniform float uScale;
uniform float uBreath;
uniform float uTurbulence;
uniform float uAudioBass;
uniform float uLobeAct[15];
uniform vec4 uWaves[4];
uniform float uWaveAlpha[4];

varying float vArcT;
varying float vLobeAct;
varying float vSeed;
varying float vWeight;
varying float vDepth;
varying float vWaveHit;
${NOISE_GLSL}

void main() {
  float lobeAct = getLobeAct(aMeta.y, uLobeAct);
  vec3 pos = aPos;

  vec3 np = pos * 1.25 + vec3(uTime * 0.16, -uTime * 0.13, uTime * 0.15);
  vec3 warp = vec3(
    snoise(np + vec3(0.0, 9.2, 3.7)),
    snoise(np + vec3(14.8, 0.0, 6.1)),
    snoise(np + vec3(5.3, 19.4, 0.0))
  );
  pos += warp * (0.020 + uTurbulence * 0.038 + lobeAct * 0.016);
  pos *= uScale * (1.0 + uBreath + lobeAct * 0.025 + uAudioBass * 0.075);

  float waveHit = 0.0;
  for (int w = 0; w < 4; w++) {
    float d = abs(length(pos - uWaves[w].xyz) - uWaves[w].w);
    waveHit += exp(-d * d * 24.0) * uWaveAlpha[w];
  }
  pos += normalize(pos + vec3(0.0001)) * waveHit * 0.04;

  vec4 clip = uViewProj * vec4(pos, 1.0);
  gl_Position = clip;

  vArcT = aMeta.x;
  vLobeAct = lobeAct;
  vSeed = aMeta.z;
  vWeight = aMeta.w;
  vDepth = clamp((clip.w - (uZoom - 1.45)) / 2.9, 0.0, 1.0);
  vWaveHit = waveHit;
}
`;

const SPLINE_FS = `
precision highp float;
varying float vArcT;
varying float vLobeAct;
varying float vSeed;
varying float vWeight;
varying float vDepth;
varying float vWaveHit;

uniform float uTime;
uniform float uRebuildSpeed;
uniform float uImpulseSpeed;
uniform float uImpulseFreq;
uniform float uEnergy;
uniform float uAudioMid;
uniform float uAudioHigh;

void main() {
  // Continuous organic pathway activation, dissolution, and regeneration
  float cycle = fract(uTime * 0.08 * uRebuildSpeed * (0.7 + vSeed * 0.6) + vSeed * 1.73);
  float grow = smoothstep(0.0, 0.22, cycle);
  float fade = smoothstep(0.74, 1.0, cycle);
  float alive = smoothstep(fade - 0.06, fade + 0.05, vArcT)
              * (1.0 - smoothstep(grow - 0.05, grow + 0.06, vArcT));

  // Directional action-potential electrical impulse (crisp head + sleek tapering tail)
  float speed = (0.42 + vSeed * 0.44) * uImpulseSpeed;
  float head1 = fract(uTime * speed + vSeed * 5.13);
  float d1 = vArcT - head1;
  if (d1 > 0.5) d1 -= 1.0;
  if (d1 < -0.5) d1 += 1.0;
  float imp1 = (d1 >= 0.0) ? exp(-d1 * 55.0) : exp(d1 * 12.0);

  float head2 = fract(uTime * speed * 1.37 + vSeed * 11.4 + 0.52);
  float d2 = vArcT - head2;
  if (d2 > 0.5) d2 -= 1.0;
  if (d2 < -0.5) d2 += 1.0;
  float imp2 = ((d2 >= 0.0) ? exp(-d2 * 65.0) : exp(d2 * 14.5)) * clamp(uImpulseFreq - 0.5, 0.0, 1.0);

  float fireGate = clamp(0.32 + vLobeAct * 1.05 + uAudioHigh * 0.75, 0.0, 1.6);
  float impulse = (imp1 + imp2) * fireGate * (0.38 + alive * 0.85);

  vec3 deepCobalt = vec3(0.03, 0.14, 0.42);
  vec3 elecBlue   = vec3(0.07, 0.50, 1.0);
  vec3 crispCyan  = vec3(0.22, 0.92, 1.0);
  vec3 iceWhite   = vec3(0.94, 0.99, 1.0);

  vec3 baseCol = mix(elecBlue, deepCobalt, smoothstep(0.14, 0.90, vDepth));
  baseCol = mix(baseCol, crispCyan, clamp((1.0 - vDepth * 0.58) * (vLobeAct * 0.62 + alive * 0.35), 0.0, 1.0));

  vec3 col = mix(baseCol, crispCyan, clamp(impulse * 0.9 + vWaveHit * 0.8, 0.0, 1.0));
  col = mix(col, iceWhite, clamp((impulse - 0.38) * 1.5 + vWaveHit * 0.9, 0.0, 1.0));

  float depthFade = mix(0.42, 0.08, vDepth);
  float baseLum = (0.10 + 0.24 * alive) * vWeight * depthFade * (0.78 + vLobeAct * 0.62 + uAudioMid * 0.35);
  float lum = (baseLum + impulse * 0.85 * mix(1.0, 0.25, vDepth) + vWaveHit * 0.68) * uEnergy;

  if (lum < 0.008) discard;
  gl_FragColor = vec4(col * lum, lum);
}
`;

const QUAD_VS = `
precision highp float;
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const BRIGHT_FS = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uScene;
uniform float uThreshold;
void main() {
  vec4 scene = texture2D(uScene, vUv);
  vec3 c = scene.rgb;
  float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float knee = 0.24;
  float soft = clamp((luma - uThreshold + knee) / (2.0 * knee), 0.0, 1.0);
  soft = soft * soft * knee;
  float contrib = max(luma - uThreshold, soft) / max(luma, 0.0001);
  gl_FragColor = vec4(c * contrib, scene.a * contrib);
}
`;

const BLUR_FS = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uDir;
void main() {
  vec4 sum = texture2D(uTex, vUv) * 0.227027;
  sum += texture2D(uTex, vUv + uDir * 1.384615) * 0.316216;
  sum += texture2D(uTex, vUv - uDir * 1.384615) * 0.316216;
  sum += texture2D(uTex, vUv + uDir * 3.230769) * 0.070270;
  sum += texture2D(uTex, vUv - uDir * 3.230769) * 0.070270;
  gl_FragColor = sum;
}
`;

const COMPOSITE_FS = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uBloomTight;
uniform sampler2D uBloomWide;

vec3 acesToneMap(vec3 x) {
  const float a = 2.51;
  const float b = 0.03;
  const float c = 2.43;
  const float d = 0.59;
  const float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec4 scene = texture2D(uScene, vUv);
  vec4 tight = texture2D(uBloomTight, vUv);
  vec4 wide = texture2D(uBloomWide, vUv);

  // Controlled selective bloom — preserves crisp microscopic internal detail, zero whiteout!
  vec3 hdr = scene.rgb + tight.rgb * 0.36 + wide.rgb * 0.15;
  vec3 mapped = acesToneMap(hdr * 1.04);
  mapped = pow(mapped, vec3(1.0 / 1.04));

  float peak = max(mapped.r, max(mapped.g, mapped.b));
  float alpha = clamp(peak * 1.35, 0.0, 1.0);
  alpha = alpha * alpha * (3.0 - 2.0 * alpha);
  // Premultiplied: empty space stays clear, and glow feathers out without a square edge.
  vec3 premul = peak > 0.0001 ? mapped * min(1.0, alpha / peak) : vec3(0.0);
  gl_FragColor = vec4(premul, alpha);
}
`;

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(sh) || "Shader compile error");
  }
  return sh;
}

function createProgram(gl, vs, fs) {
  const p = gl.createProgram();
  const v = compileShader(gl, gl.VERTEX_SHADER, vs);
  const f = compileShader(gl, gl.FRAGMENT_SHADER, fs);
  gl.attachShader(p, v);
  gl.attachShader(p, f);
  gl.linkProgram(p);
  gl.deleteShader(v);
  gl.deleteShader(f);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) || "Program link error");
  }
  return p;
}

function createFbo(gl, width, height, useHalfFloat) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    useHalfFloat ? 0x881a : gl.RGBA,
    width,
    height,
    0,
    gl.RGBA,
    useHalfFloat ? 0x140b : gl.UNSIGNED_BYTE,
    null
  );
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  if (useHalfFloat && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.bindTexture(gl.TEXTURE_2D, null);
  return { fbo, tex, width, height };
}

export function createConsciousnessEngine(canvas, opts = {}) {
  const ctxOpts = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: "high-performance" };
  const gl2 = canvas.getContext("webgl2", ctxOpts);
  const isWebGL2 = Boolean(gl2);
  const gl = gl2 || canvas.getContext("webgl", ctxOpts);
  if (!gl) throw new Error("WebGL unavailable");

  const useHalfFloat =
    isWebGL2 &&
    Boolean(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"));

  const maxParticles = opts.maxParticles || 60000;
  const geom = buildNeuralArchitecture(maxParticles);

  const partProg = createProgram(gl, PARTICLE_VS, PARTICLE_FS);
  const splineProg = createProgram(gl, SPLINE_VS, SPLINE_FS);
  const brightProg = createProgram(gl, QUAD_VS, BRIGHT_FS);
  const blurProg = createProgram(gl, QUAD_VS, BLUR_FS);
  const compProg = createProgram(gl, QUAD_VS, COMPOSITE_FS);

  const makeBuf = (data) => {
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return b;
  };

  const partPosBuf = makeBuf(geom.partPos);
  const partMetaBuf = makeBuf(geom.partMeta);
  const partExtraBuf = makeBuf(geom.partExtra);
  const splinePosBuf = makeBuf(geom.splinePos);
  const splineMetaBuf = makeBuf(geom.splineMeta);
  const quadBuf = makeBuf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));

  const loc = {
    part: {
      aPos: gl.getAttribLocation(partProg, "aPos"),
      aMeta: gl.getAttribLocation(partProg, "aMeta"),
      aExtra: gl.getAttribLocation(partProg, "aExtra"),
      uViewProj: gl.getUniformLocation(partProg, "uViewProj"),
      uTime: gl.getUniformLocation(partProg, "uTime"),
      uDpr: gl.getUniformLocation(partProg, "uDpr"),
      uZoom: gl.getUniformLocation(partProg, "uZoom"),
      uScale: gl.getUniformLocation(partProg, "uScale"),
      uBreath: gl.getUniformLocation(partProg, "uBreath"),
      uTurbulence: gl.getUniformLocation(partProg, "uTurbulence"),
      uFlowSpeed: gl.getUniformLocation(partProg, "uFlowSpeed"),
      uEnergy: gl.getUniformLocation(partProg, "uEnergy"),
      uAudioBass: gl.getUniformLocation(partProg, "uAudioBass"),
      uAudioMid: gl.getUniformLocation(partProg, "uAudioMid"),
      uAudioHigh: gl.getUniformLocation(partProg, "uAudioHigh"),
      uLobeAct: gl.getUniformLocation(partProg, "uLobeAct[0]"),
      uWaves: gl.getUniformLocation(partProg, "uWaves[0]"),
      uWaveAlpha: gl.getUniformLocation(partProg, "uWaveAlpha[0]"),
    },
    spline: {
      aPos: gl.getAttribLocation(splineProg, "aPos"),
      aMeta: gl.getAttribLocation(splineProg, "aMeta"),
      uViewProj: gl.getUniformLocation(splineProg, "uViewProj"),
      uTime: gl.getUniformLocation(splineProg, "uTime"),
      uZoom: gl.getUniformLocation(splineProg, "uZoom"),
      uScale: gl.getUniformLocation(splineProg, "uScale"),
      uBreath: gl.getUniformLocation(splineProg, "uBreath"),
      uTurbulence: gl.getUniformLocation(splineProg, "uTurbulence"),
      uRebuildSpeed: gl.getUniformLocation(splineProg, "uRebuildSpeed"),
      uImpulseSpeed: gl.getUniformLocation(splineProg, "uImpulseSpeed"),
      uImpulseFreq: gl.getUniformLocation(splineProg, "uImpulseFreq"),
      uEnergy: gl.getUniformLocation(splineProg, "uEnergy"),
      uAudioBass: gl.getUniformLocation(splineProg, "uAudioBass"),
      uAudioMid: gl.getUniformLocation(splineProg, "uAudioMid"),
      uAudioHigh: gl.getUniformLocation(splineProg, "uAudioHigh"),
      uLobeAct: gl.getUniformLocation(splineProg, "uLobeAct[0]"),
      uWaves: gl.getUniformLocation(splineProg, "uWaves[0]"),
      uWaveAlpha: gl.getUniformLocation(splineProg, "uWaveAlpha[0]"),
    },
    bright: {
      aPos: gl.getAttribLocation(brightProg, "aPos"),
      uScene: gl.getUniformLocation(brightProg, "uScene"),
      uThreshold: gl.getUniformLocation(brightProg, "uThreshold"),
    },
    blur: {
      aPos: gl.getAttribLocation(blurProg, "aPos"),
      uTex: gl.getUniformLocation(blurProg, "uTex"),
      uDir: gl.getUniformLocation(blurProg, "uDir"),
    },
    comp: {
      aPos: gl.getAttribLocation(compProg, "aPos"),
      uScene: gl.getUniformLocation(compProg, "uScene"),
      uBloomTight: gl.getUniformLocation(compProg, "uBloomTight"),
      uBloomWide: gl.getUniformLocation(compProg, "uBloomWide"),
    },
  };

  let sceneFbo, bloomA, bloomB, bloomWideA, bloomWideB;
  const destroyFbo = (t) => {
    if (!t) return;
    gl.deleteTexture(t.tex);
    gl.deleteFramebuffer(t.fbo);
  };

  const rebuildFbos = (w, h) => {
    destroyFbo(sceneFbo);
    destroyFbo(bloomA);
    destroyFbo(bloomB);
    destroyFbo(bloomWideA);
    destroyFbo(bloomWideB);
    sceneFbo = createFbo(gl, w, h, useHalfFloat);
    bloomA = createFbo(gl, Math.max(2, w >> 1), Math.max(2, h >> 1), useHalfFloat);
    bloomB = createFbo(gl, Math.max(2, w >> 1), Math.max(2, h >> 1), useHalfFloat);
    bloomWideA = createFbo(gl, Math.max(2, w >> 2), Math.max(2, h >> 2), useHalfFloat);
    bloomWideB = createFbo(gl, Math.max(2, w >> 2), Math.max(2, h >> 2), useHalfFloat);
  };

  let dpr = opts.dpr || 1;
  let pointScale = opts.pointScale || 1;
  const w = Math.floor(canvas.clientWidth * dpr) || canvas.width || 960;
  const h = Math.floor(canvas.clientHeight * dpr) || canvas.height || 720;
  canvas.width = w;
  canvas.height = h;
  rebuildFbos(w, h);

  const projMat = new Float32Array(16);
  const viewMat = new Float32Array(16);
  const viewProjMat = new Float32Array(16);
  const lobeAct = new Float32Array(15);
  const lobeCascade = new Float32Array(15);
  const wavesFlat = new Float32Array(16);
  const waveAlphas = new Float32Array(4);
  const waves = [
    { ox: 0.3, oy: 0.2, oz: 0.2, r: 0, alpha: 0, speed: 2.1, active: false },
    { ox: -0.3, oy: -0.1, oz: 0.2, r: 0, alpha: 0, speed: 2.1, active: false },
    { ox: 0.1, oy: 0.3, oz: -0.2, r: 0, alpha: 0, speed: 2.1, active: false },
    { ox: -0.2, oy: 0.2, oz: -0.3, r: 0, alpha: 0, speed: 2.1, active: false },
  ];

  const state = {
    targetState: "standby",
    cur: { ...STATE_PROFILES.standby },
    yaw: 0.35,
    pitch: 0.18,
    zoom: opts.zoom || 4.15,
    demoVoice: false,
    liveAudio: null,
    bass: 0,
    mid: 0,
    high: 0,
    waveCursor: 0,
  };

  const triggerWave = (intensity = 1.0) => {
    const slot = waves[state.waveCursor % 4];
    const lobe = LOBE_DEFS[state.waveCursor % LOBE_DEFS.length];
    state.waveCursor++;
    slot.ox = lobe.c[0] * 0.45;
    slot.oy = lobe.c[1] * 0.45;
    slot.oz = lobe.c[2] * 0.45;
    slot.r = 0.12;
    slot.alpha = Math.min(1.35, intensity);
    slot.speed = 1.85 + intensity * 0.35;
    slot.active = true;
  };

  const drawQuad = (posLoc) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disableVertexAttribArray(posLoc);
  };

  const renderAt = (elapsed, dt) => {
    const target = STATE_PROFILES[state.targetState] || STATE_PROFILES.standby;
    const lf = 1.0 - Math.exp(-dt * 4.5);
    for (const k of Object.keys(state.cur)) {
      state.cur[k] += (target[k] - state.cur[k]) * lf;
    }
    const cur = state.cur;

    let rb = 0, rm = 0, rh = 0;
    if (state.liveAudio) {
      rb = state.liveAudio.bass || 0;
      rm = state.liveAudio.mid || 0;
      rh = state.liveAudio.high || 0;
    } else if (state.demoVoice) {
      const gate = Math.max(0, Math.sin(elapsed * 1.1) * 0.65 + 0.55);
      const syl = Math.pow(0.5 + 0.5 * Math.sin(elapsed * 8.2 + Math.sin(elapsed * 2.5) * 1.3), 1.8);
      const cad = gate * syl;
      rb = cad * 0.85;
      rm = cad * (0.65 + 0.35 * Math.sin(elapsed * 13.1));
      rh = cad * (0.55 + 0.45 * Math.cos(elapsed * 18.7));
    }
    const al = 1.0 - Math.exp(-dt * 10.0);
    state.bass += (rb * cur.audioGain - state.bass) * al;
    state.mid += (rm * cur.audioGain - state.mid) * al;
    state.high += (rh * cur.audioGain - state.high) * al;

    // Asynchronous regional lobe intelligence + cascade propagation
    for (let i = 0; i < 15; i++) {
      const ph = i * 1.6180339;
      const waveA = 0.5 + 0.5 * Math.sin(elapsed * (0.58 + (i % 5) * 0.14) * cur.regionRate + ph * 3.1);
      const waveB = 0.5 + 0.5 * Math.sin(elapsed * (1.12 + (i % 3) * 0.25) * cur.regionRate - ph * 5.7);
      const baseAct = 0.18 + Math.pow(waveA * waveB, 1.3) * 0.95;
      lobeCascade[i] *= Math.exp(-dt * 2.2);
      const nextAct = Math.min(1.45, baseAct + lobeCascade[i] + state.mid * 0.32);
      lobeAct[i] += (nextAct - lobeAct[i]) * (1.0 - Math.exp(-dt * 6.0));
      if (lobeAct[i] > 0.78) {
        const nbrs = geom.lobeNeighbors[i];
        for (let n = 0; n < nbrs.length; n++) {
          lobeCascade[nbrs[n]] = Math.min(0.85, lobeCascade[nbrs[n]] + dt * 0.45 * cur.regionRate);
        }
      }
    }

    for (let wIdx = 0; wIdx < 4; wIdx++) {
      const wv = waves[wIdx];
      if (wv.active) {
        wv.r += dt * wv.speed;
        wv.alpha *= Math.exp(-dt * 1.5);
        if (wv.r > 3.2 || wv.alpha < 0.02) {
          wv.active = false;
          wv.alpha = 0;
        }
      }
      wavesFlat[wIdx * 4] = wv.ox;
      wavesFlat[wIdx * 4 + 1] = wv.oy;
      wavesFlat[wIdx * 4 + 2] = wv.oz;
      wavesFlat[wIdx * 4 + 3] = wv.r;
      waveAlphas[wIdx] = wv.alpha;
    }

    const camX = Math.sin(state.yaw) * Math.cos(state.pitch) * state.zoom;
    const camY = Math.sin(state.pitch) * state.zoom;
    const camZ = Math.cos(state.yaw) * Math.cos(state.pitch) * state.zoom;
    const aspect = canvas.width / Math.max(1, canvas.height);
    mat4Perspective(projMat, 0.72, aspect, 0.1, 30.0);
    mat4LookAt(viewMat, camX, camY, camZ, 0, 0, 0, 0, 1, 0);
    mat4Multiply(viewProjMat, projMat, viewMat);

    const breath =
      Math.sin(elapsed * cur.breathSpeed * 2.0) * cur.breathAmp +
      Math.sin(elapsed * cur.breathSpeed * 0.79 + 1.7) * cur.breathAmp * 0.5;

    // PASS 1: Scene FBO (Pure Premultiplied Additive gl.ONE, gl.ONE)
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo.fbo);
    gl.viewport(0, 0, sceneFbo.width, sceneFbo.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);

    // 1A. Curved Tractography Nerve Bundles & Micro-Filigree Ribs
    gl.useProgram(splineProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, splinePosBuf);
    gl.enableVertexAttribArray(loc.spline.aPos);
    gl.vertexAttribPointer(loc.spline.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, splineMetaBuf);
    gl.enableVertexAttribArray(loc.spline.aMeta);
    gl.vertexAttribPointer(loc.spline.aMeta, 4, gl.FLOAT, false, 0, 0);

    gl.uniformMatrix4fv(loc.spline.uViewProj, false, viewProjMat);
    gl.uniform1f(loc.spline.uTime, elapsed);
    gl.uniform1f(loc.spline.uZoom, state.zoom);
    gl.uniform1f(loc.spline.uScale, cur.scale);
    gl.uniform1f(loc.spline.uBreath, breath);
    gl.uniform1f(loc.spline.uTurbulence, cur.turbulence);
    gl.uniform1f(loc.spline.uRebuildSpeed, cur.rebuildSpeed);
    gl.uniform1f(loc.spline.uImpulseSpeed, cur.impulseSpeed);
    gl.uniform1f(loc.spline.uImpulseFreq, cur.impulseFreq);
    gl.uniform1f(loc.spline.uEnergy, cur.energy);
    gl.uniform1f(loc.spline.uAudioBass, state.bass);
    gl.uniform1f(loc.spline.uAudioMid, state.mid);
    gl.uniform1f(loc.spline.uAudioHigh, state.high);
    gl.uniform1fv(loc.spline.uLobeAct, lobeAct);
    gl.uniform4fv(loc.spline.uWaves, wavesFlat);
    gl.uniform1fv(loc.spline.uWaveAlpha, waveAlphas);

    gl.drawArrays(gl.LINES, 0, geom.splineVertexCount);
    gl.disableVertexAttribArray(loc.spline.aPos);
    gl.disableVertexAttribArray(loc.spline.aMeta);

    // 1B. 60,000 Microscopic Sculpted Lobe Filigree + Data Veins + Dendrites + Synapses
    gl.useProgram(partProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, partPosBuf);
    gl.enableVertexAttribArray(loc.part.aPos);
    gl.vertexAttribPointer(loc.part.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, partMetaBuf);
    gl.enableVertexAttribArray(loc.part.aMeta);
    gl.vertexAttribPointer(loc.part.aMeta, 4, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, partExtraBuf);
    gl.enableVertexAttribArray(loc.part.aExtra);
    gl.vertexAttribPointer(loc.part.aExtra, 3, gl.FLOAT, false, 0, 0);

    gl.uniformMatrix4fv(loc.part.uViewProj, false, viewProjMat);
    gl.uniform1f(loc.part.uTime, elapsed);
    gl.uniform1f(loc.part.uDpr, dpr * pointScale);
    gl.uniform1f(loc.part.uZoom, state.zoom);
    gl.uniform1f(loc.part.uScale, cur.scale);
    gl.uniform1f(loc.part.uBreath, breath);
    gl.uniform1f(loc.part.uTurbulence, cur.turbulence);
    gl.uniform1f(loc.part.uFlowSpeed, cur.flowSpeed);
    gl.uniform1f(loc.part.uEnergy, cur.energy);
    gl.uniform1f(loc.part.uAudioBass, state.bass);
    gl.uniform1f(loc.part.uAudioMid, state.mid);
    gl.uniform1f(loc.part.uAudioHigh, state.high);
    gl.uniform1fv(loc.part.uLobeAct, lobeAct);
    gl.uniform4fv(loc.part.uWaves, wavesFlat);
    gl.uniform1fv(loc.part.uWaveAlpha, waveAlphas);

    gl.drawArrays(gl.POINTS, 0, geom.partCount);
    gl.disableVertexAttribArray(loc.part.aPos);
    gl.disableVertexAttribArray(loc.part.aMeta);
    gl.disableVertexAttribArray(loc.part.aExtra);

    // PASS 2: High-Threshold Selective Bloom
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, bloomA.fbo);
    gl.viewport(0, 0, bloomA.width, bloomA.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(brightProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sceneFbo.tex);
    gl.uniform1i(loc.bright.uScene, 0);
    gl.uniform1f(loc.bright.uThreshold, useHalfFloat ? 0.85 : 0.62);
    drawQuad(loc.bright.aPos);

    gl.useProgram(blurProg);
    gl.uniform1i(loc.blur.uTex, 0);

    gl.bindFramebuffer(gl.FRAMEBUFFER, bloomB.fbo);
    gl.viewport(0, 0, bloomB.width, bloomB.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, bloomA.tex);
    gl.uniform2f(loc.blur.uDir, 1.2 / bloomA.width, 0.0);
    drawQuad(loc.blur.aPos);

    gl.bindFramebuffer(gl.FRAMEBUFFER, bloomA.fbo);
    gl.viewport(0, 0, bloomA.width, bloomA.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, bloomB.tex);
    gl.uniform2f(loc.blur.uDir, 0.0, 1.2 / bloomA.height);
    drawQuad(loc.blur.aPos);

    gl.bindFramebuffer(gl.FRAMEBUFFER, bloomWideA.fbo);
    gl.viewport(0, 0, bloomWideA.width, bloomWideA.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, bloomA.tex);
    gl.uniform2f(loc.blur.uDir, 2.2 / bloomWideA.width, 0.0);
    drawQuad(loc.blur.aPos);

    gl.bindFramebuffer(gl.FRAMEBUFFER, bloomWideB.fbo);
    gl.viewport(0, 0, bloomWideB.width, bloomWideB.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bindTexture(gl.TEXTURE_2D, bloomWideA.tex);
    gl.uniform2f(loc.blur.uDir, 0.0, 2.2 / bloomWideB.height);
    drawQuad(loc.blur.aPos);

    // PASS 3: ACES Filmic Composite
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(compProg);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, sceneFbo.tex);
    gl.uniform1i(loc.comp.uScene, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, bloomA.tex);
    gl.uniform1i(loc.comp.uBloomTight, 1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, bloomWideB.tex);
    gl.uniform1i(loc.comp.uBloomWide, 2);
    drawQuad(loc.comp.aPos);
  };

  const setPointScale = (next) => {
    pointScale = next || 1;
  };

  const resize = (cssWidth, cssHeight, nextDpr = dpr) => {
    dpr = nextDpr || 1;
    const nextW = Math.max(2, Math.floor((cssWidth || canvas.clientWidth || 120) * dpr));
    const nextH = Math.max(2, Math.floor((cssHeight || canvas.clientHeight || 120) * dpr));
    if (canvas.width === nextW && canvas.height === nextH && sceneFbo && sceneFbo.width === nextW) return;
    canvas.width = nextW;
    canvas.height = nextH;
    rebuildFbos(nextW, nextH);
  };

  const dispose = () => {
    destroyFbo(sceneFbo);
    destroyFbo(bloomA);
    destroyFbo(bloomB);
    destroyFbo(bloomWideA);
    destroyFbo(bloomWideB);
    sceneFbo = bloomA = bloomB = bloomWideA = bloomWideB = null;
    for (const buf of [partPosBuf, partMetaBuf, partExtraBuf, splinePosBuf, splineMetaBuf, quadBuf]) {
      gl.deleteBuffer(buf);
    }
    for (const prog of [partProg, splineProg, brightProg, blurProg, compProg]) {
      gl.deleteProgram(prog);
    }
  };

  return { state, renderAt, triggerWave, geom, resize, dispose, setPointScale, gl };
}
