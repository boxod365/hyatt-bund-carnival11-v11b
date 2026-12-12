import * as THREE from 'three';
import { refineBeni } from './characters_CX.js?v=v11b-20261213u';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// =========================================================================
// BENI STRAIGHT-LANE + BALL-DIVIDER + GENTLE-RAMP SPORTS CIRCUIT (4.90m x 2.50m)
// South outer lane (v = -0.68): Ruler-straight speedway from START (left -> right)
// Center spine (v = 0.00): 6-ball lined-up sports divider strip (Tennis/Soccer/Basketball x2)
// East turn (u_apex = +2.10): Smooth 180° U-turn wrapping right around the last basketball
// North inner lane (v = +0.76): Gentle 16.5cm arch ramp (max 13.0° slope) -> uphill & downhill
// NW finish: Downhill push soccer ball into mini goal (net ripple + emerald GOAL LED)
// West return: Smooth zero-collision return curve back to START (15.0s seamless loop)
// =========================================================================

export const BENI_CIRCUIT_CONSTS = {
  matTopZ: 0.045,
  southV: -0.68,
  rampV: 0.76,
  rampUMin: -0.86,
  rampUMax: 1.38,
  rampPeakH: 0.165, // Gentle 16.5cm arch over 2.24m span -> max slope 13.0°!
  rampTopHalfW: 0.35,
  rampBotHalfW: 0.39,
  westStraightU: -1.18,
  westEllipA: 0.46,
  eastCenterU: 1.38,
  goalUMin: -2.38,
  goalUMax: -1.96,
  goalV: 0.76,
  goalWidth: 0.76,
  goalHeight: 0.54,
  teeU: -1.21,
  teeV: 0.76,
  ballR: 0.11,
  // Tangency of the 110 mm ball and rounded front lower edge of Robot_01,
  // measured from the runtime wheel pivot, not from the camera lens.
  pushCenterGap: 0.277,
  loopPeriod: 15.0,
  dividerV: 0.00,
  dividerRailUMin: -1.09,
  dividerRailUMax: 1.49,
  // 6 iconic sports balls lined up neatly in a single middle row acting as lane divider
  obstacles: [
    { id: '01', key: 'tennis', u: -0.94, v: 0.00, radius: 0.090, ringR: 0.098, ringH: 0.028, accent: 0xd4f018 },
    { id: '02', key: 'soccer', u: -0.49, v: 0.00, radius: 0.110, ringR: 0.116, ringH: 0.032, accent: 0xf4f8ff },
    { id: '03', key: 'basket', u: -0.04, v: 0.00, radius: 0.123, ringR: 0.128, ringH: 0.034, accent: 0xff7824 },
    { id: '04', key: 'tennis', u:  0.41, v: 0.00, radius: 0.090, ringR: 0.098, ringH: 0.028, accent: 0xd4f018 },
    { id: '05', key: 'soccer', u:  0.86, v: 0.00, radius: 0.110, ringR: 0.116, ringH: 0.032, accent: 0xf4f8ff },
    { id: '06', key: 'basket', u:  1.31, v: 0.00, radius: 0.123, ringR: 0.128, ringH: 0.034, accent: 0xff7824 },
  ],
};

// Analytical C1-flush gentle single-arch ramp height z(u) (max slope 13.0°)
export function beniNorthRampZ(u) {
  const { matTopZ, rampUMin, rampUMax, rampPeakH } = BENI_CIRCUIT_CONSTS;
  if (u <= rampUMin || u >= rampUMax) return matTopZ;
  const t = (u - rampUMin) / (rampUMax - rampUMin);
  const s = Math.sin(Math.PI * t);
  return matTopZ + rampPeakH * s * s;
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

  for (let y = 0; y < H; y++) {
    const phi = (y + 0.5) / H * Math.PI;
    const sinP = Math.sin(phi), cosP = Math.cos(phi);
    for (let x = 0; x < W; x++) {
      const theta = (x + 0.5) / W * Math.PI * 2;
      const nx = sinP * Math.cos(theta);
      const ny = cosP;
      const nz = sinP * Math.sin(theta);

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

      const pentScore = maxPent * 1.00;
      const hexScore = maxHex1 * 0.962;
      const diff = pentScore - hexScore;
      const hexSeam = Math.abs(maxHex1 - maxHex2);

      let r, g, b;
      if (diff > 0.009) {
        r = 24; g = 28; b = 36;
      } else if (diff > -0.009 || hexSeam < 0.018) {
        r = 126; g = 132; b = 142;
      } else {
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
  ctx.lineWidth = 3.2;
  const step = 32;
  for (let i = -S; i <= S * 2; i += step) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + S, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i, S); ctx.lineTo(i + S, 0); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  for (let y = 0; y <= S; y += step * 0.5) {
    for (let x = 0; x <= S; x += step * 0.5) {
      if ((Math.round(x / (step * 0.5)) + Math.round(y / (step * 0.5))) % 2 === 0) {
        ctx.beginPath(); ctx.arc(x, y, 2.3, 0, Math.PI * 2); ctx.fill();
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
// Build North Gentle Arch EPDM Ramp Geometry in Track Local Coords
// Local Three.js convention on beniArenaGroup (rotY = brot):
//   local X = +u (East), local Y = +z (Up), local Z = -v (South; -Z = North!)
// -------------------------------------------------------------------------
function buildNorthGentleArchRampGeometry() {
  const { rampUMin, rampUMax, rampV, rampTopHalfW, rampBotHalfW } = BENI_CIRCUIT_CONSTS;
  const zBase = 0.041;
  const steps = 64;
  const zCenter = -rampV; // local Z = -v

  const pos = [];
  const uvs = [];
  const indices = [];

  const rings = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = rampUMin + (rampUMax - rampUMin) * t;
    const zTop = Math.max(zBase + 0.004, beniNorthRampZ(u));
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
    pushQuad(r0 + 1, r1 + 1, r1 + 2, r0 + 2);
    pushQuad(r0 + 0, r1 + 0, r1 + 1, r0 + 1);
    pushQuad(r0 + 2, r1 + 2, r1 + 3, r0 + 3);
  }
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

// Subtle glowing orange side trim strips hugging the top edges of the North gentle ramp
function buildRampEdgeRibbon(sideSign) {
  const { rampUMin, rampUMax, rampV, rampTopHalfW } = BENI_CIRCUIT_CONSTS;
  const steps = 56;
  const zCenter = -rampV + sideSign * (rampTopHalfW - 0.020);
  const halfRibbon = 0.011;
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
// Analytic Stadium Closed-Loop LUT (Exact match with mat graphics!)
// 1) South outer straight: (westStraightU, southV) -> (eastCenterU, southV)
// 2) East 180° semicircle: center (eastCenterU, midV), radius halfSpan (wraps around last basketball!)
// 3) North inner straight: (eastCenterU, rampV) -> (westStraightU, rampV) (gentle ramp + soccer push!)
// 4) West smooth semi-ellipse: center (westStraightU, midV), semi-axes (westEllipA, halfSpan)
// -------------------------------------------------------------------------
function buildClosedLoopLUT() {
  const { southV, rampV, westStraightU, westEllipA, eastCenterU } = BENI_CIRCUIT_CONSTS;
  const midV = (southV + rampV) * 0.5;       // +0.04
  const halfSpan = (rampV - southV) * 0.5;   // 0.72

  const raw = [];
  const pushPt = (u, v) => raw.push({ u, v, z: beniCircuitSurfaceZ(u, v) });

  // Seg 1: South outer straightaway (left -> right)
  const nSouth = 128;
  for (let i = 0; i < nSouth; i++) {
    const t = i / nSouth;
    pushPt(westStraightU + (eastCenterU - westStraightU) * t, southV);
  }
  // Seg 2: East 180° semicircular hairpin around last basketball
  const nEast = 96;
  for (let i = 0; i < nEast; i++) {
    const ang = -Math.PI * 0.5 + Math.PI * (i / nEast);
    pushPt(eastCenterU + halfSpan * Math.cos(ang), midV + halfSpan * Math.sin(ang));
  }
  // Seg 3: North straight (uphill -> crest -> downhill -> soccer shot!)
  const nNorth = 128;
  for (let i = 0; i < nNorth; i++) {
    const t = i / nNorth;
    pushPt(eastCenterU + (westStraightU - eastCenterU) * t, rampV);
  }
  // Seg 4: West smooth semi-ellipse return (clear of goal south post & first tennis ball)
  const nWest = 96;
  for (let i = 0; i < nWest; i++) {
    const ang = Math.PI * 0.5 + Math.PI * (i / nWest);
    pushPt(westStraightU + westEllipA * Math.cos(ang), midV + halfSpan * Math.sin(ang));
  }

  // Cumulative 3D arc length (slight slope weighting so climbing feels natural and steady)
  const cum = [0];
  let total = 0;
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1], b = raw[i % raw.length];
    const ds = Math.hypot(b.u - a.u, b.v - a.v, (b.z - a.z) * 1.35);
    total += ds;
    cum.push(total);
  }

  // Contact begins between adjacent LUT samples. Interpolate it to avoid
  // spending the entire push 5 cm away from the actual body.
  const contactU = BENI_CIRCUIT_CONSTS.teeU + BENI_CIRCUIT_CONSTS.pushCenterGap;
  const firstNorth = nSouth + nEast;
  const releaseIndex = firstNorth + nNorth;
  const sRelease = cum[releaseIndex] / total;
  let i = firstNorth;
  while (i < releaseIndex - 1 && raw[i + 1].u > contactU) i++;
  const fraction = (raw[i].u - contactU) / (raw[i].u - raw[i + 1].u);
  const sContact = (cum[i] + fraction * (cum[i + 1] - cum[i])) / total;
  const distance = [0];
  for (let j = 0; j < raw.length; j++) {
    const a = raw[j], b = raw[(j + 1) % raw.length];
    distance.push(distance[j] + Math.hypot(b.u - a.u, b.v - a.v, b.z - a.z));
  }

  return { raw, cum, total, sContact, sRelease, distance };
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

  // Smooth tangent via symmetric +/-0.006 arc lookahead for silky steering & zero jitter
  const fPrev = ((f - 0.006) + 1) % 1;
  const fNext = (f + 0.006) % 1;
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
  const headingLocal = Math.atan2(dv, du);
  const slope = dz / horiz;
  const distance = lut.distance[lo] + t * (lut.distance[lo + 1] - lut.distance[lo]);
  return { u, v, z, headingLocal, slope, distance };
}

// The GLB keeps both tyres in a single material primitive. Rotate their
// vertices about the two local hubs without splitting the draw call. Read
// from rest pose every frame so arbitrary seeks and reverse scrubbing work.
function wheelDrive(pivot, lut) {
  refineBeni(pivot, THREE);
  const wheel = pivot.children.find(o => o.material?.name === 'M_Beni_TireRubber');
  if (!wheel) return () => {};
  const moving = pivot.children.filter(o => o === wheel || o.material?.name === 'M_Beni_HubAssembly').map(o => {
    const { position, normal } = o.geometry.attributes;
    position.setUsage(THREE.DynamicDrawUsage);
    normal.setUsage(THREE.DynamicDrawUsage);
    return { position, normal, start: position.clone(), n0: normal.clone() };
  });
  const length = lut.distance[lut.distance.length - 1];
  const angle0 = sampleLoopAtFrac(lut, 0).headingLocal;
  const hubY = 0.110, tread = Math.PI * 2 / (moving.length > 1 ? 8 : 16);
  return (pt, frac) => {
    const turn = pt.headingLocal - angle0 + (frac > 0.7 && pt.headingLocal < 0 ? 2 * Math.PI : 0);
    for (const side of [-1, 1]) {
      const d = side * 0.205;
      const angle = -(pt.distance + turn * d) / hubY;
      // Eight spokes share the repeat of every second tread lug. Spread
      // the sub-1/16-turn closure correction over the entire lap.
      const end = -(length + 2 * Math.PI * d) / hubY;
      const phase = angle + frac * (Math.round(end / tread) * tread - end);
      const c = Math.cos(phase), s = Math.sin(phase);
      for (const { position, normal, start, n0 } of moving) {
        for (let j = 0; j < position.count; j++) {
          if (side * start.getZ(j) < 0) continue;
          const x = start.getX(j), y = start.getY(j) - hubY;
          const nx = n0.getX(j), ny = n0.getY(j);
          position.setXY(j, x * c - y * s, y * c + x * s + hubY);
          normal.setXY(j, nx * c - ny * s, ny * c + nx * s);
        }
      }
    }
    for (const { position, normal } of moving) position.needsUpdate = normal.needsUpdate = true;
  };
}

// Only merge rigid items that share a material and shadow policy. Keep the
// six labelled balls and the animated goal geometry individually inspectable.
function batchRigid(group, name, pieces) {
  if (pieces.length < 2) return;
  const geo = mergeGeometries(pieces.map(o => {
    o.updateMatrix();
    return o.geometry.clone().applyMatrix4(o.matrix);
  }));
  if (!geo) return;
  const mesh = new THREE.Mesh(geo, pieces[0].material);
  mesh.name = 'SM_Beni_' + name;
  mesh.castShadow = pieces[0].castShadow;
  mesh.receiveShadow = pieces[0].receiveShadow;
  group.remove(...pieces);
  group.add(mesh);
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

  const epdmNormal = makeEpdmGranuleNormal(256, 3.2, 1.38);
  const soccerTex = makeSoccerBallTexture();
  const tennisTex = makeTennisBallTexture();
  const basketTex = makeBasketballTexture();
  const netTex = makeNetAlphaTexture();

  // 1) North Gentle Arch EPDM Rubber Ramp (16.5cm peak, 13.0° max slope)
  const rampMat = new THREE.MeshStandardMaterial({
    name: 'M_Beni_NorthRamp_EPDM',
    color: 0x252b35,
    roughness: 0.81,
    metalness: 0.0,
    normalMap: epdmNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    envMap: envMap || null,
    envMapIntensity: 0.55,
  });
  const rampMesh = new THREE.Mesh(buildNorthGentleArchRampGeometry(), rampMat);
  rampMesh.name = 'SM_Beni_NorthGentleRamp';
  rampMesh.castShadow = true;
  rampMesh.receiveShadow = true;
  arenaGroup.add(rampMesh);
  if (beniGroundList) beniGroundList.push(rampMesh);

  // Subtle safety orange top-edge ribbons hugging the gentle arch ramp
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

  // 2) Middle Sports-Ball Divider Strip (Low EPDM rail + 6 balls lined up in a straight row!)
  const { dividerV, dividerRailUMin, dividerRailUMax, matTopZ } = BENI_CIRCUIT_CONSTS;
  const railLen = dividerRailUMax - dividerRailUMin;
  const railMidU = (dividerRailUMin + dividerRailUMax) * 0.5;
  const railH = 0.016;
  const railMat = new THREE.MeshStandardMaterial({
    name: 'M_Beni_DividerRail',
    color: 0x171b22,
    roughness: 0.68,
    metalness: 0.18,
    envMap: envMap || null,
    envMapIntensity: 0.65,
  });
  const dividerRail = new THREE.Mesh(new THREE.BoxGeometry(railLen, railH, 0.135), railMat);
  dividerRail.name = 'SM_Beni_DividerRail';
  dividerRail.position.set(railMidU, matTopZ + railH * 0.5 - 0.001, -dividerV);
  dividerRail.castShadow = true;
  dividerRail.receiveShadow = true;
  arenaGroup.add(dividerRail);

  // Rounded orange-accent end caps on the divider rail so it reads as an architectural lane separator
  const endCapGeo = new THREE.CylinderGeometry(0.068, 0.072, railH, 20);
  const endCapMat = new THREE.MeshStandardMaterial({
    name: 'M_Beni_DividerRailCap',
    color: 0xff7a24,
    emissive: 0xff5a10,
    emissiveIntensity: 0.28,
    roughness: 0.38,
    metalness: 0.16,
  });
  for (const [tag, eu] of [['W', dividerRailUMin], ['E', dividerRailUMax]]) {
    const cap = new THREE.Mesh(endCapGeo, endCapMat);
    cap.name = `SM_Beni_DividerCap_${tag}`;
    cap.position.set(eu, matTopZ + railH * 0.5, -dividerV);
    arenaGroup.add(cap);
  }

  const baseRingMat = new THREE.MeshStandardMaterial({
    name: 'M_Beni_BallBaseRing',
    color: 0x181c22,
    roughness: 0.62,
    metalness: 0.14,
    envMap: envMap || null,
  });
  const aoDiscGeo = new THREE.PlaneGeometry(1, 1);
  const aoDiscMat = aoTexture ? new THREE.MeshBasicMaterial({
    map: aoTexture, transparent: true, opacity: 0.66, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
  }) : null;

  const ballMats = {
    tennis: new THREE.MeshStandardMaterial({
      name: 'M_Beni_Ball_Tennis',
      map: tennisTex,
      roughness: 0.88,
      metalness: 0.0,
      bumpMap: tennisTex,
      bumpScale: 0.0012,
      envMap: envMap || null,
      envMapIntensity: 0.65,
    }),
    soccer: new THREE.MeshStandardMaterial({
      name: 'M_Beni_Ball_Soccer',
      map: soccerTex,
      roughness: 0.46,
      metalness: 0.0,
      bumpMap: soccerTex,
      bumpScale: 0.0007,
      envMap: envMap || null,
      envMapIntensity: 0.95,
    }),
    basket: new THREE.MeshStandardMaterial({
      name: 'M_Beni_Ball_Basketball',
      map: basketTex,
      roughness: 0.56,
      metalness: 0.0,
      bumpMap: basketTex,
      bumpScale: 0.0016,
      envMap: envMap || null,
      envMapIntensity: 0.72,
    }),
  };

  const collarMats = {
    tennis: new THREE.MeshStandardMaterial({ color: 0xd4f018, emissive: 0xd4f018, emissiveIntensity: 0.34, roughness: 0.35, metalness: 0.1 }),
    soccer: new THREE.MeshStandardMaterial({ color: 0xf4f8ff, emissive: 0xc8deff, emissiveIntensity: 0.28, roughness: 0.35, metalness: 0.1 }),
    basket: new THREE.MeshStandardMaterial({ color: 0xff7824, emissive: 0xff7824, emissiveIntensity: 0.36, roughness: 0.35, metalness: 0.1 }),
  };

  for (let idx = 0; idx < BENI_CIRCUIT_CONSTS.obstacles.length; idx++) {
    const ob = BENI_CIRCUIT_CONSTS.obstacles[idx];
    const lx = ob.u, lz = -ob.v;
    const baseY = matTopZ + railH * 0.45;

    // Chamfered anti-roll silicone ring cradle mounted along the middle divider rail
    const ringGeo = new THREE.CylinderGeometry(ob.ringR * 0.88, ob.ringR * 1.06, ob.ringH, 28, 1, false);
    const ring = new THREE.Mesh(ringGeo, baseRingMat);
    ring.name = `SM_Beni_BallBase_${ob.id}_${ob.key}`;
    ring.position.set(lx, baseY + ob.ringH * 0.5 - 0.002, lz);
    ring.castShadow = true;
    ring.receiveShadow = true;
    arenaGroup.add(ring);

    const collarGeo = new THREE.TorusGeometry(ob.ringR * 0.90, 0.0055, 10, 28);
    const collar = new THREE.Mesh(collarGeo, collarMats[ob.key]);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(lx, baseY + ob.ringH - 0.001, lz);
    arenaGroup.add(collar);

    const ballGeo = new THREE.SphereGeometry(ob.radius, 36, 24);
    const ball = new THREE.Mesh(ballGeo, ballMats[ob.key]);
    ball.name = `SM_Beni_DividerBall_${ob.id}_${ob.key}`;
    ball.position.set(lx, baseY + ob.ringH - 0.010 + ob.radius, lz);
    ball.rotation.set(0.28 + idx * 0.12, idx * 0.85, 0.16);
    ball.castShadow = true;
    ball.receiveShadow = true;
    arenaGroup.add(ball);

    if (aoDiscMat) {
      const ao = new THREE.Mesh(aoDiscGeo, aoDiscMat);
      ao.rotation.x = -Math.PI * 0.5;
      ao.position.set(lx, matTopZ + 0.003, lz);
      const s = ob.radius * 3.0;
      ao.scale.set(s, s, 1);
      arenaGroup.add(ao);
    }
  }

  const batch = (name, mat) => batchRigid(arenaGroup, name,
    arenaGroup.children.filter(o => o.material === mat));
  batch('RampEdges', trimMat);
  batch('RailCaps', endCapMat);
  batch('BallBases', baseRingMat);
  for (const [kind, mat] of Object.entries(collarMats)) batch('Collars_' + kind, mat);
  if (aoDiscMat) batch('BaseContactShadows', aoDiscMat);

  // 3) Northwest Mini Sports Goal (u in [-2.38, -1.96], v = +0.76, facing East +u)
  const { goalUMin, goalUMax, goalV, goalWidth, goalHeight } = BENI_CIRCUIT_CONSTS;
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

  addTube([goalUMax, yBot, gZ - gHalfW], [goalUMax, yTop, gZ - gHalfW], postR, frameMat, 'SM_Beni_GoalPost_N');
  addTube([goalUMax, yBot, gZ + gHalfW], [goalUMax, yTop, gZ + gHalfW], postR, frameMat, 'SM_Beni_GoalPost_S');
  addTube([goalUMax, yTop, gZ - gHalfW - postR * 0.5], [goalUMax, yTop, gZ + gHalfW + postR * 0.5], postR, frameMat, 'SM_Beni_GoalCrossbar');
  for (const sz of [-1, 1]) {
    const joint = new THREE.Mesh(new THREE.SphereGeometry(postR * 1.28, 14, 12), goldCollarMat);
    joint.position.set(goalUMax, yTop, gZ + sz * gHalfW);
    arenaGroup.add(joint);
  }
  addTube([goalUMax, yTop, gZ - gHalfW], [goalUMin, yBackTop, gZ - gHalfW], postR * 0.82, frameMat, 'SM_Beni_GoalTopRail_N');
  addTube([goalUMax, yTop, gZ + gHalfW], [goalUMin, yBackTop, gZ + gHalfW], postR * 0.82, frameMat, 'SM_Beni_GoalTopRail_S');
  addTube([goalUMin, yBot + 0.01, gZ - gHalfW], [goalUMin, yBackTop, gZ - gHalfW], postR * 0.82, frameMat, 'SM_Beni_GoalBackPost_N');
  addTube([goalUMin, yBot + 0.01, gZ + gHalfW], [goalUMin, yBackTop, gZ + gHalfW], postR * 0.82, frameMat, 'SM_Beni_GoalBackPost_S');
  addTube([goalUMin, yBackTop, gZ - gHalfW], [goalUMin, yBackTop, gZ + gHalfW], postR * 0.82, frameMat, 'SM_Beni_GoalBackTopBar');
  addTube([goalUMin, yBot + 0.012, gZ - gHalfW], [goalUMin, yBot + 0.012, gZ + gHalfW], postR * 0.85, frameMat, 'SM_Beni_GoalBackBotBar');
  addTube([goalUMax, yBot + 0.012, gZ - gHalfW], [goalUMin, yBot + 0.012, gZ - gHalfW], postR * 0.85, frameMat, 'SM_Beni_GoalSideBot_N');
  addTube([goalUMax, yBot + 0.012, gZ + gHalfW], [goalUMin, yBot + 0.012, gZ + gHalfW], postR * 0.85, frameMat, 'SM_Beni_GoalSideBot_S');

  batch('GoalCorners', goldCollarMat);
  batchRigid(arenaGroup, 'GoalSupports', arenaGroup.children.filter(o =>
    o.material === frameMat && /Goal(TopRail|BackPost|BackBotBar|SideBot)/.test(o.name)));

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

  const makeNetMat = (repX, repY) => {
    const t = netTex.clone();
    t.needsUpdate = true;
    t.repeat.set(repX, repY);
    const mat = new THREE.MeshBasicMaterial({
      name: 'M_Beni_GoalNet',
      map: t,
      color: 0xf4f8ff,
      transparent: true,
      opacity: 0.80,
      alphaTest: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    mat.forceSinglePass = true; // each sheet is already a single, open surface
    return mat;
  };
  const backNetGeo = new THREE.PlaneGeometry(goalWidth, goalHeight * 0.84, 16, 12);
  const backNetRest = new Float32Array(backNetGeo.attributes.position.array);
  const backNet = new THREE.Mesh(backNetGeo, makeNetMat(2.8, 1.7));
  backNet.name = 'SM_Beni_GoalNet_Back';
  backNet.rotation.y = Math.PI * 0.5;
  backNet.position.set(goalUMin, yBot + goalHeight * 0.42, gZ);
  arenaGroup.add(backNet);

  // Build all three panels from the actual rails. A rotated rectangle
  // leaves an open wedge at the front of each side and at the rear crossbar.
  const rise = yTop - yBackTop;
  const roofLength = Math.hypot(gDepth, rise);
  const topNet = new THREE.Mesh(new THREE.PlaneGeometry(roofLength, goalWidth),
    makeNetMat(1.6, 2.8));
  topNet.name = 'SM_Beni_GoalNet_Top';
  topNet.rotation.set(Math.PI * 0.5, Math.atan2(rise, gDepth), 0);
  topNet.position.set((goalUMin + goalUMax) * 0.5, (yTop + yBackTop) * 0.5, gZ);
  arenaGroup.add(topNet);

  const sideSheet = new THREE.PlaneGeometry(gDepth, goalHeight);
  const edge = sideSheet.attributes.position, grid = sideSheet.attributes.uv;
  for (let i = 0; i < edge.count; i++) {
    if (edge.getX(i) < 0 && edge.getY(i) > 0) {
      edge.setY(i, edge.getY(i) - rise);
      grid.setY(i, 1 - rise / goalHeight);
    }
  }
  const sideNetMat = makeNetMat(1.55, 2);
  for (const sz of [-1, 1]) {
    const sideNet = new THREE.Mesh(sideSheet, sideNetMat);
    sideNet.name = 'SM_Beni_GoalNet_' + (sz < 0 ? 'N' : 'S');
    sideNet.position.set((goalUMin + goalUMax) * 0.5, yBot + goalHeight * 0.5, gZ + sz * gHalfW);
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

  // Precompute analytic stadium arc-length LUT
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

  let spinTyres;

  function update(beniState, elapsed, spatialScale = 1) {
    if (!beniState || !beniState.pivot) return rot;
    const period = BENI_CIRCUIT_CONSTS.loopPeriod;
    const frac = ((elapsed % period) + period) % period / period;

    // 1) Update Beni rover along closed stadium loop
    const pt = sampleLoopAtFrac(lut, frac);
    const wx = cx + pt.u * cosR - pt.v * sinR;
    const wy = cy + pt.u * sinR + pt.v * cosR;
    const wz = pt.z + (beniState.zBias ?? 0);

    beniState.pivot.position.set(wx * spatialScale, wz * spatialScale, -wy * spatialScale);
    beniState.pivot.scale.setScalar(spatialScale);

    const localYaw = pt.headingLocal + (beniState.baseYawOffset ?? 0);
    tmpYawQ.setFromAxisAngle(UP_AXIS, localYaw);

    const worldHeading = rot + pt.headingLocal;
    tmpDir.set(Math.cos(worldHeading), 0, -Math.sin(worldHeading)).normalize();
    tmpRight.crossVectors(tmpDir, UP_AXIS).normalize();
    const pitchRad = Math.atan(pt.slope);
    tmpPitchQ.setFromAxisAngle(tmpRight, pitchRad);

    beniState.pivot.quaternion.copy(tmpPitchQ).multiply(tmpYawQ);
    spinTyres ??= wheelDrive(beniState.pivot, lut);
    spinTyres(pt, frac);

    // 2) Update interactive Goal Soccer Ball + Net Ripple + GOAL LED Celebration
    const { teeU, teeV, ballR, goalUMin, pushCenterGap, westStraightU } = BENI_CIRCUIT_CONSTS;
    const { sContact, sRelease } = lut;
    const releaseBallU = westStraightU - pushCenterGap;
    const netTargetU = goalUMin + ballR;
    const restInGoalU = netTargetU + 0.145;
    // Front contact gives a short impulse. Clear the inside tyre before
    // the west turn, then lose speed to the rubber on the way to the net.
    const rollDuration = 0.065;
    const hit = sRelease + rollDuration;
    const rebound = hit + 0.024;
    const reset = 0.944;
    const end = 0.998;
    let ballU = teeU, ballZOff = 0, goalFlash = 0, netWave = 0;

    if (frac >= sContact && frac < sRelease) {
      ballU = pt.u - pushCenterGap;
    } else if (frac >= sRelease && frac < hit) {
      const t = (frac - sRelease) / rollDuration;
      ballU = releaseBallU + (netTargetU - releaseBallU) * (t + 0.42 * t * (1 - t));
      if (ballU + ballR < goalUMax) goalFlash = 0.85;
    } else if (frac >= hit && frac < end) {
      const seconds = (frac - hit) * period;
      netWave = Math.sin(seconds * 17.5) * Math.exp(-seconds * 5.5);
      goalFlash = seconds < 0.34 ? 1 :
        (0.78 + 0.22 * Math.cos(seconds * 12)) * Math.min(1, (end - frac) / 0.035);
      if (frac < rebound) {
        // At impact the ball moves with the mesh for the first 80 ms.
        const t = Math.max(0, (seconds - 0.08) / ((rebound - hit) * period - 0.08));
        ballU = netTargetU - Math.max(0, netWave) * 0.0394 +
          (restInGoalU - netTargetU) * Math.sin(t * Math.PI * 0.5);
        ballZOff = Math.sin(t * Math.PI) * 0.015;
      } else {
        const t = Math.max(0, (frac - reset) / (end - reset));
        ballU = restInGoalU + (teeU - restInGoalU) * t * t * (3 - 2 * t);
      }
    }

    goalBall.position.set(ballU, matTopZ + ballR + ballZOff, -teeV);
    goalBall.rotation.set(0.15, 0.25, (teeU - ballU) / ballR, 'ZXY');
    if (goalBallShadow) {
      goalBallShadow.position.set(ballU, matTopZ + 0.003, -teeV);
      const sc = ballR * 3.1 * (1 - ballZOff * 2.5);
      goalBallShadow.scale.set(sc, sc, 1);
    }

    colCur.copy(colStandby).lerp(colGoal, Math.min(1, goalFlash));
    goalLedMat.color.copy(colCur);
    goalLedMat.emissive.copy(colCur);
    goalLedMat.emissiveIntensity = 1.4 + goalFlash * 3.2;

    if (Math.abs(netWave) > 0.002 || backNet.userData.wasRippled) {
      const attr = backNetGeo.attributes.position;
      const arr = attr.array;
      const active = Math.abs(netWave) > 0.002;
      for (let i = 0; i < arr.length; i += 3) {
        const rx = backNetRest[i], ry = backNetRest[i + 1], rz = backNetRest[i + 2];
        if (active) {
          const cxN = rx / (goalWidth * 0.5);
          const cyN = (ry + goalHeight * 0.42 - ballR) / ballR;
          const falloff = Math.max(0, 1 - cxN * cxN - cyN * cyN);
          arr[i + 2] = rz - falloff * falloff * 0.042 * Math.max(0, netWave);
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
