import * as THREE from 'three';
import { b2t, DEFAULT_MANIFEST } from './v11b_data.js?v=v11b-20261211c';

// =========================================================================
// 1. MANIFEST LOADER & SCHEMA NORMALIZATION
// =========================================================================
export async function loadSceneManifest() {
  const manifest = structuredClone(DEFAULT_MANIFEST);
  try {
    const resp = await fetch(`./scripts/scene_manifest.json?v=v11b-20261211c`);
    if (!resp.ok) return { manifest, loadedFromFile: false };
    const raw = await resp.json();
    if (!raw || typeof raw !== 'object') return { manifest, loadedFromFile: false };

    // 1) 11 Window Totems
    const rawTotems = raw.totems || raw.foyer_totems || raw.foyerTotems;
    if (Array.isArray(rawTotems) && rawTotems.length >= 8) {
      manifest.totems = rawTotems.map((t, i) => {
        const pos = Array.isArray(t.pos) ? t.pos : (Array.isArray(t.center) ? t.center : null);
        return {
          id: t.id ?? t.index ?? (i + 1),
          x: Number(t.x ?? (pos ? pos[0] : 0)),
          y: Number(t.y ?? (pos ? pos[1] : 0)),
          rot: Number(t.rot ?? t.rot_z ?? t.yaw ?? 0.2),
        };
      });
    }

    // 2) Beni Ramp & Track
    const rawBeni = raw.beniRamp || raw.beni_ramp || raw.beni || raw.iz2_beni;
    if (rawBeni && typeof rawBeni === 'object') {
      const c = Array.isArray(rawBeni.center) ? rawBeni.center : null;
      if (typeof rawBeni.cx === 'number' || c) {
        manifest.beniRamp.cx = Number(rawBeni.cx ?? c[0]);
        manifest.beniRamp.cy = Number(rawBeni.cy ?? c[1]);
        manifest.beniZone.cx = manifest.beniRamp.cx;
        manifest.beniZone.cy = manifest.beniRamp.cy;
      }
      if (typeof rawBeni.rot === 'number' || typeof rawBeni.rot_z === 'number') {
        manifest.beniRamp.rot = Number(rawBeni.rot ?? rawBeni.rot_z);
        manifest.beniZone.rot = manifest.beniRamp.rot;
      }
      const pts = rawBeni.samples || rawBeni.points || rawBeni.profile || rawBeni.ramp_samples;
      if (Array.isArray(pts) && pts.length >= 3) {
        const cx = manifest.beniRamp.cx;
        const cy = manifest.beniRamp.cy;
        const cosR = Math.cos(manifest.beniRamp.rot);
        const sinR = Math.sin(manifest.beniRamp.rot);
        const normPts = pts.map((p) => {
          if (typeof p.u === 'number' && typeof p.z === 'number') {
            return { u: p.u, z: p.z };
          }
          const wx = Number(Array.isArray(p) ? p[0] : (p.x ?? cx));
          const wy = Number(Array.isArray(p) ? p[1] : (p.y ?? cy));
          const wz = Number(Array.isArray(p) ? p[2] : (p.z ?? 0.045));
          const u = (wx - cx) * cosR + (wy - cy) * sinR;
          return { u: +u.toFixed(4), z: +wz.toFixed(4) };
        }).sort((a, b) => a.u - b.u);
        manifest.beniRamp.samples = normPts;
        manifest.beniRamp.uMin = normPts[0].u;
        manifest.beniRamp.uMax = normPts[normPts.length - 1].u;
      }
      if (typeof rawBeni.jumpU === 'number') manifest.beniRamp.jumpU = rawBeni.jumpU;
      else if (Array.isArray(rawBeni.jump_block_pos)) {
        const dx = rawBeni.jump_block_pos[0] - manifest.beniRamp.cx;
        const dy = rawBeni.jump_block_pos[1] - manifest.beniRamp.cy;
        manifest.beniRamp.jumpU = dx * Math.cos(manifest.beniRamp.rot) + dy * Math.sin(manifest.beniRamp.rot);
      }
      if (typeof rawBeni.robotFacingSign === 'number') manifest.beniRamp.robotFacingSign = rawBeni.robotFacingSign;
    }

    // 3) Helper to parse OBB / BBox from manifest (with sanity bounds guard against parent (0,0,0) inflation)
    const parseBox = (src, fallback) => {
      if (!src || typeof src !== 'object') return fallback;
      let parsed;
      if (Array.isArray(src.min) && Array.isArray(src.max)) {
        parsed = {
          cx: (src.min[0] + src.max[0]) * 0.5,
          cy: (src.min[1] + src.max[1]) * 0.5,
          hw: Math.max(0.2, (src.max[0] - src.min[0]) * 0.5),
          hd: Math.max(0.2, (src.max[1] - src.min[1]) * 0.5),
          rot: Number(src.rot ?? fallback.rot ?? 0),
          minZ: Number(src.min[2] ?? fallback.minZ ?? -0.2),
          maxZ: Number(src.max[2] ?? fallback.maxZ ?? 3.2),
        };
      } else {
        const c = Array.isArray(src.center) ? src.center : null;
        parsed = {
          cx: Number(src.cx ?? (c ? c[0] : fallback.cx)),
          cy: Number(src.cy ?? (c ? c[1] : fallback.cy)),
          hw: Number(src.hw ?? (typeof src.w === 'number' ? src.w * 0.5 : fallback.hw)),
          hd: Number(src.hd ?? (typeof src.d === 'number' ? src.d * 0.5 : fallback.hd)),
          rot: Number(src.rot ?? src.rot_z ?? fallback.rot ?? 0),
          minZ: Number(src.minZ ?? fallback.minZ ?? -0.2),
          maxZ: Number(src.maxZ ?? fallback.maxZ ?? 3.2),
        };
      }
      if (parsed.hw > 3.5 || parsed.hd > 3.5 || (Math.abs(parsed.cx) < 0.5 && Math.abs(parsed.cy) < 0.5)) {
        return fallback;
      }
      if (typeof src.backCx === 'number') parsed.backCx = src.backCx;
      if (typeof src.backCy === 'number') parsed.backCy = src.backCy;
      if (typeof src.frontCx === 'number') parsed.frontCx = src.frontCx;
      if (typeof src.frontCy === 'number') parsed.frontCy = src.frontCy;
      return parsed;
    };

    manifest.iz1a = parseBox(raw.iz1a || raw.IZ1A || raw.iz1_a, manifest.iz1a);
    manifest.iz1b = parseBox(raw.iz1b || raw.IZ1B || raw.iz1_b, manifest.iz1b);
    manifest.beniZone = parseBox(raw.beniZone || raw.beni_zone, manifest.beniZone);
    manifest.magBox = parseBox(raw.magBox || raw.mag_box || raw.foyer_mag_box, manifest.magBox);
    manifest.b1CheckinTable = parseBox(raw.b1CheckinTable || raw.b1_checkin_table, manifest.b1CheckinTable);
    manifest.b1Wayfinding = parseBox(raw.b1Wayfinding || raw.b1_wayfinding, manifest.b1Wayfinding);
    manifest.b1EastDoorClosed = parseBox(raw.b1EastDoorClosed || raw.b1_east_door_closed, manifest.b1EastDoorClosed);

    return { manifest, loadedFromFile: true, raw };
  } catch (err) {
    console.warn('scene_manifest.json not yet present or failed to parse; using defaults.', err);
    return { manifest, loadedFromFile: false };
  }
}

export function applyManifestToData(manifest, dimensionSpecs, slides) {
  if (!manifest) return;
  const specMap = new Map(dimensionSpecs.map(s => [s.id, s]));

  if (manifest.iz1a && specMap.has('F02A')) {
    const s = specMap.get('F02A');
    s.posB = [manifest.iz1a.cx, manifest.iz1a.cy, Math.min(3.1, Math.max(2.2, manifest.iz1a.maxZ + 0.25))];
  }
  if (manifest.iz1b && specMap.has('F02B')) {
    const s = specMap.get('F02B');
    s.posB = [manifest.iz1b.cx, manifest.iz1b.cy, Math.min(3.4, Math.max(2.6, manifest.iz1b.maxZ + 0.25))];
  }
  if (manifest.beniZone && specMap.has('F03')) {
    const s = specMap.get('F03');
    s.posB = [manifest.beniZone.cx, manifest.beniZone.cy, 1.55];
  }
  if (manifest.totems && manifest.totems.length >= 6) {
    const mid = manifest.totems[Math.floor(manifest.totems.length / 2)];
    if (specMap.has('F04')) {
      const s = specMap.get('F04');
      s.posB = [mid.x, mid.y, 2.22];
      s.tgtB = [mid.x, mid.y, 1.18];
      const nx = -Math.sin(mid.rot), ny = Math.cos(mid.rot);
      // Stand ~3.4m toward corridor interior (+normal)
      s.camB = [+(mid.x + nx * 3.4).toFixed(2), +(mid.y + ny * 3.4).toFixed(2), 1.62];
    }
    const totemCloseSlide = slides.find(sl => sl.code === '05B');
    if (totemCloseSlide) {
      const nx = -Math.sin(mid.rot), ny = Math.cos(mid.rot);
      totemCloseSlide.pos = b2t(mid.x + nx * 3.25, mid.y + ny * 3.25, 1.62);
      totemCloseSlide.tgt = b2t(mid.x, mid.y, 1.18);
    }
  }
  if (manifest.magBox && specMap.has('F05')) {
    const s = specMap.get('F05');
    s.posB = [manifest.magBox.cx, manifest.magBox.cy, 3.35];
  }
  if (manifest.b1CheckinTable && specMap.has('C00')) {
    const s = specMap.get('C00');
    s.posB = [manifest.b1CheckinTable.cx, manifest.b1CheckinTable.cy, -3.15];
  }
  if (manifest.b1Wayfinding && specMap.has('C01')) {
    const s = specMap.get('C01');
    s.posB = [manifest.b1Wayfinding.cx, manifest.b1Wayfinding.cy, -2.25];
  }
}

// =========================================================================
// 2. BENI ROBOT REAL-TIME UNDULATING RAMP + OBSTACLE JUMP CONTROLLER
// =========================================================================
const UP_AXIS = new THREE.Vector3(0, 1, 0);
const tmpBeniVec = new THREE.Vector3();
const tmpBeniAxis = new THREE.Vector3();
const tmpTurnQuat = new THREE.Quaternion();
const tmpPitchQuat = new THREE.Quaternion();

function sampleRampHeightAndSlope(samples, u) {
  if (!samples || samples.length === 0) return { z: 0.045, slope: 0 };
  if (u <= samples[0].u) return { z: samples[0].z, slope: 0 };
  const last = samples[samples.length - 1];
  if (u >= last.u) return { z: last.z, slope: 0 };
  for (let i = 0; i < samples.length - 1; i++) {
    const a = samples[i], b = samples[i + 1];
    if (u >= a.u && u <= b.u) {
      const span = Math.max(1e-4, b.u - a.u);
      const t = (u - a.u) / span;
      // Smooth hermite blend near sample transitions for silky suspension pitch
      const s = t * t * (3 - 2 * t);
      const z = a.z + (b.z - a.z) * s;
      const dz = (b.z - a.z) / span;
      const dSmooth = 6 * t * (1 - t);
      const slope = dz * Math.max(0.25, dSmooth);
      return { z, slope };
    }
  }
  return { z: 0.045, slope: 0 };
}

export function updateBeniRobot(beniState, manifest, elapsed, spatialScale) {
  if (!beniState || !beniState.pivot) return;
  const ramp = manifest?.beniRamp || DEFAULT_MANIFEST.beniRamp;
  const samples = ramp.samples;
  const uMin = (ramp.uMin ?? -1.85) + 0.16;
  const uMax = (ramp.uMax ?? 1.85) - 0.16;
  const span = Math.max(0.5, uMax - uMin);

  // Full round-trip period = 11.2s: [0..0.42] fwd, [0.42..0.50] turn 180°, [0.50..0.92] return, [0.92..1.00] turn back
  const period = 11.2;
  const phase = (elapsed % period) / period;

  let u = 0;
  let moveDir = 1;
  let headingOffset = 0;

  if (phase < 0.42) {
    const t = phase / 0.42;
    const ease = t < 0.12 ? (t / 0.12) * 0.06 : (t > 0.88 ? 1 - ((1 - t) / 0.12) * 0.06 : 0.06 + ((t - 0.12) / 0.76) * 0.88);
    u = uMin + span * ease;
    moveDir = 1;
    headingOffset = 0;
  } else if (phase < 0.50) {
    const t = (phase - 0.42) / 0.08;
    const smooth = t * t * (3 - 2 * t);
    u = uMax;
    moveDir = 1;
    headingOffset = smooth * Math.PI;
  } else if (phase < 0.92) {
    const t = (phase - 0.50) / 0.42;
    const ease = t < 0.12 ? (t / 0.12) * 0.06 : (t > 0.88 ? 1 - ((1 - t) / 0.12) * 0.06 : 0.06 + ((t - 0.12) / 0.76) * 0.88);
    u = uMax - span * ease;
    moveDir = -1;
    headingOffset = Math.PI;
  } else {
    const t = (phase - 0.92) / 0.08;
    const smooth = t * t * (3 - 2 * t);
    u = uMin;
    moveDir = -1;
    headingOffset = Math.PI + smooth * Math.PI;
  }

  const { z: rampZ, slope } = sampleRampHeightAndSlope(samples, u);

  // Agile hop over the 16cm jump obstacle block!
  const jumpU = ramp.jumpU ?? 1.15;
  const jumpHalf = (ramp.jumpWidth ?? 0.36) * 1.15;
  const distJump = Math.abs(u - jumpU);
  let jumpZ = 0;
  let airPitch = 0;
  if (distJump < jumpHalf) {
    const jt = 1.0 - distJump / jumpHalf; // 0 at edges, 1 at center
    // Parabolic leap cresting at ~0.24m above mat (clears 16cm jump block cleanly!)
    jumpZ = Math.sin(jt * Math.PI * 0.5) ** 1.25 * (ramp.jumpHeight ?? 0.24);
    const duSign = Math.sign(u - jumpU) * moveDir;
    airPitch = -duSign * 0.16 * Math.sin(jt * Math.PI);
  }

  const cosR = Math.cos(ramp.rot);
  const sinR = Math.sin(ramp.rot);
  const wx = ramp.cx + u * cosR;
  const wy = ramp.cy + u * sinR;
  const wz = rampZ + jumpZ + (beniState.zBias ?? 0);

  beniState.pivot.position.copy(b2t(wx, wy, wz)).multiplyScalar(spatialScale);
  beniState.pivot.scale.setScalar(spatialScale);

  // Compute orientation: world-space Y turnaround + pitch along instantaneous travel vector
  const totalYaw = headingOffset + (beniState.baseYawOffset ?? 0);
  tmpTurnQuat.setFromAxisAngle(UP_AXIS, -totalYaw);

  const curDirAngle = ramp.rot + (moveDir < 0 ? Math.PI : 0);
  // Three.js direction vector of instantaneous forward motion
  tmpBeniVec.set(Math.cos(curDirAngle), 0, -Math.sin(curDirAngle)).normalize();
  tmpBeniAxis.crossVectors(tmpBeniVec, UP_AXIS).normalize();
  const pitchRad = Math.atan(slope * moveDir) + airPitch;
  tmpPitchQuat.setFromAxisAngle(tmpBeniAxis, pitchRad);

  beniState.pivot.quaternion.copy(tmpPitchQuat).multiply(tmpTurnQuat);
}

// Camera dolly for the optional wheel-height close-up. Track travel laterally,
// leaving enough vertical movement to see the suspension cross each crest.
const beniCameraFoot = new THREE.Vector3();
const beniCameraEye = new THREE.Vector3();
const beniCameraLook = new THREE.Vector3();

export function followBeniCamera(camera, controls, pivot, scale, dt) {
  pivot.getWorldPosition(beniCameraFoot);
  const x = beniCameraFoot.x, y = beniCameraFoot.y, z = beniCameraFoot.z;
  const distance = scale * Math.max(1.15, Math.min(1.85, 0.92 / camera.aspect));
  // Keep camera smoothly on the South (audience corridor, +Z) side looking slightly North so it tracks both lanes cleanly without ever nearing the back wood wall!
  const eyeZ = Math.max(z + 1.48 * distance, 21.15 * scale);
  beniCameraEye.set(x + 0.42 * distance, 0.88 * distance + 0.24 * y, eyeZ);
  beniCameraLook.set(x, 0.22 * scale + y, z);
  const ease = 1 - Math.exp(-6.2 * dt);
  camera.position.lerp(beniCameraEye, ease);
  controls.target.lerp(beniCameraLook, ease);
  camera.lookAt(controls.target);
}

// =========================================================================
// 3. FULL-COLOR LARGE DIMENSION OVERLAY & WHITE-CLAY OPTIONAL ENGINE
// =========================================================================
// One schema drives floating cards, drawer details and CSV (including empty cells).
const SPEC_COLUMNS = [
  ['id', '编号'], ['zoneLabel', '区域'], ['cat', '类别'], ['scheme', '适用方案'],
  ['name', '物料名称'], ['netSize', '净尺寸'], ['pitch', '点距'],
  ['physicalPixels', '理论物理像素'], ['master', '播控母版 / 印刷图稿(px)'],
  ['webProxy', '网页代理图(px)'], ['qty', '数量'], ['notes', '备注'],
];

function specDetails(sp, compact = false) {
  const keys = compact
    ? ['pitch', 'physicalPixels', 'master']
    : ['pitch', 'physicalPixels', 'master', 'webProxy', 'notes'];
  // The net sizes of the plinth and mat alone do not explain their build.
  if (compact && ['F03', 'F04'].includes(sp.id)) keys.push('notes');
  return SPEC_COLUMNS.filter(([key]) => keys.includes(key) && sp[key])
    .map(([key, label]) => '<div>' + label + '　' + sp[key] + '</div>').join('');
}

function placeDimensionCard(ax, ay, width, height, bounds, obstacles) {
  const gap = 10;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const maxLeft = bounds.right - width, maxTop = bounds.bottom - height;
  if (maxLeft < bounds.left || maxTop < bounds.top) return null;
  const nearLeft = ax - width / 2, nearTop = ay - height - 22;
  const xs = new Set([bounds.left, maxLeft, clamp(nearLeft, bounds.left, maxLeft)]);
  const ys = new Set([bounds.top, maxTop, clamp(nearTop, bounds.top, maxTop)]);
  for (const box of obstacles) {
    xs.add(clamp(box.left - gap - width, bounds.left, maxLeft));
    xs.add(clamp(box.right + gap, bounds.left, maxLeft));
    ys.add(clamp(box.top - gap - height, bounds.top, maxTop));
    ys.add(clamp(box.bottom + gap, bounds.top, maxTop));
  }
  let best = null, bestDistance = Infinity;
  for (const left of xs) for (const top of ys) {
    const right = left + width, bottom = top + height;
    if (obstacles.some(b => right > b.left - gap && left < b.right + gap &&
        bottom > b.top - gap && top < b.bottom + gap)) continue;
    const score = (left - nearLeft) ** 2 + (top - nearTop) ** 2;
    if (score < bestDistance) { bestDistance = score; best = { left, top, right, bottom }; }
  }
  return best;
}

export function createDimensionController({
  scene,
  camera,
  renderer,
  specs,
  scaledVec,
  getCurrentZone,
  getCurrentSubZone,
  getCurrentSlide,
  getCurrentIZ1Scheme,
  flyToSpec,
  onToggleWhiteClay,
  getWhiteClayState,
}) {
  const layer = document.getElementById('dim-pins-layer');
  const svgEl = document.getElementById('dim-leaders-svg');
  const drawer = document.getElementById('dim-drawer');
  const reopenBtn = document.getElementById('btn-dim-drawer-reopen');
  const listEl = document.getElementById('dim-drawer-list');

  const controlsDrawer = document.getElementById('ctrl-drawer');
  let selectedId = null;
  const focusSpec = sp => { selectedId = sp.id; flyToSpec(sp); };
  let dimVisible = false;
  const projV = new THREE.Vector3();

  const catColor = {
    LED: '#3b82f6',
    PRINT: '#f59e0b',
    BUILD: '#10b981',
    SEAT: '#8b5cf6',
  };

  const pinEntries = specs.map((sp) => {
    const el = document.createElement('div');
    el.className = `dim-badge cat-${sp.cat}`;
    el.style.maxWidth = 'min(310px, calc(100vw - 32px))';
    el.style.whiteSpace = 'normal';
    el.style.boxSizing = 'border-box';
    el.style.width = 'max-content';
    el.innerHTML =
      `<div class="dim-tag-row"><span class="dim-code">${sp.id}</span><span>${sp.name}</span></div>` +
      `<div class="dim-size">净尺寸　${sp.netSize}</div>` +
      `<div class="dim-px">${specDetails(sp, true)}数量　${sp.qty}</div>`;
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      focusSpec(sp);
    });
    layer.appendChild(el);

    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('stroke', catColor[sp.cat] || '#3b82f6');
    line.setAttribute('stroke-width', '1.8');
    line.setAttribute('stroke-dasharray', '4 3');
    line.setAttribute('stroke-opacity', '0.88');
    svgEl.appendChild(line);

    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('r', '4.2');
    dot.setAttribute('fill', catColor[sp.cat] || '#3b82f6');
    dot.setAttribute('stroke', '#ffffff');
    dot.setAttribute('stroke-width', '1.4');
    svgEl.appendChild(dot);

    return { spec: sp, el, line, dot, posT: b2t(...sp.posB) };
  });

  function refreshSpecPositions() {
    for (const item of pinEntries) {
      item.posT.copy(b2t(...item.spec.posB));
    }
    buildDrawerList();
  }

  function buildDrawerList() {
    if (!listEl) return;
    listEl.innerHTML = '';
    const activeIz1 = getCurrentIZ1Scheme();
    let lastZone = '';
    for (const sp of specs) {
      if (sp.iz1Scheme && sp.iz1Scheme !== activeIz1) continue;
      if (sp.zoneLabel !== lastZone) {
        const hd = document.createElement('div');
        hd.className = 'dd-zone-hd';
        hd.textContent = sp.zoneLabel;
        listEl.appendChild(hd);
        lastZone = sp.zoneLabel;
      }
      const row = document.createElement('div');
      row.className = 'dd-item';
      row.innerHTML =
        `<div class="dd-item-top"><span class="dd-item-name">[${sp.id}] ${sp.name}</span><span class="dd-item-qty">${sp.qty}</span></div>` +
        `<div class="dd-item-size">📐 净尺寸　${sp.netSize}</div>` +
        `<div class="dd-item-px">${specDetails(sp)}</div>`;
      row.addEventListener('click', () => focusSpec(sp));
      listEl.appendChild(row);
    }
  }
  buildDrawerList();

  function exportCSV() {
    const csvLine = values => values.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(',');
    const rows = [csvLine(SPEC_COLUMNS.map(([, label]) => label))];
    for (const sp of specs) rows.push(csvLine(SPEC_COLUMNS.map(([key]) => sp[key])));
    const blob = new Blob(['\uFEFF' + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '第十一届嘉年华_V11B八翼V2全馆尺寸清单.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function syncButtons() {
    const label = dimVisible ? '📐 关闭尺寸' : '📐 显示尺寸';
    const b1 = document.getElementById('btn-dim-toggle');
    const b2 = document.getElementById('btn-ctx-dim');
    if (b1) { b1.textContent = label; b1.classList.toggle('active', dimVisible); }
    if (b2) { b2.textContent = label; b2.classList.toggle('active', dimVisible); }

    const wc = Boolean(getWhiteClayState());
    const bWc = document.getElementById('btn-white-clay');
    if (bWc) {
      bWc.classList.toggle('active', wc);
      bWc.textContent = wc ? '🎨 恢复全彩实景' : '🤍 切换纯白底模式';
    }
  }

  function setVisible(enable) {
    dimVisible = Boolean(enable);
    selectedId = null;
    document.body.classList.toggle('dims-active', dimVisible);
    if (!dimVisible) {
      if (drawer) drawer.classList.remove('open');
      if (reopenBtn) reopenBtn.classList.remove('show');
      if (getWhiteClayState()) onToggleWhiteClay(false);
    } else {
      // Keep right drawer collapsed by default so full-color 3D viewport & right-side labels stay 100% unobstructed; 1-click button expands full table & CSV export
      if (drawer) drawer.classList.remove('open');
      if (reopenBtn) reopenBtn.classList.add('show');
    }
    syncButtons();
  }

  function update() {
    if (!dimVisible) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const openPanels = [drawer, controlsDrawer].filter(el => el?.classList.contains('open'));
    const obstacles = openPanels.map(el => el.getBoundingClientRect()).filter(r => r.width && r.height);
    for (const selector of ['#presenter-dock', '#ctx-bar', '#zone-card', '#btn-dim-drawer-reopen', '.topbar']) {
      const el = document.querySelector(selector);
      if (el?.offsetWidth && el.offsetHeight) obstacles.push(el.getBoundingClientRect());
    }
    const bounds = { left: 14, right: w - 14, top: 68, bottom: h - 14 };
    const currentZone = getCurrentZone();
    const currentSubZone = typeof getCurrentSubZone === 'function' ? getCurrentSubZone() : null;
    const activeIz1 = getCurrentIZ1Scheme();
    const showAll = (currentZone === 'overview' || currentZone === 'exterior');

    const overviewBallroom = currentZone === 'ballroom' && (!getCurrentSlide || getCurrentSlide() === '07A');
    const priority = new Set(['B01', 'B02', 'B10']);
    if (overviewBallroom && controlsDrawer?.classList.contains('open')) priority.add('B08');
    if (selectedId) priority.add(selectedId);
    if (['B07', 'B08'].includes(selectedId)) { priority.add('B07'); priority.add('B08'); }
    const items = pinEntries.slice().sort((a, b) => {
      const rank = sp => sp.id === selectedId ? 0 : ['B01', 'B02', 'B08'].includes(sp.id) ? 1 : 2;
      return rank(a.spec) - rank(b.spec);
    });
    for (const item of items) {
      const sp = item.spec;
      const schemeOk = !sp.iz1Scheme || sp.iz1Scheme === activeIz1;
      const subOk = !currentSubZone || !sp.subZone || sp.subZone === currentSubZone;
      const zoneOk = showAll ? (['L01', 'F02A', 'F02B', 'F03', 'F04', 'F05', 'B01', 'B10', 'C00', 'C02'].includes(sp.id)) : (sp.zone === currentZone && subOk);
      if (!schemeOk || !zoneOk || (overviewBallroom && !priority.has(sp.id))) {
        item.el.style.display = 'none';
        item.line.style.display = 'none';
        item.dot.style.display = 'none';
        continue;
      }

      projV.copy(scaledVec(item.posT)).project(camera);
      if (projV.z > 1.0 || projV.z < -1.0 || projV.x < -0.98 || projV.x > 0.98 || projV.y < -0.96 || projV.y > 0.96) {
        item.el.style.display = 'none';
        item.line.style.display = 'none';
        item.dot.style.display = 'none';
        continue;
      }

      const ax = (projV.x * 0.5 + 0.5) * w;
      const ay = (-projV.y * 0.5 + 0.5) * h;

      item.el.style.display = 'block';
      const bw = item.el.offsetWidth || 250;
      const bh = item.el.offsetHeight || 68;

      const box = placeDimensionCard(ax, ay, bw, bh, bounds, obstacles);
      if (!box) {
        item.el.style.display = item.line.style.display = item.dot.style.display = 'none';
        continue;
      }
      obstacles.push(box);
      const sx = box.left + bw / 2, sy = box.bottom;
      item.el.style.left = `${sx.toFixed(1)}px`;
      item.el.style.top = `${sy.toFixed(1)}px`;

      // Update SVG leader line from card center-bottom (or top) to 3D anchor dot
      const cardAttachY = (ay > sy) ? sy : (ay < sy - bh ? sy - bh : sy - bh * 0.5);
      const cardAttachX = Math.max(sx - bw * 0.45, Math.min(sx + bw * 0.45, ax));

      item.dot.style.display = 'block';
      item.dot.setAttribute('cx', ax.toFixed(1));
      item.dot.setAttribute('cy', ay.toFixed(1));

      item.line.style.display = 'block';
      item.line.setAttribute('x1', ax.toFixed(1));
      item.line.setAttribute('y1', ay.toFixed(1));
      item.line.setAttribute('x2', cardAttachX.toFixed(1));
      item.line.setAttribute('y2', cardAttachY.toFixed(1));
    }
  }

  return {
    isVisible: () => dimVisible,
    setVisible,
    toggle: () => setVisible(!dimVisible),
    refreshSpecPositions,
    buildDrawerList,
    exportCSV,
    syncButtons,
    update,
  };
}
