// Decorative parts are grouped by finish, not by piece. Coordinates are in
// local millimetres, +Y up. Preserve the imported wheel pivots and bone weights.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI;
function forms(T, skinned = false) {
  const pieces = [];
  function add(g, p, color, rotation, joint) {
    if (rotation) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation)));
    g.translate(...p).scale(0.001, 0.001, 0.001);
    if (skinned) g.rotateX(PI / 2);
    const rgb = new T.Color(color).toArray(),
      col = [],
      ids = [],
      weights = [];
    for (let j = 0; j < g.attributes.position.count; j++) {
      col.push(...rgb);
      if (skinned) {
        ids.push(joint, 0, 0, 0);
        weights.push(1, 0, 0, 0);
      }
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.deleteAttribute('uv');
    if (skinned) {
      g.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4));
      g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
    }
    pieces.push(g);
    return g;
  }
  function box(p, size, color, radius = 0, steps = 1, rotation, joint) {
    const n = radius ? 2 * steps + 1 : 1;
    const g = new T.BoxGeometry(1, 1, 1, n, n, n);
    if (!radius) g.scale(...size);
    else {
      // The outer rows become tangent quarter rounds. Keeping a central
      // straight section on each face avoids pinching on long narrow parts.
      const { position, normal } = g.attributes,
        v = new T.Vector3(),
        a = new T.Vector3();
      const r = size.map((s, i) => Math.min(s * 0.498, radius[i] ?? radius));
      for (let j = 0; j < position.count; j++) {
        v.fromBufferAttribute(position, j);
        for (let i = 0; i < 3; i++) {
          const k = v.getComponent(i),
            h = Math.sign(k);
          a.setComponent(i, h * (size[i] * 0.5 - r[i]));
          v.setComponent(i, h * Math.max(0, (Math.abs(k) * 2 * n - 1) / (n - 1)));
        }
        v.normalize();
        position.setXYZ(j, a.x + v.x * r[0], a.y + v.y * r[1], a.z + v.z * r[2]);
        v.set(v.x / r[0], v.y / r[1], v.z / r[2]).normalize();
        normal.setXYZ(j, v.x, v.y, v.z);
      }
    }
    return add(g, p, color, rotation, joint);
  }
  const oval = (p, r, color, rotation, joint, segments = 16) =>
    add(new T.SphereGeometry(1, segments, Math.max(6, segments / 2)).scale(...r), p, color, rotation, joint);
  const disc = (p, r, h, color, rotation = [PI / 2, 0, 0], n = 20, joint) =>
    add(new T.CylinderGeometry(r, r, h, n), p, color, rotation, joint);
  const rim = (p, r, d, color, rotation, joint, n = 28) =>
    add(new T.TorusGeometry(r, d, 5, n), p, color, rotation, joint);
  return { pieces, box, oval, disc, rim, add, build: () => mergeGeometries(pieces) };
}

// Robot_01 still drives the animation, picks and shading. Replace only the
// render primitives in its own local coordinates, never the rig or the tyres.
export function refineBeni(pivot, T) {
  if (pivot.userData.dressed) return;
  const part = (key) => pivot.children.find((m) => m.material?.name === 'M_Beni_' + key);
  const white = part('WhiteABS'),
    orange = part('OrangeAccent'),
    visor = part('GlossBlack'),
    eye = part('EyeGlow'),
    glass = part('LensGlass'),
    rubber = part('TireRubber');
  if (![white, orange, visor, eye, glass, rubber].every(Boolean)) return;
  const body = forms(T),
    trim = forms(T),
    face = forms(T),
    light = forms(T),
    wheels = forms(T);
  const chalk = 0xf7f8fc,
    flame = 0xff761e,
    coal = 0x1c2532,
    steel = 0x8999aa,
    ebony = 0x090e18;
  // The white upper cowl, dark gasket and separate bumper leave a hairline
  // around the battery compartment. Bright accents follow the source toy.
  body.box([0, 237, 0], [330, 151, 270], chalk, [41, 36, 39], 3);
  body.box([0, 162, 0], [322, 58, 264], 0x303948, 26, 2);
  body.box([0, 141, 0], [317, 47, 259], 0xd8dde5, [34, 23, 35], 2);
  body.box([-18, 313, 0], [151, 10, 174], coal, [24, 5, 24], 1);
  body.box([-18, 317, 0], [142, 8, 166], 0x545f6c, [19, 4, 19], 1);
  body.box([-18, 321, 0], [120, 3, 135], 0x1b222f, [16, 1.4, 16], 1);
  for (let j = -2; j <= 2; j++) body.box([-19 + j * 17, 323, 0], [8, 1.8, 98], 0x424d59, 0);
  for (const s of [-1, 1]) {
    // Rounded orange tabs with a seam, dark inset grille and captive screws.
    const tilt = [-0.14 * s, 0, 0];
    trim.box([20, 293, s * 144], [91, 93, 31], flame, [20, 23, 11], 2, tilt);
    body.box([20, 294, s * 159], [68, 68, 5], 0x9b3e0f, [12, 15, 2], 1, tilt);
    trim.box([20, 294, s * 161], [65, 65, 4], 0xff8c33, [11, 14, 2], 1, tilt);
    for (let j = -1; j <= 1; j++) body.box([20 + j * 12, 294, s * 163], [5, 34, 4], 0x873506, 2, 1, tilt);
    for (let h of [-1, 1]) trim.disc([20 + 22 * h, 274, s * 160.6], 2.8, 3, steel, undefined, 8);
    body.box([0, 144, s * 163], [115, 49, 60], coal, 11, 1, [0, 0, -0.35]);
    trim.box([-10, 145, s * 165], [104, 42, 63], flame, 9, 1, [0, 0, -0.35]);
    // Identification in raised, rounded "beni" lettering on the side wall.
    const stamp = (x, y) => [-84 + x * s, y, s * 135.4];
    const arc = (x, y, r, sweep) =>
      body.add(new T.TorusGeometry(r, 2.65, 5, 18, sweep), stamp(x, y), coal, [0, s > 0 ? 0 : PI, 0]);
    const bar = (x, y, w, h) => body.box(stamp(x, y), [w, h, 2.2], coal);
    arc(-28, 237, 8, 2 * PI);
    bar(-36, 242, 5.2, 31);
    arc(-3, 237, 8, PI * 1.70);
    bar(-2, 237, 17, 3.6);
    arc(21.5, 237.5, 7.4, PI);
    bar(14, 237, 5.3, 21);
    bar(29, 232, 5.3, 11.5);
    bar(39, 237, 5.3, 21);
    trim.disc(stamp(39, 254), 3.5, 2, flame, undefined, 12);
    // The radial ribs and recessed fasteners rotate on the same phase as
    // the moulded rubber. Keep the original .249 m outer envelope.
    wheels.disc([0, 110, s * 239], 61, 11, 0xff6a0b, undefined, 40);
    wheels.rim([0, 110, s * 244], 54, 2.4, 0xffaf50, undefined, undefined, 32);
    wheels.rim([0, 110, s * 242], 76, 1.7, 0x474e59, undefined, undefined, 40);
    wheels.disc([0, 110, s * 245], 23, 5, coal, undefined, 24);
    wheels.disc([0, 110, s * 247], 14, 3, steel, undefined, 24);
    wheels.disc([0, 110, s * 248.6], 9, 0.7, ebony, undefined, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4,
        point = (r, z) => [r * Math.cos(a), 110 + r * Math.sin(a), s * z];
      wheels.box(point(38, 244.5), [21, 10, 4], 0x8f360d, 0, 1, [0, 0, a + 0.17]);
      wheels.disc(point(29, 246.5), 3.5, 1.8, steel, undefined, 8);
    }
  }
  // Rear vents sit behind an amber charge indicator.
  body.box([-163, 211, 0], [15, 113, 192], coal, [7, 18, 18], 2);
  body.box([-171, 244, 0], [5, 22, 142], ebony, 4);
  for (let k = -3; k <= 3; k++) light.box([-174, 244, 18.8 * k], [2, 8, 15], k < 2 ? 0xff7b15 : 0x78260e);
  for (let k = -2; k <= 2; k++) body.box([-171, 199 + 8 * k, 0], [2, 4, 129], ebony);
  body.box([156, 224, 0], [26, 146, 225], 0x637184, [11, 37, 38], 2);
  face.box([162, 224, 0], [19, 141, 219], 0x081425, [9, 33, 35], 3);
  face.box([169, 225, 0], [7, 131, 211], 0x101b30, [3, 32, 33], 3);
  for (const s of [-1, 1]) {
    const tilt = [0.045 * s, 0, 0];
    face.box([172, 244, s * 53], [4, 56, 37], 0x166389, [2, 18, 18], 2, tilt);
    light.box([174, 244, s * 53], [3, 49, 29], 0xadf6ff, [1.5, 15, 15], 2, tilt);
  }
  // Keep this 24-sided barrel's original contact profile for the football.
  const axis = [0, 0, -PI / 2];
  face.disc([173, 184, 0], 24, 20, ebony, axis, 24);
  trim.rim([183, 184, 0], 18.6, 1.3, steel, [0, PI / 2, 0]);
  face.disc([183, 184, 0], 16, 3, 0x193a68, axis, 24);
  face.oval([184, 184, 0], [1, 12, 12], 0x09213b);
  light.oval([185, 190, -4], [0.5, 2.8, 3.8], 0xe1ffff);
  light.disc([173, 187, -38], 4, 3, 0xff8230, axis, 12);
  const finish = (m, b, o) => {
    m.geometry = b.build();
    m.material = new T.MeshStandardMaterial({
      name: m.material.name,
      vertexColors: true,
      envMap: m.material.envMap,
      roughness: 0.36,
      metalness: 0.08,
      ...o,
    });
  };
  finish(white, body, { roughness: 0.34 });
  finish(orange, trim, { roughness: 0.29, metalness: 0.2 });
  finish(visor, face, { roughness: 0.14, metalness: 0.4 });
  finish(glass, wheels, { roughness: 0.32, metalness: 0.35 });
  glass.material.name = 'M_Beni_HubAssembly';
  eye.geometry = light.build();
  eye.material = new T.MeshBasicMaterial({ name: eye.material.name, vertexColors: true, toneMapped: false });
  rubber.material.roughness = 0.74;
  rubber.material.color.setHex(0x252934);
  pivot.userData.dressed = true;
}

// Split each skinned triangle once. Midpoints use the tangent planes at the
// two ends of the edge. Reuse interpolated skin weights across shared edges
// so the stock wave, jump, walk, run and idle clips remain interchangeable.
function soften(T, g, colorAt) {
  const { position: p, normal: n, skinIndex: si, skinWeight: sw } = g.attributes;
  const pos = [],
    norm = [],
    idx = [],
    joints = [],
    weights = [],
    colors = [],
    mids = new Map();
  const v = (a, i) => new T.Vector3().fromBufferAttribute(a, i);
  function vertex(x, N, bones) {
    const id = pos.length / 3;
    pos.push(...x.toArray());
    norm.push(...N.toArray());
    const total = bones.reduce((s, b) => s + b[1], 0);
    for (let i = 0; i < 4; i++) {
      joints.push(bones[i]?.[0] || 0);
      weights.push((bones[i]?.[1] || 0) / total);
    }
    const color = colorAt(x.x * 1000, x.z * 1000, -x.y * 1000);
    colors.push(...new T.Color(color).toArray());
    return id;
  }
  function binding(ids) {
    const bones = new Map();
    for (const i of ids)
      for (let j = 0; j < 4; j++) {
        const b = si.array[i * 4 + j];
        const w = sw.array[i * 4 + j];
        if (w > 0) bones.set(b, (bones.get(b) || 0) + w);
      }
    return [...bones].sort((a, b) => b[1] - a[1]).slice(0, 4);
  }
  for (let i = 0; i < p.count; i++) vertex(v(p, i), v(n, i), binding([i]));
  const edges = new Map(),
    ix = g.index.array;
  for (let k = 0; k < ix.length; k += 3)
    for (let j = 0; j < 3; j++) {
      const a = ix[k + j],
        b = ix[k + ((j + 1) % 3)],
        key = Math.min(a, b) * p.count + Math.max(a, b);
      edges.set(key, 1 + (edges.get(key) || 0));
    }
  function mid(i, j) {
    const key = Math.min(i, j) * p.count + Math.max(i, j);
    if (mids.has(key)) return mids.get(key);
    const a = v(p, i),
      b = v(p, j),
      na = v(n, i),
      nb = v(n, j),
      d = b.clone().sub(a);
    const q = a.lerp(b, 0.5);
    if (edges.get(key) === 2 && na.dot(nb) > 0.38)
      q.addScaledVector(na, -0.115 * na.dot(d)).addScaledVector(nb, 0.115 * nb.dot(d));
    const id = vertex(q, na.add(nb).normalize(), binding([i, j]));
    mids.set(key, id);
    return id;
  }
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i],
      b = ix[i + 1],
      c = ix[i + 2],
      d = mid(a, b),
      e = mid(b, c),
      f = mid(c, a);
    idx.push(a, d, f, d, b, e, e, c, f, d, e, f);
  }
  const result = new T.BufferGeometry();
  result.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  result.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
  result.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  result.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4));
  result.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
  result.setIndex(idx);
  return result;
}

// The rest mesh supplied in cute_explorer.glb faces -Y in local coordinates.
// Project the expression onto its curved skin before animation, not onto the
// screen. All the small raised parts follow the actual Head joint.
function faceDepth(T, geometry) {
  const p = geometry.attributes.position,
    ix = geometry.index.array;
  const points = Array.from({ length: p.count }, (_, i) => new T.Vector3().fromBufferAttribute(p, i));
  const ray = new T.Ray(new T.Vector3(), new T.Vector3(0, 1, 0)),
    hit = new T.Vector3();
  return (x, y) => {
    ray.origin.set(x * 0.001, -0.02, y * 0.001);
    for (let i = 0; i < ix.length; i += 3) {
      if (ray.intersectTriangle(points[ix[i]], points[ix[i + 1]], points[ix[i + 2]], false, hit))
        return -hit.y * 1000;
    }
    throw new Error('Expression falls outside Explorer face');
  };
}

// The number and contrast cuffs share a small neutral-backed atlas. Binding
// these marks in the original rest pose keeps them flush through the full
// articulation of the shoulders, wrists and waist.
function jersey(T, pieces) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 512, 256);
  const stripe = ctx.createLinearGradient(272, 0, 478, 0);
  stripe.addColorStop(0, '#0b7aee');
  stripe.addColorStop(0.86, '#0988ec');
  stripe.addColorStop(1, '#0752c4');
  ctx.fillStyle = stripe;
  ctx.fillRect(266, 0, 218, 256);
  for (const [x, w, col] of [
    [402, 3, '#a4e6ff'],
    [411, 6, '#a4e6ff'],
    [427, 56, '#062873'],
    [438, 8, '#ffbf2b'],
  ]) {
    ctx.fillStyle = col;
    ctx.fillRect(x, 0, w, 256);
  }
  const panel = ctx.createLinearGradient(0, 0, 0, 255);
  panel.addColorStop(0, '#0663bf');
  panel.addColorStop(0.34, '#64c3ff');
  panel.addColorStop(1, '#1783e0');
  ctx.fillStyle = panel;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#fffdf1';
  for (const x of [95, 153]) {
    ctx.beginPath();
    ctx.moveTo(x - 18, 102);
    ctx.lineTo(x + 2, 89);
    ctx.lineTo(x + 17, 89);
    ctx.lineTo(x + 17, 161);
    ctx.lineTo(x - 2, 161);
    ctx.lineTo(x - 2, 111);
    ctx.lineTo(x - 13, 118);
    ctx.fill();
  }
  ctx.fillStyle = '#ffbe2e';
  ctx.fillRect(85, 175, 86, 6);
  // Small knit relief and shoulder stitches. At normal viewing distances
  // the mip chain averages the weave out rather than causing moiré.
  ctx.fillStyle = 'rgba(245,251,255,.32)';
  for (let i = 0; i < 256; i += 9) {
    ctx.fillRect(451, i, 1, 5);
    ctx.fillRect(424, i, 1, 5);
  }
  for (let i = 0; i < 478; i += 3)
    for (let j = (i % 2) * 2; j < 256; j += 4) {
      ctx.fillStyle = 'rgba(15,29,64,.065)';
      ctx.fillRect(i, j, 2, 1);
      ctx.fillStyle = 'rgba(255,255,255,.046)';
      ctx.fillRect(i, j + 1, 1, 2);
    }
  for (const g of pieces) {
    const p = g.attributes.position,
      uv = [];
    for (let j = 0; j < p.count; j++) {
      const x = p.getX(j) * 1000,
        y = p.getZ(j) * 1000;
      if (g.userData.chest) uv.push((128 + x * 33) / 512, (130 + (10.75 - y) * 22) / 256);
      else if (g.userData.sleeve) uv.push((275 + Math.abs(x) * 16) / 512, 0.5 + (y - 14) * 0.135);
      else uv.push(0.985, 0.5);
    }
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  }
  const tex = new T.CanvasTexture(c);
  tex.flipY = false;
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function refineDoll(root, T) {
  if (root.userData.dressed) return;
  const originals = [];
  root.traverse((m) => {
    if (m.isSkinnedMesh) originals.push(m);
  });
  const base = originals[0];
  if (
    !base ||
    !originals.every(
      (m) => m.geometry.index && m.skeleton.bones.every((bone, i) => bone === base.skeleton.bones[i])
    )
  )
    return;
  const joint = (name) => base.skeleton.bones.findIndex((b) => b.name === name);
  const head = joint('Head'),
    torso = joint('Body');
  if (head < 0 || torso < 0) return;
  const suit = forms(T, true),
    trim = forms(T, true),
    eyes = forms(T, true),
    catches = forms(T, true);
  const blue = 0x0b7aee,
    indigo = 0x04328a,
    ice = 0x78ceff,
    yellow = 0xffc344,
    warm = 0xffcc85;
  let skin;
  for (const m of originals) {
    const k = m.material.name;
    if (['EyeColor', 'Black', 'White'].includes(k)) continue;
    const face = k === 'Main_Light' && m.name.startsWith('Head');
    const hands = k === 'Main_Light' && m.name.startsWith('Arms');
    const sole = k === 'Main_Light' && m.name.startsWith('Body');
    const g = soften(T, m.geometry, (x, y, z) => {
      if (face) return warm;
      if (hands) return 0xffc276;
      if (sole) return 0xffc345;
      if (k === 'Main2' || m.name.startsWith('Arms')) return 0xffffff;
      if (m.name.startsWith('Body') && y < 4.85) return indigo;
      if (m.name === 'Ears' && y < 29.6) return indigo;
      return blue;
    });
    if (face) skin = g;
    g.userData.chest = k === 'Main2';
    g.userData.sleeve = k === 'Main' && m.name.startsWith('Arms');
    (k === 'Main_Light' ? trim : suit).pieces.push(g);
  }
  if (!skin) return;
  const skinZ = faceDepth(T, skin);
  for (const s of [-1, 1]) {
    const x = s * 5.05,
      y = 22.6;
    const z = skinZ(x, y),
      rot = [0, 0.45 * s, 0];
    eyes.oval([x, y, z - 0.06], [0.98, 2.07, 0.51], 0x091125, rot, head, 24);
    eyes.oval([x + 0.025 * s, y - 0.46, z + 0.2], [0.82, 1.4, 0.335], 0x153356, rot, head);
    catches.oval(
      [x - 0.18 + 0.21 * s, y + 0.74, z + 0.43 + 0.07 * s],
      [0.3, 0.375, 0.11],
      0xffffff,
      rot,
      head
    );
    catches.oval(
      [x + 0.37 + 0.14 * s, y - 0.58, z + 0.51 - 0.13 * s],
      [0.125, 0.145, 0.07],
      0x95e6ff,
      rot,
      head,
      12
    );
    const bx = s * 5.48,
      by = 19.93;
    trim.oval([bx, by, skinZ(bx, by)], [0.88, 0.36, 0.1], 0xff8b69, [0.18, 0.54 * s, 0], head);
  }
  const smile = [];
  for (let i = 0; i <= 8; i++) {
    const x = (i - 4) * 0.295,
      y = 19.86 + 0.31 * x * x;
    smile.push(new T.Vector3(x, y, skinZ(x, y) + 0.07));
  }
  const smileGeo = new T.TubeGeometry(new T.CatmullRomCurve3(smile), 14, 0.115, 6, false);
  eyes.add(smileGeo, [0, 0, 0], 0x7e321e, undefined, head);
  // A small sports pack with an inset panel, brass zip, piping and stitched
  // race number. Keep the original ear silhouette and an unobstructed face.
  const pack = (p, size, color, r = 0, rot) => suit.box(p, size, color, r, r ? 2 : 1, rot, torso);
  pack([0, 9.58, -4.48], [7.38, 7.28, 3.26], 0x08265a, [1.61, 1.54, 1.2]);
  pack([0, 9.42, -5.7], [6.68, 6.41, 1.32], yellow, [1.4, 1.4, 0.59]);
  pack([0, 9.42, -5.89], [6.34, 6.08, 1.17], 0x064db5, [1.36, 1.31, 0.52]);
  pack([0, 7.56, -6.2], [5.77, 1.65, 0.96], indigo, [0.68, 0.7, 0.42]);
  pack([0, 8.2, -6.676], [5.12, 0.118, 0.09], ice);
  pack([-1.78, 7.9, -6.76], [0.32, 0.72, 0.13], yellow, 0.06, [0, 0, 0.15]);
  for (const side of [-1, 1]) {
    const x = side * 0.91;
    pack([x, 10.09, -6.504], [0.645, 2.64, 0.12], 0xffffff);
    pack([x + 0.47, 11.01, -6.504], [1.02, 0.558, 0.12], 0xffffff, 0, [0, 0, -0.48]);
    pack([side * 2.72, 12.52, -3.75], [0.82, 2.93, 0.55], indigo, 0.25, [0, 0, side * 0.22]);
  }
  const kit = jersey(T, suit.pieces);
  const geom = [suit, trim, eyes, catches].map((o) => o.build());
  if (!geom.every(Boolean)) return;
  function finish(name, roughness, glow, rimTint) {
    const m = new T.MeshStandardMaterial({
      name,
      roughness,
      vertexColors: true,
      metalness: 0.015,
      envMapIntensity: 0.87,
    });
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n' +
          'float edge = pow(1.0 - clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);\n' +
          'float bounce = .38 + .81 * clamp(dot(normal,vec3(-.36,.74,.56))*.68+.37,0.,1.);\n' +
          'totalEmissiveRadiance += diffuseColor.rgb * bounce * ' +
          glow.toFixed(3) +
          ' + vec3(0.55,0.76,1.) * edge * ' +
          rimTint.toFixed(3) +
          ';'
      );
    };
    m.customProgramCacheKey = () => name;
    return m;
  }
  const materials = [
    finish('Explorer_Suit', 0.54, 0.285, 0.172),
    finish('Explorer_Vinyl', 0.39, 0.41, 0.095),
    finish('Explorer_EyeGlass', 0.16, 0.04, 0.04),
    new T.MeshBasicMaterial({ name: 'Explorer_Glint', vertexColors: true, toneMapped: false }),
  ];
  materials[0].map = kit;
  // All four original skins use the same rest transforms and bone order.
  for (const [i, m] of originals.entries()) {
    if (i < geom.length) {
      m.geometry = geom[i];
      m.material = materials[i];
      m.frustumCulled = false;
    } else m.removeFromParent();
  }
  root.userData.dressed = true;
}
