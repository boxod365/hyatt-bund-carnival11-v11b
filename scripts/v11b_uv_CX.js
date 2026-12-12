// Keep UVs local to the artwork mesh: both RGB and emission follow the same
// transform. The texture remains shareable and can be released by the room cache.
const artwork = new WeakMap();

function measurePanel(geometry) {
  const { uv, position } = geometry.attributes;
  const index = geometry.index;
  let low = Infinity, high = -Infinity;
  for (let i = 0; i < uv.count; i++) {
    const y = position.getY(i);
    low = Math.min(low, y);
    high = Math.max(high, y);
  }
  // Sum adjacent edges along the lit arc. Divide by total U span to
  // normalize double-sided prints without measuring across their depth.
  let width = 0, span = 0;
  const vertex = i => index ? index.getX(i) : i;
  for (let i = 0; i < (index?.count ?? uv.count); i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = vertex(i + j), b = vertex(i + (j + 1) % 3);
      if (uv.getY(a) > 0.001 || uv.getY(b) > 0.001) continue;
      width += Math.hypot(position.getX(a) - position.getX(b),
        position.getZ(a) - position.getZ(b));
      span += Math.abs(uv.getX(a) - uv.getX(b));
    }
  }
  if (span <= 0) return null;
  width /= span;
  if (!(width > 0 && high > low)) return null;
  return { ratio: width / (high - low), original: uv.clone(), sx: 1, sy: 1 };
}

export function fitExhibitTexture(mesh, texture) {
  const geo = mesh.geometry;
  if (!geo?.attributes.uv) return;
  const name = mesh.name + ' ' + mesh.material?.name;
  const wing = /Wing[1-4].*SoftLED|M_V11B_SoftLED/.test(name);
  const projected = /M_IZ1B_BuzzWall|IZ1B_(LED_BuzzWall|BuzzTile_)/.test(name);
  if (!wing && !projected && !/Wayfinding_Art|B1_Wayfinding|LED_Foyer_EndScreen|Beni_Plaque\b/.test(name)) return;
  let info = artwork.get(geo);
  if (!info) {
    // The raised magnet faces are partial UV windows into a common wall.
    // Fit to the same 2.20 × 2.25 m projection as build_iz1_dual_schemes,
    // never to the bevel or to the individual card bounds.
    info = projected
      ? { ratio: 2.20 / 2.25, original: geo.attributes.uv.clone(), sx: 1, sy: 1 }
      : measurePanel(geo);
    if (!info) return;
    artwork.set(geo, info);
  }

  const img = texture?.image;
  let sx = 1, sy = 1;
  // Restoring a small embedded GLB preview must also restore its original UVs.
  if (img?.width && img.height && !texture.userData.previewFor) {
    const url = img.currentSrc || img.src || '';
    const factor = info.ratio / (img.width / img.height);
    // Only the abstract, text-free wings can bleed. Typography stays entirely
    // inside the panel, with the edge pixels carried into the narrow margins.
    const fit = wing && /kv_(prismatic|vortex)_[LR][1-4]\.webp/i.test(url)
      ? Math.min : Math.max;
    sx = fit(1, factor);
    sy = fit(1, 1 / factor);
  }
  if (sx === info.sx && sy === info.sy) return;
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (info.original.getX(i) - 0.5) * sx + 0.5,
      (info.original.getY(i) - 0.5) * sy + 0.5);
  }
  uv.needsUpdate = true;
  info.sx = sx;
  info.sy = sy;
}
