import * as THREE from 'three';

// =========================================================================
// BENI O-LOOP SPORTS ARENA CIRCUIT (4.90m x 2.50m)
// South lane: 3-ball S-slalom (Tennis Ø18cm -> Soccer Ø22cm -> Basketball Ø24.6cm)
// East turn: 180° hairpin -> North lane: Dual-peak EPDM ramp (22/28cm)
// NW finish: Downhill push soccer ball into mini goal (net ripple + GOAL LED)
// West curve: Zero-collision smooth return to START (15.2s seamless loop)
// =========================================================================

export const BENI_CIRCUIT_CONSTS = {
  matTopZ: 0.045,
  rampV: 0.72,
  rampUMin: -0.78,
  rampUMax: 1.36,
  rampTopHalfW: 0.37,
  rampBotHalfW: 0.42,
  goalUMin: -2.36,
  goalUMax: -1.92,
  goalV: 0.72,
  goalWidth: 0.86,
  goalHeight: 0.56,
  teeU: -1.26,
  teeV: 0.72,
  ballR: 0.11,
  loopPeriod: 15.2,
  obstacles: [
    { key: 'tennis', u: -0.95, v: -0.36, radius: 0.090, ringR: 0.102, ringH: 0.030, accent: 0xd4f018 },
    { key: 'soccer', u: 0.00,  v: -0.62, radius: 0.110, ringR: 0.118, ringH: 0.034, accent: 0xf4f8ff },
    { key: 'basket', u: 0.95,  v: -0.36, radius: 0.123, ringR: 0.130, ringH: 0.036, accent: 0xff7824 },
  ],
};

// Analytical smooth North dual-peak ramp height z(u) (exact match with mat + ramp geometry)
export function beniNorthRampZ(u) {
  const z0 = BENI_CIRCUIT_CONSTS.matTopZ;
  if (u < -0.78 || u > 1.36) return z0;
  // Ordered ascending in u: (-0.78 exit -> -0.36 Peak2 +28cm -> +0.06 Valley +10cm -> +0.52 Peak1 +22cm -> +1.36 entry)
  const knots = [
    [-0.78, z0],
    [-0.56, z0 + 0.145],
    [-0.36, z0 + 0.280], // Main crest (+28cm above mat)
    [-0.14, z0 + 0.170],
    [0.06,  z0 + 0.100], // Valley (+10cm above mat)
    [0.28,  z0 + 0.165],
    [0.52,  z0 + 0.220], // First peak (+22cm above mat)
    [0.92,  z0 + 0.115],
    [1.36,  z0],
  ];
  for (let i = 0; i < knots.length - 1; i++) {
    const [u0, h0] = knots[i];
    const [u1, h1] = knots[i + 1];
    if (u >= u0 && u <= u1) {
      const t = (u - u0) / (u1 - u0);
      const s = t * t * (3 - 2 * t);
      return h0 + (h1 - h0) * s;
    }
  }
  return z0;
}

// Track surface height anywhere on the 4.90x2.50m arena
export function beniCircuitSurfaceZ(u, v) {
  const z0 = BENI_CIRCUIT_CONSTS.matTopZ;
  const dv = Math.abs(v - BENI_CIRCUIT_CONSTS.rampV);
  if (dv > BENI_CIRCUIT_CONSTS.rampBotHalfW) return z0;
  const rz = beniNorthRampZ(u);
  if (dv <= BENI_CIRCUIT_CONSTS.rampTopHalfW) return rz;
  const blend = 1 - (dv - BENI_CIRCUIT_CONSTS.rampTopHalfW) / (BENI_CIRCUIT_CONSTS.rampBotHalfW - BENI_CIRCUIT_CONSTS.rampTopHalfW);
  return z0 + (rz - z0) * blend;
}

// -------------------------------------------------------------------------
// Procedural High-Fidelity Sports Ball & Net Textures (Zero external bytes!)
// -------------------------------------------------------------------------
function makeTennisBallTexture() {
  const W = 512, H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  const d = img.data;
  let seed = 1337;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // Authentic tennis ball 3D parametric seam distance approximation on unit sphere
  for (let y = 0; y < H; y++) {
    const phi = (y + 0.5) / H * Math.PI;
    const sinP = Math.sin(phi), cosP = Math.cos(phi);
    for (let x = 0; x < W; x++) {
      const theta = (x + 0.5) / W * Math.PI * 2;
      const nx = sinP * Math.cos(theta);
      const ny = cosP;
      const nz = sinP * Math.sin(theta);

      // Classic tennis saddle curve: z ≈ 0.52 * (x^2 - y^2) evaluated cleanly
      const saddle = Math.abs(nz - 0.62 * (nx * nx - ny * ny));
      const isSeam = saddle < 0.056;
      const isSeamEdge = !isSeam && saddle < 0.082;
      const fuzz = (rnd() - 0.5) * 22;

      let r, g, b;
      if (isSeam) {
        r = 244 + fuzz * 0.35; g = 246 + fuzz * 0.35; b = 238 + fuzz * 0.35;
      } else if (isSeamEdge) {
        r = 148 + fuzz * 0.4; g = 176 + fuzz * 0.4; b = 22 + fuzz * 0.3;
      } else {
        r = 204 + fuzz; g = 238 + fuzz * 0.9; b = 26 + fuzz * 0.5;
      }
      const idx = (y * W + x) * 4;
      d[idx] = Math.max(0, Math.min(255, r));
      d[idx + 1] = Math.max(0, Math.min(255, g));
      d[idx + 2] = Math.max(0, Math.min(255, b));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function makeSoccerBallTexture() {
  // True 3D spherical icosahedron 12-pentagon + 20-hexagon classic FIFA pattern
  const W = 512, H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  const d = img.data;

  const gr = (1 + Math.sqrt(5)) / 2;
  const rawVerts = [
    [-1, gr, 0], [1, gr, 0], [-1, -gr, 0], [1, -gr, 0],
    [0, -1, gr], [0, 1, gr], [0, -1, -gr], [0, 1, -gr],
    [gr, 0, -1], [gr, 0, 1], [-gr, 0, -1], [-gr, 0, 1],
  ];
  const pentCenters = rawVerts.map(([vx, vy, vz]) => {
    const l = Math.hypot(vx, vy, vz);
    return [vx / l, vy / l, vz / l];
  });

  // Also precompute 20 face centers (hexagon centers) of the icosahedron
  const hexCenters = [];
  for (let i = 0; i < 12; i++) {
    for (let j = i + 1; j < 12; j++) {
      const dij = pentCenters[i][0] * pentCenters[j][0] + pentCenters[i][1] * pentCenters[j][1] + pentCenters[i][2] * pentCenters[j][2];
      if (dij < 0.35) continue;
      for (let k = j + 1; k < 12; k++) {
        const dik = pentCenters[i][0] * pentCenters[k][0] + pentCenters[i][1] * pentCenters[k][1] + pentCenters[i][2] * pentCenters[k][2];
        const djk = pentCenters[j][0] * pentCenters[k][0] + pentCenters[j][1] * pentCenters[k][1] + pentCenters[j][2] * pentCenters[k][2];
        if (dik > 0.35 && djk > 0.35) {
          const hx = pentCenters[i][0] + pentCenters[j][0] + pentCenters[k][0];
          const hy = pentCenters[i][1] + pentCenters[j][1] + pentCenters[k][1];
          const hz = pentCenters[i][2] + pentCenters[j][2] + pentCenters[k][2];
          const hl = Math.hypot(hx, hy, hz);
          hexCenters.push([hx / hl, hy / hl, hz / hl]);
        }
      }
    }
  }

  for (let y = 0; y < H; y++) {
    const phi = (y + 0.5) / H * Math.PI;
    const sinP = Math.sin(phi), cosP = Math.cos(phi);
    for (let x = 0; x < W; x++) {
      const theta = (x + 0.5) / W * Math.PI * 2;
      const nx = sinP * Math.cos(theta);
      const ny = cosP;
      const nz = sinP * Math.sin(theta);

      let maxPent = -2;
      for (let i = 0; i < 12; i++) {
        const dot = nx * pentCenters[i][0] + ny * pentCenters[i][1] + nz * pentCenters[i][2];
        if (dot > maxPent) maxPent = dot;
      }
      let maxHex1 = -2, maxHex2 = -2;
      for (let i = 0; i < hexCenters.length; i++) {
        const dot = nx * hexCenters[i][0] + ny * hexCenters[i][1] + nz * hexCenters[i][2];
        if (dot > maxHex1) { maxHex2 = maxHex1; maxHex1 = dot; }
        else if (dot > maxHex2) { maxHex2 = dot; }
      }

      // Voronoi boundary between pentagon centers (weighted slightly smaller) and hex centers
      const pentScore = maxPent * 1.00;
      const hexScore = maxHex1 * 0.962;
      const diff = pentScore - hexScore;
      const hexSeam = Math.abs(maxHex1 - maxHex2);

      let r, g, b;
      if (diff > 0.009) {
        // Matte carbon-black leather pentagon with subtle specular variation
        r = 24; g = 28; b = 36;
      } else if (diff > -0.009 || hexSeam < 0.018) {
        // Stitched panel seam groove
        r = 126; g = 132; b = 142;
      } else {
        // Crisp off-white tournament leather hexagon
        r = 242; g = 244; b = 248;
      }

      const idx = (y * W + x) * 4;
      d[idx] = r; d[idx + 1] = g; d[idx + 2] = b; d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function makeBasketballTexture() {
  const W = 512, H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(W, H);
  const d = img.data;
  let seed = 4201;
  const rnd = () => { seed = (seed * 48271) % 2147483647; return (seed - 1) / 2147483646; };

  for (let y = 0; y < H; y++) {
    const phi = (y + 0.5) / H * Math.PI;
    const sinP = Math.sin(phi), cosP = Math.cos(phi);
    for (let x = 0; x < W; x++) {
      const theta = (x + 0.5) / W * Math.PI * 2;
      const nx = sinP * Math.cos(theta);
      const ny = cosP;
      const nz = sinP * Math.sin(theta);

      // Authentic basketball seams: equatorial plane (ny=0), prime meridian (nz=0), plus curved side channels
      const eq = Math.abs(ny);
      const mer = Math.abs(nz);
      const sideRib = Math.abs(Math.abs(nx) - 0.50 - 0.28 * (ny * ny - nz * nz));
      const isRib = eq < 0.028 || mer < 0.028 || sideRib < 0.028;
      const pebble = (rnd() - 0.5) * 18;

      let r, g, b;
      if (isRib) {
        r = 24; g = 20; b = 18;
      } else {
        r = 216 + pebble; g = 90 + pebble * 0.6; b = 26 + pebble * 0.35;
      }
      const idx = (y * W + x) * 4;
      d[idx] = Math.max(0, Math.min(255, r));
      d[idx + 1] = Math.max(0, Math.min(255, g));
      d[idx + 2] = Math.max(0, Math.min(255, b));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function makeNetAlphaTexture() {
  const S = 256;
  const c = document.createElement('canvas'); c.width = S; c.height = S;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, S, S);
  ctx.strokeStyle = 'rgba(244, 248, 255, 0.92)';
  ctx.lineWidth = 4.2;
  const step = 32;
  for (let i = -S; i <= S * 2; i += step) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + S, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i, S); ctx.lineTo(i + S, 0); ctx.stroke();
  }
  // Tiny knots at intersections
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  for (let y = 0; y <= S; y += step * 0.5) {
    for (let x = 0; x <= S; x += step * 0.5) {
      if ((Math.round(x / (step * 0.5)) + Math.round(y / (step * 0.5))) % 2 === 0) {
        ctx.beginPath(); ctx.arc(x, y, 2.8, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

function makeEpdmGranuleNormal(size = 256, repeatX = 6, repeatY = 2.5) {
  const c = document.createElement('canvas'); c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;
  const h = new Float32Array(size * size);
  let seed = 918273;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < h.length; i++) h[i] = rnd();
  for (let y = 0; y < size; y++) {
    const ym = (y + size - 1) % size, yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x + size - 1) % size, xp = (x + 1) % size;
      const dx = (h[y * size + xp] - h[y * size + xm]) * 1.4;
      const dy = (h[yp * size + x] - h[ym * size + x]) * 1.4;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const idx = (y * size + x) * 4;
      d[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

// -------------------------------------------------------------------------
// Build North Dual-Peak EPDM Ramp Geometry in Track Local Coords
// Local Three.js convention on beniArenaGroup (rotY = brot):
//   local X = +u (East), local Y = +z (Up), local Z = -v (South; -Z = North!)
// -------------------------------------------------------------------------
function buildNorthDualPeakRampGeometry() {
  const { rampUMin, rampUMax, rampV, rampTopHalfW, rampBotHalfW } = BENI_CIRCUIT_CONSTS;
  const zBase = 0.041;
  const steps = 56;
  const zCenter = -rampV; // local Z = -v

  const pos = [];
  const uvs = [];
  const indices = [];

  const rings = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = rampUMin + (rampUMax - rampUMin) * t;
    const zTop = Math.max(zBase + 0.004, beniNorthRampZ(u));
    // 4 vertices per cross-section: South-Bot, South-Top, North-Top, North-Bot
    const baseIdx = pos.length / 3;
    const zSB = zCenter + rampBotHalfW;
    const zST = zCenter + rampTopHalfW;
    const zNT = zCenter - rampTopHalfW;
    const zNB = zCenter - rampBotHalfW;

    pos.push(
      u, zBase, zSB,
      u, zTop,  zST,
      u, zTop,  zNT,
      u, zBase, zNB,
    );
    uvs.push(t, 0.0, t, 0.14, t, 0.86, t, 1.0);
    rings.push(baseIdx);
  }

  const pushQuad = (a, b, c, d) => { indices.push(a, b, c, a, c, d); };
  for (let i = 0; i < steps; i++) {
    const r0 = rings[i], r1 = rings[i + 1];
    // Top surface (normal +Y): r0[1](ST) -> r1[1](ST) -> r1[2](NT) -> r0[2](NT)
    pushQuad(r0 + 1, r1 + 1, r1 + 2, r0 + 2);
    // South shoulder (normal +Z/+Y): r0[0](SB) -> r1[0](SB) -> r1[1](ST) -> r0[1](ST)
    pushQuad(r0 + 0, r1 + 0, r1 + 1, r0 + 1);
    // North shoulder (normal -Z/+Y): r0[2](NT) -> r1[2](NT) -> r1[3](NB) -> r0[3](NB)
    pushQuad(r0 + 2, r1 + 2, r1 + 3, r0 + 3);
  }
  // End caps
  const rf = rings[0], rl = rings[steps];
  pushQuad(rf + 0, rf + 1, rf + 2, rf + 3);
  pushQuad(rl + 3, rl + 2, rl + 1, rl + 0);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Subtle glowing orange side trim strips hugging the top edges of the North ramp
function buildRampEdgeRibbon(sideSign) {
  const { rampUMin, rampUMax, rampV, rampTopHalfW } = BENI_CIRCUIT_CONSTS;
  const steps = 48;
  const zCenter = -rampV + sideSign * (rampTopHalfW - 0.022);
  const halfRibbon = 0.012;
  const pos = [], indices = [];
  for (let i = 0; i <= steps; i++) {
    const u = rampUMin + (rampUMax - rampUMin) * (i / steps);
    const y = beniNorthRampZ(u) + 0.003;
    pos.push(u, y, zCenter + halfRibbon, u, y, zCenter - halfRibbon);
  }
  for (let i = 0; i < steps; i++) {
    const a = i * 2, b = a + 2, c = a + 3, d = a + 1;
    indices.push(a, b, c, a, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// -------------------------------------------------------------------------
// Arc-Length Parameterized Closed O-Loop Path (exact match with mat graphics)
// -------------------------------------------------------------------------
function buildClosedLoopLUT() {
  const waypoints = [
    [-1.72, -0.58],
    [-1.34, -0.78],
    [-0.95, -0.84], // Weave South of Tennis (-0.95, -0.36)
    [-0.48, -0.46],
    [0.00,  -0.10], // Weave North of Soccer (0.00, -0.62)
    [0.48,  -0.46],
    [0.95,  -0.86], // Weave South of Basketball (+0.95, -0.36)
    [1.62,  -0.72],
    [2.04,  -0.16], // East 180° hairpin apex
    [2.04,   0.36],
    [1.68,   0.72], // Align into North dual-peak ramp
    [1.15,   0.72],
    [0.52,   0.72], // Peak 1
    [0.06,   0.72], // Valley
    [-0.36,  0.72], // Peak 2
    [-0.88,  0.72], // Downhill exit
    [-1.28,  0.72], // Push soccer ball & release
    [-1.50,  0.36], // Generous SW curve clear of goal post (-1.92, +0.29)
    [-1.78, -0.10],
  ];

  const raw = [];
  const n = waypoints.length;
  const sub = 28;
  for (let i = 0; i < n; i++) {
    const p0 = waypoints[(i - 1 + n) % n];
    const p1 = waypoints[i];
    const p2 = waypoints[(i + 1) % n];
    const p3 = waypoints[(i + 2) % n];
    for (let s = 0; s < sub; s++) {
      const t = s / sub;
      const t2 = t * t, t3 = t2 * t;
      const u = 0.5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
      const v = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
      raw.push({ u, v, z: beniCircuitSurfaceZ(u, v) });
    }
  }

  // Compute cumulative 3D arc length (with subtle speed modulation weight: slower in tight hairpin/climb, brisk in slalom/downhill)
  const cum = [0];
  let total = 0;
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1], b = raw[i % raw.length];
    const ds = Math.hypot(b.u - a.u, b.v - a.v, (b.z - a.z) * 1.45);
    total += ds;
    cum.push(total);
  }

  // Locate exact normalized arc positions for soccer push contact (u ≈ -1.00 on North lane) and release (u ≈ -1.30 on North lane)
  let sContact = 0.78, sRelease = 0.81;
  let bestC = 99, bestR = 99;
  for (let i = 0; i < raw.length; i++) {
    const p = raw[i];
    if (p.v > 0.55) {
      const dC = Math.abs(p.u - (-1.00));
      if (dC < bestC) { bestC = dC; sContact = cum[i] / total; }
      const dR = Math.abs(p.u - (-1.30));
      if (dR < bestR) { bestR = dR; sRelease = cum[i] / total; }
    }
  }

  return { raw, cum, total, sContact, sRelease };
}

function sampleLoopAtFrac(lut, frac) {
  const f = ((frac % 1) + 1) % 1;
  const target = f * lut.total;
  let lo = 0, hi = lut.raw.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (lut.cum[mid + 1] < target) lo = mid + 1;
    else hi = mid;
  }
  const a = lut.raw[lo];
  const b = lut.raw[(lo + 1) % lut.raw.length];
  const seg = Math.max(1e-5, lut.cum[lo + 1] - lut.cum[lo]);
  const t = (target - lut.cum[lo]) / seg;
  const u = a.u + (b.u - a.u) * t;
  const v = a.v + (b.v - a.v) * t;
  const z = beniCircuitSurfaceZ(u, v);

  // Smooth tangent via symmetric +/-0.008 arc lookahead for zero jitter
  const fPrev = ((f - 0.008) + 1) % 1;
  const fNext = (f + 0.008) % 1;
  const getPt = (ff) => {
    const tg = ff * lut.total;
    let l = 0, h = lut.raw.length - 1;
    while (l < h) { const m = (l + h) >> 1; if (lut.cum[m + 1] < tg) l = m + 1; else h = m; }
    const p0 = lut.raw[l], p1 = lut.raw[(l + 1) % lut.raw.length];
    const sg = Math.max(1e-5, lut.cum[l + 1] - lut.cum[l]);
    const tt = (tg - lut.cum[l]) / sg;
    const uu = p0.u + (p1.u - p0.u) * tt;
    const vv = p0.v + (p1.v - p0.v) * tt;
    return { u: uu, v: vv, z: beniCircuitSurfaceZ(uu, vv) };
  };
  const pPrev = getPt(fPrev), pNext = getPt(fNext);
  const du = pNext.u - pPrev.u;
  const dv = pNext.v - pPrev.v;
  const dz = pNext.z - pPrev.z;
  const horiz = Math.max(1e-4, Math.hypot(du, dv));
  const headingLocal = Math.atan2(dv, du); // 0=+u(East), +pi/2=+v(North), pi=-u(West), -pi/2=-v(South)
  const slope = dz / horiz;
  return { u, v, z, headingLocal, slope };
}

// -------------------------------------------------------------------------
// Main Arena Builder + Per-Frame Controller
// -------------------------------------------------------------------------
export function createBeniSportsCircuit({ parentGroup, pose, envMap, aoTexture, beniGroundList }) {
  const { cx, cy, rot } = pose;
  const arenaGroup = new THREE.Group();
  arenaGroup.name = 'SM_Beni_SportsCircuit_Root';
  arenaGroup.position.set(cx, 0, -cy);
  arenaGroup.rotation.y = rot;
  parentGroup.add(arenaGroup);

  const epdmNormal = makeEpdmGranuleNormal(256, 6, 2.6);
  const soccerTex = makeSoccerBallTexture();
  const tennisTex = makeTennisBallTexture();
  const basketTex = makeBasketballTexture();
  const netTex = makeNetAlphaTexture();

  // 1) North Dual-Peak EPDM Rubber Ramp
  const rampMat = new THREE.MeshStandardMaterial({
    name: 'M_Beni_NorthRamp_EPDM',
    color: 0x1d2026,
    roughness: 0.86,
    metalness: 0.0,
    normalMap: epdmNormal,
    normalScale: new THREE.Vector2(0.26, 0.26),
    envMap: envMap || null,
    envMapIntensity: 0.55,
  });
  const rampMesh = new THREE.Mesh(buildNorthDualPeakRampGeometry(), rampMat);
  rampMesh.name = 'SM_Beni_NorthDualRamp';
  rampMesh.castShadow = true;
  rampMesh.receiveShadow = true;
  arenaGroup.add(rampMesh);
  if (beniGroundList) beniGroundList.push(rampMesh);

  // Subtle safety orange top-edge ribbons along ramp
  const trimMat = new THREE.MeshStandardMaterial({
    name: 'M_Beni_RampEdgeOrange',
    color: 0xff7620,
    emissive: 0xff5a10,
    emissiveIntensity: 0.35,
    roughness: 0.44,
    metalness: 0.08,
  });
  for (const s of [-1, 1]) {
    const ribbon = new THREE.Mesh(buildRampEdgeRibbon(s), trimMat);
    ribbon.name = s < 0 ? 'SM_Beni_RampEdge_N' : 'SM_Beni_RampEdge_S';
    arenaGroup.add(ribbon);
  }

  // 2) Three Slalom Sports Balls on South Lane (Tennis Ø18cm, Soccer Ø22cm, Basketball Ø24.6cm)
  const baseRingMat = new THREE.MeshStandardMaterial({
    name: 'M_Beni_BallBaseRing',
    color: 0x181c22,
    roughness: 0.62,
    metalness: 0.14,
    envMap: envMap || null,
  });
  const aoDiscGeo = new THREE.PlaneGeometry(1, 1);
  const aoDiscMat = aoTexture ? new THREE.MeshBasicMaterial({
    map: aoTexture, transparent: true, opacity: 0.68, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
  }) : null;

  const ballMats = {
    tennis: new THREE.MeshStandardMaterial({
      name: 'M_Beni_Ball_Tennis',
      map: tennisTex,
      roughness: 0.88,
      metalness: 0.0,
      bumpMap: epdmNormal,
      bumpScale: 0.004,
      envMap: envMap || null,
      envMapIntensity: 0.65,
    }),
    soccer: new THREE.MeshStandardMaterial({
      name: 'M_Beni_Ball_Soccer',
      map: soccerTex,
      roughness: 0.38,
      metalness: 0.02,
      envMap: envMap || null,
      envMapIntensity: 0.95,
    }),
    basket: new THREE.MeshStandardMaterial({
      name: 'M_Beni_Ball_Basketball',
      map: basketTex,
      roughness: 0.56,
      metalness: 0.0,
      bumpMap: epdmNormal,
      bumpScale: 0.005,
      envMap: envMap || null,
      envMapIntensity: 0.72,
    }),
  };

  for (const ob of BENI_CIRCUIT_CONSTS.obstacles) {
    const lx = ob.u, lz = -ob.v;
    // Chamfered anti-roll silicone ring cradle
    const ringGeo = new THREE.CylinderGeometry(ob.ringR * 0.88, ob.ringR * 1.06, ob.ringH, 28, 1, false);
    const ring = new THREE.Mesh(ringGeo, baseRingMat);
    ring.name = `SM_Beni_BallBase_${ob.key}`;
    ring.position.set(lx, BENI_CIRCUIT_CONSTS.matTopZ + ob.ringH * 0.5 - 0.002, lz);
    ring.castShadow = true;
    ring.receiveShadow = true;
    arenaGroup.add(ring);

    // Subtle colored top collar ring matching ball accent
    const collarGeo = new THREE.TorusGeometry(ob.ringR * 0.90, 0.0055, 10, 28);
    const collarMat = new THREE.MeshStandardMaterial({
      color: ob.accent, emissive: ob.accent, emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.1,
    });
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(lx, BENI_CIRCUIT_CONSTS.matTopZ + ob.ringH - 0.001, lz);
    arenaGroup.add(collar);

    // Sculpted high-detail sports ball seated snugly in cradle
    const ballGeo = new THREE.SphereGeometry(ob.radius, 36, 24);
    const ball = new THREE.Mesh(ballGeo, ballMats[ob.key]);
    ball.name = `SM_Beni_ObstacleBall_${ob.key}`;
    // Sit slightly nested (~1.2cm) into top of cradle ring
    ball.position.set(lx, BENI_CIRCUIT_CONSTS.matTopZ + ob.ringH - 0.010 + ob.radius, lz);
    ball.rotation.set(0.32, ob.key === 'tennis' ? 0.85 : (ob.key === 'basket' ? -0.6 : 0.4), 0.18);
    ball.castShadow = true;
    ball.receiveShadow = true;
    arenaGroup.add(ball);

    if (aoDiscMat) {
      const ao = new THREE.Mesh(aoDiscGeo, aoDiscMat);
      ao.rotation.x = -Math.PI * 0.5;
      ao.position.set(lx, BENI_CIRCUIT_CONSTS.matTopZ + 0.003, lz);
      const s = ob.radius * 3.1;
      ao.scale.set(s, s, 1);
      arenaGroup.add(ao);
    }
  }

  // 3) Northwest Mini Sports Goal (u in [-2.36, -1.92], v = +0.72, facing East +u)
  const { goalUMin, goalUMax, goalV, goalWidth, goalHeight, matTopZ } = BENI_CIRCUIT_CONSTS;
  const gZ = -goalV;
  const gHalfW = goalWidth * 0.5;
  const gDepth = goalUMax - goalUMin;
  const postR = 0.017;

  const frameMat = new THREE.MeshStandardMaterial({
    name: 'M_Beni_GoalFrame',
    color: 0x1c2028,
    roughness: 0.30,
    metalness: 0.82,
    envMap: envMap || null,
    envMapIntensity: 1.15,
  });
  const goldCollarMat = new THREE.MeshStandardMaterial({
    name: 'M_Beni_GoalGoldAccent',
    color: 0xd8b16a,
    roughness: 0.26,
    metalness: 0.90,
    envMap: envMap || null,
    envMapIntensity: 1.2,
  });

  const addTube = (p1, p2, r, mat, name) => {
    const v1 = new THREE.Vector3(...p1), v2 = new THREE.Vector3(...p2);
    const len = v1.distanceTo(v2);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), mat);
    mesh.name = name;
    mesh.position.copy(v1).add(v2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v2.clone().sub(v1).normalize());
    mesh.castShadow = true;
    arenaGroup.add(mesh);
    return mesh;
  };

  const yBot = matTopZ;
  const yTop = matTopZ + goalHeight;
  const yBackTop = matTopZ + goalHeight * 0.84;

  // Front goal posts (at u = goalUMax, z = gZ ± gHalfW)
  addTube([goalUMax, yBot, gZ - gHalfW], [goalUMax, yTop, gZ - gHalfW], postR, frameMat, 'SM_Beni_GoalPost_N');
  addTube([goalUMax, yBot, gZ + gHalfW], [goalUMax, yTop, gZ + gHalfW], postR, frameMat, 'SM_Beni_GoalPost_S');
  // Front crossbar
  addTube([goalUMax, yTop, gZ - gHalfW - postR * 0.5], [goalUMax, yTop, gZ + gHalfW + postR * 0.5], postR, frameMat, 'SM_Beni_GoalCrossbar');
  // Gold corner joints
  for (const sz of [-1, 1]) {
    const joint = new THREE.Mesh(new THREE.SphereGeometry(postR * 1.28, 14, 12), goldCollarMat);
    joint.position.set(goalUMax, yTop, gZ + sz * gHalfW);
    arenaGroup.add(joint);
  }
  // Slanted rear top & base supports
  addTube([goalUMax, yTop, gZ - gHalfW], [goalUMin, yBackTop, gZ - gHalfW], postR * 0.82, frameMat, 'SM_Beni_GoalTopRail_N');
  addTube([goalUMax, yTop, gZ + gHalfW], [goalUMin, yBackTop, gZ + gHalfW], postR * 0.82, frameMat, 'SM_Beni_GoalTopRail_S');
  addTube([goalUMin, yBot + 0.01, gZ - gHalfW], [goalUMin, yBackTop, gZ - gHalfW], postR * 0.82, frameMat, 'SM_Beni_GoalBackPost_N');
  addTube([goalUMin, yBot + 0.01, gZ + gHalfW], [goalUMin, yBackTop, gZ + gHalfW], postR * 0.82, frameMat, 'SM_Beni_GoalBackPost_S');
  addTube([goalUMin, yBackTop, gZ - gHalfW], [goalUMin, yBackTop, gZ + gHalfW], postR * 0.82, frameMat, 'SM_Beni_GoalBackTopBar');
  addTube([goalUMin, yBot + 0.012, gZ - gHalfW], [goalUMin, yBot + 0.012, gZ + gHalfW], postR * 0.85, frameMat, 'SM_Beni_GoalBackBotBar');
  addTube([goalUMax, yBot + 0.012, gZ - gHalfW], [goalUMin, yBot + 0.012, gZ - gHalfW], postR * 0.85, frameMat, 'SM_Beni_GoalSideBot_N');
  addTube([goalUMax, yBot + 0.012, gZ + gHalfW], [goalUMin, yBot + 0.012, gZ + gHalfW], postR * 0.85, frameMat, 'SM_Beni_GoalSideBot_S');

  // Top crossbar GOAL celebration LED bar (standby amber -> bright green/lime flash on goal!)
  const goalLedMat = new THREE.MeshStandardMaterial({
    name: 'M_Beni_GoalLedBar',
    color: 0xffa83c,
    emissive: 0xff8828,
    emissiveIntensity: 1.5,
    roughness: 0.20,
    metalness: 0.05,
    toneMapped: false,
  });
  const goalLedBar = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, goalWidth - 0.06), goalLedMat);
  goalLedBar.name = 'SM_Beni_GoalLedBar';
  goalLedBar.position.set(goalUMax + 0.014, yTop + 0.006, gZ);
  arenaGroup.add(goalLedBar);

  // Translucent white diamond nylon net (back net subdivided for realistic impact ripple!)
  const makeNetMat = (repX, repY) => {
    const t = netTex.clone();
    t.needsUpdate = true;
    t.repeat.set(repX, repY);
    return new THREE.MeshBasicMaterial({
      name: 'M_Beni_GoalNet',
      map: t,
      color: 0xf4f8ff,
      transparent: true,
      opacity: 0.88,
      alphaTest: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  };
  const backNetGeo = new THREE.PlaneGeometry(goalWidth, goalHeight * 0.84, 12, 8);
  const backNetRest = new Float32Array(backNetGeo.attributes.position.array);
  const backNet = new THREE.Mesh(backNetGeo, makeNetMat(4.2, 2.6));
  backNet.name = 'SM_Beni_GoalNet_Back';
  backNet.rotation.y = Math.PI * 0.5;
  backNet.position.set(goalUMin + 0.01, yBot + goalHeight * 0.42, gZ);
  arenaGroup.add(backNet);

  const topNet = new THREE.Mesh(new THREE.PlaneGeometry(gDepth, goalWidth), makeNetMat(2.2, 4.2));
  topNet.rotation.x = Math.PI * 0.5;
  topNet.rotation.y = -Math.atan2(goalHeight * 0.16, gDepth);
  topNet.position.set((goalUMin + goalUMax) * 0.5, (yTop + yBackTop) * 0.5, gZ);
  arenaGroup.add(topNet);

  for (const sz of [-1, 1]) {
    const sideNet = new THREE.Mesh(new THREE.PlaneGeometry(gDepth, goalHeight * 0.90), makeNetMat(2.2, 2.8));
    sideNet.position.set((goalUMin + goalUMax) * 0.5, yBot + goalHeight * 0.45, gZ + sz * gHalfW);
    arenaGroup.add(sideNet);
  }

  // 4) Interactive Rolling Goal Soccer Ball (Size-5 Ø22cm) + Ground Shadow
  const goalBall = new THREE.Mesh(new THREE.SphereGeometry(BENI_CIRCUIT_CONSTS.ballR, 36, 24), ballMats.soccer);
  goalBall.name = 'SM_Beni_GoalSoccerBall';
  goalBall.position.set(BENI_CIRCUIT_CONSTS.teeU, matTopZ + BENI_CIRCUIT_CONSTS.ballR, -BENI_CIRCUIT_CONSTS.teeV);
  goalBall.castShadow = true;
  goalBall.receiveShadow = true;
  arenaGroup.add(goalBall);

  let goalBallShadow = null;
  if (aoDiscMat) {
    goalBallShadow = new THREE.Mesh(aoDiscGeo, aoDiscMat);
    goalBallShadow.rotation.x = -Math.PI * 0.5;
    goalBallShadow.position.set(BENI_CIRCUIT_CONSTS.teeU, matTopZ + 0.003, -BENI_CIRCUIT_CONSTS.teeV);
    const s = BENI_CIRCUIT_CONSTS.ballR * 3.1;
    goalBallShadow.scale.set(s, s, 1);
    arenaGroup.add(goalBallShadow);
  }

  // Precompute arc-length LUT
  const lut = buildClosedLoopLUT();

  // Animation reusable temps
  const UP_AXIS = new THREE.Vector3(0, 1, 0);
  const tmpDir = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  const tmpYawQ = new THREE.Quaternion();
  const tmpPitchQ = new THREE.Quaternion();
  const colStandby = new THREE.Color(0xff8828);
  const colGoal = new THREE.Color(0x52ff44);
  const colCur = new THREE.Color();
  const cosR = Math.cos(rot), sinR = Math.sin(rot);

  let prevBallU = BENI_CIRCUIT_CONSTS.teeU;
  let ballSpinZ = 0;

  function update(beniState, elapsed, spatialScale = 1) {
    if (!beniState || !beniState.pivot) return rot;
    const period = BENI_CIRCUIT_CONSTS.loopPeriod;
    const frac = ((elapsed % period) + period) % period / period;

    // 1) Update Beni rover along closed O-loop
    const pt = sampleLoopAtFrac(lut, frac);
    const wx = cx + pt.u * cosR - pt.v * sinR;
    const wy = cy + pt.u * sinR + pt.v * cosR;
    const wz = pt.z + (beniState.zBias ?? 0);

    beniState.pivot.position.set(wx * spatialScale, wz * spatialScale, -wy * spatialScale);
    beniState.pivot.scale.setScalar(spatialScale);

    // Three.js +Y rotation is CCW in Blender (u, v) plane!
    // Robot local forward (+X) already sits at world angle `rot` when quaternion is identity.
    const localYaw = pt.headingLocal + (beniState.baseYawOffset ?? 0);
    tmpYawQ.setFromAxisAngle(UP_AXIS, localYaw);

    const worldHeading = rot + pt.headingLocal;
    tmpDir.set(Math.cos(worldHeading), 0, -Math.sin(worldHeading)).normalize();
    tmpRight.crossVectors(tmpDir, UP_AXIS).normalize();
    const pitchRad = Math.atan(pt.slope);
    tmpPitchQ.setFromAxisAngle(tmpRight, pitchRad);

    beniState.pivot.quaternion.copy(tmpPitchQ).multiply(tmpYawQ);

    // 2) Update interactive Goal Soccer Ball + Net Ripple + GOAL LED Celebration!
    const { teeU, teeV, ballR, goalUMin } = BENI_CIRCUIT_CONSTS;
    const sContact = lut.sContact; // ~0.78 when Beni reaches u=-1.00 on North lane
    const sRelease = lut.sRelease; // ~0.81 when Beni pushes to u=-1.30 and curves SW
    const sNetHit = (sRelease + 0.048) % 1;
    const sRebound = (sNetHit + 0.026) % 1;
    const sResetStart = 0.02; // Smoothly roll ball back to tee right as new lap begins so ball is ready on tee!
    const sResetEnd = 0.09;

    const netTargetU = goalUMin + ballR + 0.03; // -2.22m (touches back net!)
    const restInGoalU = goalUMin + ballR + 0.16; // -2.09m (soft rebound settle inside net)

    // Helper: circular progress after an anchor phase
    const after = (a) => ((frac - a) + 1) % 1;
    const dContact = after(sContact);
    const durPush = after(sContact) <= 0.5 ? ((sRelease - sContact + 1) % 1) : 0.03;
    const durRoll = 0.048;
    const durReb = 0.026;
    const durHoldGoal = ((sResetStart - sRebound + 1) % 1);
    const durReset = sResetEnd - sResetStart;

    let ballU = teeU;
    let ballZOff = 0;
    let goalFlash = 0;
    let netWave = 0;

    if (dContact < durPush) {
      // Phase A: Physically pushed right ahead of Beni's front bumper!
      const t = dContact / Math.max(1e-4, durPush);
      ballU = teeU + (-1.56 - teeU) * t;
    } else if (dContact < durPush + durRoll) {
      // Phase B: Free roll impulse into net!
      const t = (dContact - durPush) / durRoll;
      const easeOut = 1 - Math.pow(1 - t, 1.85);
      ballU = -1.56 + (netTargetU - (-1.56)) * easeOut;
      if (ballU < BENI_CIRCUIT_CONSTS.goalUMax) goalFlash = 0.85;
    } else if (dContact < durPush + durRoll + durReb) {
      // Phase C: Hits back net, soft elastic rebound + net ripple + bright GOAL flash!
      const t = (dContact - durPush - durRoll) / durReb;
      const ease = Math.sin(t * Math.PI * 0.5);
      ballU = netTargetU + (restInGoalU - netTargetU) * ease;
      ballZOff = Math.sin(t * Math.PI) * 0.022;
      goalFlash = 1.0;
      netWave = Math.sin(t * Math.PI * 2.5) * Math.exp(-t * 2.2);
    } else if (dContact < durPush + durRoll + durReb + durHoldGoal) {
      // Phase D: Settled inside goal; GOAL LED celebrates for first ~2.2s then smoothly returns to standby
      const tHold = (dContact - durPush - durRoll - durReb) * period;
      ballU = restInGoalU;
      if (tHold < 2.2) {
        goalFlash = (0.65 + 0.35 * Math.sin(tHold * 12.0)) * Math.max(0, 1 - Math.max(0, tHold - 1.5) / 0.7);
      }
      if (tHold < 0.7) {
        netWave = Math.sin((tHold + 0.35) * 14.0) * Math.exp(-(tHold + 0.35) * 4.2) * 0.45;
      }
    } else if (dContact < durPush + durRoll + durReb + durHoldGoal + durReset) {
      // Phase E: Smooth auto-return roll from goal back to tee ring while Beni weaves South lane
      const t = (dContact - durPush - durRoll - durReb - durHoldGoal) / durReset;
      const s = t * t * (3 - 2 * t);
      ballU = restInGoalU + (teeU - restInGoalU) * s;
    } else {
      ballU = teeU;
    }

    // Realistic rolling spin from actual linear displacement Δu
    const duBall = ballU - prevBallU;
    prevBallU = ballU;
    if (Math.abs(duBall) < 0.5) {
      // Moving -u (West) rolls counter-clockwise around +Z axle
      ballSpinZ -= duBall / ballR;
    }
    goalBall.position.set(ballU, matTopZ + ballR + ballZOff, -teeV);
    goalBall.rotation.set(0.15, 0.25, ballSpinZ);
    if (goalBallShadow) {
      goalBallShadow.position.set(ballU, matTopZ + 0.003, -teeV);
      const sc = ballR * 3.1 * (1 - ballZOff * 2.5);
      goalBallShadow.scale.set(sc, sc, 1);
    }

    // Update GOAL LED bar color & pulse intensity
    colCur.copy(colStandby).lerp(colGoal, Math.min(1, goalFlash));
    goalLedMat.color.copy(colCur);
    goalLedMat.emissive.copy(colCur);
    goalLedMat.emissiveIntensity = 1.4 + goalFlash * 3.2;

    // Subtle back-net bulge wave on goal impact
    if (Math.abs(netWave) > 0.002 || backNet.userData.wasRippled) {
      const attr = backNetGeo.attributes.position;
      const arr = attr.array;
      const active = Math.abs(netWave) > 0.002;
      for (let i = 0; i < arr.length; i += 3) {
        const rx = backNetRest[i], ry = backNetRest[i + 1], rz = backNetRest[i + 2];
        if (active) {
          const cxN = rx / (goalWidth * 0.5);
          const cyN = ry / (goalHeight * 0.42);
          const falloff = Math.max(0, 1 - (cxN * cxN * 0.85 + cyN * cyN * 0.85));
          arr[i + 2] = rz - falloff * falloff * 0.095 * Math.abs(netWave);
        } else {
          arr[i + 2] = rz;
        }
      }
      attr.needsUpdate = true;
      backNet.userData.wasRippled = active;
    }

    return worldHeading;
  }

  return { arenaGroup, rampMesh, goalBall, lut, update };
}
