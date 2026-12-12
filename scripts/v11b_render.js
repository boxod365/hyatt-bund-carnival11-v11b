import * as THREE from 'three';

// Object origins of the Blender export often sit at (0,0,0). Use geometry bounds.
// The exporter's fallback "ballroom" batches can contain disconnected geometry on
// the stair, in the foyer and even on B1. Never assign those by batch name alone.
const center = new THREE.Vector3();
const roomBounds = new THREE.Box3();
const regionNames = ['exterior', 'lobby', 'corridor', 'ballroom', 'cocktail'];
const batchPattern = /^SM_(?:Batch|RoofCut)_ballroom_/;
const spatialRoom = (box) => {
  const p = box.getCenter(center);
  if ((p.z > 34 && (p.y < -1.5 || box.min.y < -3.5)) || (p.z > 46 && p.y < 0)) return 'cocktail';
  // The jambs, closed F2 leaf and solid dividers are visible from both sides.
  // Keep their outward faces even when the ballroom has no visible portal.
  if (p.x > 8 && p.x < 36 && box.max.z > 14 && box.min.z > 10.8 && box.min.y > -.5) return 'corridor';
  if (p.x < -18.9 || p.x > 44 || p.z < -15) return 'exterior';
  if (p.x < -1.2 || p.z > 27) return 'lobby';
  if (p.z > 16.7 - 0.1 * Math.max(0, p.x - 15)) return 'corridor';
  return 'ballroom';
};

export function locateRoom(mesh) {
  if (mesh.userData.room) return mesh.userData.room;
  for (let o = mesh; o; o = o.parent) {
    const n = o.name;
    if (batchPattern.test(n)) break;
    if (/^(SM_Ext_|SM_(?:Batch|RoofCut)_ext_)/.test(n)) return 'exterior';
    if (/^(SM_(?:(?:Batch|RoofCut)_b1_|B1_|LL_|VIP1_)|LED_(?:B1|LL)_)/i.test(n)) return 'cocktail';
    if (/^(SM_(?:(?:Batch|RoofCut)_lobby_|Lobby_|Atrium_)|LED_Lobby_|SM_ScaleHuman_Lobby)/i.test(n))
      return 'lobby';
    if (
      /^(SM_(?:(?:Batch|RoofCut)_foyer_|Foyer_|Beni_|Bay\d|IZ1_)|LED_Foyer_|IZ1|SM_ScaleHuman_(?:Beni|Foyer|Mag))/i.test(
        n,
      )
    )
      return 'corridor';
    if (/^(Hero_LED|V11B_|Stage|SM_(?:Stage|Seat_|Backlight|VIP_SideTable|FOH_)|Mesh_Seat_)/.test(n))
      return 'ballroom';
  }
  return spatialRoom(roomBounds.setFromObject(mesh));
}

// Recover connected islands of a baked mesh before making any new batches.
// Weld coincident positions for adjacency only: UV seams and hard normals in the
// drawable geometry remain exactly as authored.
function islands(mesh) {
  const g = mesh.geometry,
    pos = g.attributes.position,
    idx = g.index;
  const parent = Int32Array.from({ length: pos.count }, (_, i) => i);
  const root = (i) => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const weld = new Map();
  for (let i = 0; i < pos.count; i++) {
    const key = [pos.getX(i), pos.getY(i), pos.getZ(i)].map((v) => Math.round(v * 10000)).join('/');
    if (weld.has(key)) parent[i] = weld.get(key);
    else weld.set(key, i);
  }
  const end = idx ? idx.count : pos.count;
  const at = idx ? (i) => idx.getX(i) : (i) => i;
  for (let i = 0; i < end; i += 3) {
    const a = root(at(i));
    parent[root(at(i + 1))] = a;
    parent[root(at(i + 2))] = a;
  }
  const parts = new Map(),
    v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const k = root(i);
    if (!parts.has(k)) parts.set(k, { box: new THREE.Box3(), indices: [] });
    parts.get(k).box.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld));
  }
  for (let i = 0; i < end; i += 3) parts.get(root(at(i))).indices.push(at(i), at(i + 1), at(i + 2));
  return [...parts.values()];
}

export function unpackLegacyRooms(mesh) {
  // A few explicitly named lobby shell batches also contain the lower stair enclosure.
  const hasLowerLanding =
    /^SM_(?:Batch|RoofCut)_(?:lobby|foyer)_/.test(mesh.name) && roomBounds.setFromObject(mesh).min.y < -2.2;
  if (!batchPattern.test(mesh.name) && !hasLowerLanding) return [mesh];
  const byRoom = new Map();
  const lens = mesh.material.name.includes('Backlight_Lens');
  // Preserve the surveyed slim rail and arms. Remove the rectangular legacy
  // housings only at the exact elevation of the original 16 lamp centres.
  let dropped=0;
  if (lens && batchPattern.test(mesh.name)) return [];
  for (const part of islands(mesh)) {
    if(mesh.material.name==='M_Matte_CharcoalSteel' && Math.abs((part.box.min.y+part.box.max.y)*.5-5.795)<.003 &&
       part.box.min.x>0 && part.box.max.x<4.5 && part.box.min.z>-7.7 && part.box.max.z<7.7){
        dropped++; continue;
    }
    const lower = part.box.min.y < -2.2 && part.box.max.z > 34;
    const room = hasLowerLanding
      ? lower
        ? 'cocktail'
        : mesh.name.includes('_lobby_')
          ? 'lobby'
          : 'corridor'
      : spatialRoom(part.box);
    if (!byRoom.has(room)) byRoom.set(room, []);
    const list = byRoom.get(room);
    for (const i of part.indices) list.push(i);
    if (lens) (mesh.userData.fixtureCenters ||= []).push(part.box.getCenter(new THREE.Vector3()));
  }
  if (dropped) mesh.userData.replacedBars=dropped;
  if (!dropped && byRoom.size === 1) {
    mesh.userData.room = byRoom.keys().next().value;
    return [mesh];
  }
  // Compact vertex attributes too. Unused vertices would expand frustum bounds.
  return [...byRoom].map(([room, indices]) => {
    const geo = new THREE.BufferGeometry(),
      remap = new Map();
    const compact = indices.map((i) => {
      if (!remap.has(i)) remap.set(i, remap.size);
      return remap.get(i);
    });
    for (const [name, attr] of Object.entries(mesh.geometry.attributes)) {
      const array = new Float32Array(remap.size * attr.itemSize);
      for (const [src, dst] of remap) {
        for (let j = 0; j < attr.itemSize; j++) array[dst * attr.itemSize + j] = attr.getComponent(src, j);
      }
      geo.setAttribute(name, new THREE.BufferAttribute(array, attr.itemSize));
    }
    geo.setIndex(compact);
    const piece = mesh.clone(false);
    piece.geometry = geo;
    piece.userData.room = room;
    mesh.parent.add(piece);
    piece.updateMatrixWorld();
    return piece;
  });
}

export function seatIdentity(mesh) {
  for (let o = mesh; o; o = o.parent) {
    const m = /^SM_Seat_R(\d+)/.exec(o.name);
    if (m) return { node: o, segment: Math.floor((Number(m[1]) - 1) / 3) };
    if (/^SM_Seat_/.test(o.name)) return { node: o, segment: 0 };
  }
  return null;
}

export function visibleFromRoot(obj) {
  while (obj) {
    if (!obj.visible) return false;
    obj = obj.parent;
  }
  return true;
}

// Side planes through the viewer and the four corners of a real architectural
// opening. An object is culled only if its complete world AABB lies outside a
// plane. A margin covers door trim, animated gestures and the stair threshold.
class Doorway {
  constructor(x, z, halfWidth, angle, height) {
    const dx = Math.cos(angle) * halfWidth,
      dz = Math.sin(angle) * halfWidth;
    this.corners = [
      new THREE.Vector3(x - dx, -0.36, z - dz),
      new THREE.Vector3(x + dx, -0.36, z + dz),
      new THREE.Vector3(x + dx, height, z + dz),
      new THREE.Vector3(x - dx, height, z - dz),
    ];
    this.center = new THREE.Vector3(x, height * 0.5, z);
    this.box = new THREE.Box3().setFromPoints(this.corners).expandByScalar(0.42);
    this.planes = this.corners.map(() => new THREE.Plane());
    this.near = false;
  }
  project(eye, frustum) {
    this.near = this.box.distanceToPoint(eye) < 2.8;
    if (this.near) return true;
    if (!frustum.intersectsBox(this.box)) return false;
    for (let i = 0; i < 4; i++) {
      const plane = this.planes[i].setFromCoplanarPoints(eye, this.corners[i], this.corners[(i + 1) % 4]);
      if (plane.distanceToPoint(this.center) < 0) plane.negate();
    }
    return true;
  }
  canSee(box) {
    if (this.near) return true;
    return this.planes.every((plane) => {
      const n = plane.normal;
      return (
        n.x * (n.x < 0 ? box.min.x : box.max.x) +
          n.y * (n.y < 0 ? box.min.y : box.max.y) +
          n.z * (n.z < 0 ? box.min.z : box.max.z) +
          plane.constant >
        -0.22
      );
    });
  }
}

export class VenueRooms {
  constructor(venue) {
    this.groups = {};
    for (const room of regionNames) {
      const group = new THREE.Group();
      group.name = 'Room_' + room;
      group.userData.room = room;
      venue.add(group);
      this.groups[room] = group;
    }
    this.glasses = [];
    this.eye = new THREE.Vector3();
    this.viewOrigin = new THREE.Vector3(Infinity, Infinity, Infinity);
    this.state = '';
    this.cameraRotation = new THREE.Quaternion();
    this.frustum = new THREE.Frustum();
    this.clipMatrix = new THREE.Matrix4();
    this.doors = [new Doorway(11.83, 15.85, 1.95, 0.119, 3.8), new Doorway(28.82, 14.66, 2.0, -0.358, 3.8)];
    this.lobbyDoor = new Doorway(-1.45, 23.3, 5.4, Math.PI / 2, 8.1);
    this.portals = null;
    this.stairOpening = new THREE.Box3(
      new THREE.Vector3(9.05, -0.12, 37.75),
      new THREE.Vector3(13.95, 0.2, 42.65),
    );
  }
  add(object, room) {
    this.groups[room].add(object);
    object.userData.room = room;
    const m = object.material;
    if (!m || !(m.transmission > 0)) return;
    const low = m.clone();
    low.name = m.name + '_Distance';
    low.transmission = 0;
    low.transparent = true;
    low.depthWrite = false;
    const bounds = new THREE.Box3().setFromObject(object);
    // Thin glazing is alpha-composited. Reserve refraction for near-field cut glass.
    const radius = /Fluted|Reeded/.test(m.name) ? 3.8 : /Atrium|Glass_2F|Skylight|Smoked/.test(m.name) ? 0 : 1.45;
    if (m.userData.keepPBR) probeMaterials.add(low);
    // Crystal tableware is baked as one room-wide mesh. Keep each separate pane
    // or goblet's physical envelope for the near-view test, including behind-camera rejection.
    const fragments =
      bounds.getSize(new THREE.Vector3()).length() > 3 ? islands(object).map((part) => part.box) : [bounds];
    this.glasses.push({ object, room, high: m, low, fragments, radius });
    object.material = low;
  }
  update(zone, camera, scale, unmasked, transit, whiteClay) {
    this.eye.copy(camera.position).divideScalar(scale);
    const state = [zone, unmasked, transit, whiteClay, camera.aspect, scale].join('/');
    if (
      state === this.state &&
      this.eye.distanceToSquared(this.viewOrigin) < 0.01 &&
      this.cameraRotation.angleTo(camera.quaternion) < 0.025
    )
      return false;
    camera.updateMatrixWorld();
    this.clipMatrix
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .scale(new THREE.Vector3(scale, scale, scale));
    this.frustum.setFromProjectionMatrix(this.clipMatrix);
    if (!this.portals) {
      this.portals = [];
      for (const name of ['ballroom', 'lobby', 'corridor']) {
        const roomGroup = this.groups[name];
        for (const child of roomGroup.children.slice()) {
          // Exterior window-facing shells stay available even when looking
          // obliquely down the glazed corridor. Only screen interior contents.
          if (
            name !== 'ballroom' &&
            !/AnimHuman|Checkin|Totem|Beni|IZ1|Foyer_CheckIn|MagBox|VIPEntry/.test(child.name)
          )
            continue;
          if (child.name === 'AnimBeniRobot_01') continue;
          const box = new THREE.Box3().setFromObject(child);
          if (box.isEmpty()) continue;
          box.expandByScalar(0.42);
          const mask = new THREE.Group();
          mask.name = 'PortalVisibility_' + name;
          roomGroup.add(mask);
          mask.add(child);
          this.portals.push({ name, mask, box });
        }
      }
    }
    const ballroomDoors = this.doors.filter((door) => door.project(this.eye, this.frustum));
    const lobbyDoorVisible = this.lobbyDoor.project(this.eye, this.frustum);
    this.cameraRotation.copy(camera.quaternion);
    let changed = false;
    this.state = state;
    this.viewOrigin.copy(this.eye);
    const room = zone === 'foyer' ? 'corridor' : zone;
    // Keep the lobby and both ends of the stair visible while traversing the landing.
    const stair = Math.hypot(this.eye.x - 11.5, this.eye.z - 40.2) < 5.4;
    // No line of sight to the indoor displays from the river.
    const openAir = room === 'exterior' && (this.eye.y > 17);
    const porch = Math.hypot(this.eye.x + 23, this.eye.z - 32) < 27;
    for (const [key, group] of Object.entries(this.groups)) {
      let visible = unmasked || transit || room === 'overview' || key === room;
      if (['lobby', 'corridor'].includes(room)) visible ||= key !== 'cocktail' || stair;
      if (room === 'cocktail')
        visible ||= (stair || this.eye.z < 46) && (key === 'lobby'||key==='corridor') && this.frustum.intersectsBox(this.stairOpening);
      if (room === 'exterior')
        visible ||= !openAir && (key === 'lobby' || (porch && key === 'corridor'));
      if (room === 'ballroom') visible ||= key === 'corridor' && (ballroomDoors.length > 0 || this.eye.z > 7);
      if (unmasked && !transit && room !== 'overview') visible = room === key;
      if (group.visible !== visible) {
        group.visible = visible;
        changed = true;
      }
    }
    for (const item of this.portals) {
      let visible = true;
      if (!unmasked && !transit) {
        if ((room === 'corridor' || room === 'lobby') && item.name === 'ballroom')
          visible = (room==='corridor' && this.eye.x<7 && item.box.min.x<8) || ballroomDoors.some((door) => door.canSee(item.box));
        else if (room === 'corridor' && item.name === 'lobby')
          visible = lobbyDoorVisible && this.lobbyDoor.canSee(item.box);
        else if (room === 'ballroom' && item.name === 'corridor')
          visible = ballroomDoors.some((door) => door.canSee(item.box));
      }
      if (item.mask.visible !== visible) {
        item.mask.visible = visible;
        changed = true;
      }
    }
    if (whiteClay) return changed;
    for (const g of this.glasses) {
      const near =
        !transit &&
        !unmasked &&
        this.groups[g.room].visible &&
        visibleFromRoot(g.object) &&
        g.fragments.some((b) => b.distanceToPoint(this.eye) < g.radius && this.frustum.intersectsBox(b));
      g.object.material = near ? g.high : g.low;
    }
    return changed;
  }
}

const tiles = new Map();
function microNormal(kind) {
  if (tiles.has(kind)) return tiles.get(kind);
  const size = 64,
    h = new Float32Array(size * size),
    bytes = new Uint8Array(size * size * 4);
  const at = (x, y) => ((y + size) % size) * size + ((x + size) % size);
  let seed = 27183;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = seed / 4294967296 - 0.5,
        u = (x / size) * 2 * Math.PI,
        v = (y / size) * 2 * Math.PI;
      h[at(x, y)] =
        kind === 'weave'
          ? 0.76 * Math.sin(u * 14) * (0.6 + 0.4 * Math.cos(v * 8)) + 0.64 * Math.sin(v * 16) + noise * 0.18
          : kind === 'wood'
            ? Math.sin(u * 10 + 0.65 * Math.sin(v) + 0.16 * Math.sin(v * 3)) + noise * 0.15
            : kind === 'flutes'
              ? 1.8 * Math.sin(u * 6)
              : kind === 'stone'
                ? noise * 0.5 + 0.25 * Math.sin(u * 2 + Math.sin(v * 3))
                : noise * 1.1;
    }
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const dx = h[at(x - 1, y)] - h[at(x + 1, y)],
        dy = h[at(x, y - 1)] - h[at(x, y + 1)];
      const l = Math.hypot(dx, dy, 1),
        i = at(x, y) * 4;
      bytes[i] = Math.round((dx / l + 1) * 127.5);
      bytes[i + 1] = Math.round((dy / l + 1) * 127.5);
      bytes[i + 2] = Math.round((1 / l + 1) * 127.5);
      bytes[i + 3] = 255;
    }
  const tex = new THREE.DataTexture(bytes, size, size);
  tex.name = 'MicroNormal_' + kind;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.channel = 1;
  tex.needsUpdate = true;
  tiles.set(kind, tex);
  return tex;
}

// Project a separate metre-scaled detail UV set. Existing artwork UVs stay intact.
export function addDetailUV(mesh) {
  const mat = mesh.material,
    density = mat.userData.detailDensity;
  if (!density) return;
  const geo = (mesh.geometry = mesh.geometry.clone());
  const pos = geo.attributes.position,
    normal = geo.attributes.normal,
    uv = new Float32Array(pos.count * 2);
  const v = new THREE.Vector3(),
    n = new THREE.Vector3(),
    normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    if (normal) n.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix);
    else n.set(0, 1, 0);
    const vertical = Math.abs(n.y) < 0.64;
    uv[i * 2] = (vertical && Math.abs(n.x) > Math.abs(n.z) ? v.z : v.x) * density;
    uv[i * 2 + 1] = (vertical ? v.y : v.z) * density;
  }
  geo.setAttribute('uv1', new THREE.BufferAttribute(uv, 2));
}

const materialLibrary = new Map();
export const probeMaterials = new Set();
function physicalCopy(base) {
  if (base.isMeshPhysicalMaterial) return base.clone();
  const m = new THREE.MeshPhysicalMaterial();
  THREE.MeshStandardMaterial.prototype.copy.call(m, base);
  return m;
}
export function finishMaterial(obj, name, room) {
  const mat = obj.material,
    node = obj.name;
  if (!mat.isMeshStandardMaterial) return;
  let type;
  if (name === 'M_Ext_V3_HyattGlass') type = 'hotelFacade';
  else if (name === 'M_Ext_HuangpuRiver') type = 'river';
  else if (/^M_Carpet_|Lobby_Rug_Ivory/.test(name)) type = 'carpet';
  else if (name === 'M_V2_ObsidianSatin' && room === 'cocktail') type = 'barDeck';
  else if (name === 'M_B1_WaterRipple_Steel') type = 'ripple';
  else if (name === 'M_Wall_Limestone_Cream' || name === 'M_Wall_Limestone_TaupeBand') type = 'limestone';
  else if (/Walnut|Wood_Mahogany|OakLouver/.test(name)) type = 'wood';
  else if (/NeroMarquina|Marble|Stone_Beige|Floor_Lobby_DarkStone|Plinth_BlackStone/.test(name))
    type =
      /Table|Desk|Ledge/i.test(node) || /NeroMarquina|V2_Calacatta|LuxTable/.test(name) ? 'table' : 'floor';
  else if (name === 'M_Stage_ObsidianLacquer') type = 'deck';
  else if (name === 'M_Stage_WarmObsidianSatin') type = 'step';
  else if (/FlutedGoldGlass|ReededWarmGold/.test(name)) type = 'flutes';
  else if (/ChampagneGold|ChampagneBrass/.test(name) && room === 'cocktail') type = 'gold';
  else if (/Beni_Rubber(Dark|Mat)/.test(name)) type = 'epdm';
  else if (/Beni_WhiteABS|Beni_GlossBlack/.test(name)) type = 'abs';
  else if (/Beni_Tire/.test(name)) type = 'tire';
  else if (/Beni_Lens/.test(name)) type = 'lens';
  else if (/MagnetCard|MagnetEdge/.test(name)) type = 'magnet';
  else if (/SkylineCool|SkylineWarm|TowerGlassLit/.test(name)) type = 'skyline';
  if (!type) return;
  const key = [mat.uuid, type, room].join('/');
  if (materialLibrary.has(key)) {
    obj.material = materialLibrary.get(key);
    return;
  }
  const m = physicalCopy(mat);
  const detail = (kind, strength, density) => {
    m.normalMap = microNormal(kind);
    m.normalScale.setScalar(strength);
    m.userData.detailDensity = density;
  };
  m.userData.keepPBR = true;
  if (type === 'hotelFacade') {
    // This is a photographic curtain-wall skin over a solid tower, with windows
    // already baked into its emissive texture. Give it an opaque backing.
    m.transparent = false;
    m.opacity = 1;
    m.depthWrite = true;
    m.transmission = 0;
    m.metalness = 0.37;
    m.roughness = 0.28;
    m.envMapIntensity = 0.5;
  }
  if (type === 'river') {
    m.color.set('#204765');
    m.emissive.set('#132d41');
    m.emissiveIntensity = 0.55;
    m.metalness = 0.24;
    m.clearcoat = 0.45;
    m.clearcoatRoughness = 0.17;
    m.envMapIntensity = 0.65;
  }
  if (type === 'carpet') {
    m.roughness = 0.94;
    m.envMapIntensity = 0.085;
    m.metalness = 0;
    if (name === 'M_Carpet_Ballroom') m.color.multiplyScalar(.72);
    if (name === 'M_Carpet_B1') m.color.set('#929daa');
    detail('weave', 0.19, 1.6);
  }
  if (type === 'wood') {
    m.roughness = 0.51;
    m.metalness = 0.0;
    m.clearcoat = 0.12;
    m.clearcoatRoughness = 0.36;
    m.envMapIntensity = 0.46;
    m.color.multiplyScalar(.90);
    detail('wood', 0.115, 1.9);
  }
  if (type === 'floor' || type === 'table') {
    m.roughness = type === 'floor' ? 0.31 : 0.20;
    m.metalness = 0.015;
    m.envMapIntensity = 0.44;
    detail('stone', 0.08, 2.3);
    if (name === 'M_Floor_Lobby_DarkStone') {
      m.roughness = 0.205;
      m.envMapIntensity = .24;
      installMirror(m, 'lobby');
    }
  }
  if (type === 'limestone') {
    m.roughness=.57;
    m.envMapIntensity=.32;
    detail('stone', .085, 2.9);
  }
  if (type === 'ripple') {
    m.roughness=.24;
    m.metalness=.77;
    m.envMapIntensity=.78;
    detail('stone', .18, .92);
  }
  if (type === 'barDeck') {
    m.roughness=.26;
    m.envMapIntensity=.42;
    m.metalness=.08;
    installMirror(m, 'cocktail');
  }
  if (type === 'step') {
    m.roughness = 0.6;
    m.metalness = 0.04;
    m.clearcoat = 0.04;
    m.envMapIntensity = 0.22;
  }
  if (type === 'flutes') {
    m.color.set('#ebc58c');
    m.roughness = 0.23;
    m.metalness = 0.11;
    m.emissiveIntensity = 0.1;
    m.transparent = true;
    m.opacity = 0.63;
    m.depthWrite = false;
    m.clearcoat = 0.45;
    m.clearcoatRoughness = 0.18;
    m.envMapIntensity = 0.86;
    detail('flutes', 0.36, 5.8);
  }
  if (type === 'gold') {
    m.metalness = 0.9;
    m.roughness = 0.3;
    m.envMapIntensity = 0.94;
  }
  if (type === 'epdm' || type === 'tire') {
    m.roughness = type === 'epdm' ? 0.84 : 0.88;
    m.metalness = 0;
    m.emissiveIntensity = 0.1;
    m.envMapIntensity = 0.18;
    detail('grain', 0.32, 6.5);
  }
  if (type === 'abs') {
    m.metalness = 0.015;
    m.roughness = 0.42;
    m.clearcoat = 0.14;
    m.clearcoatRoughness = 0.34;
    m.envMapIntensity = 0.52;
  }
  if (type === 'lens') {
    m.metalness = 0.05;
    m.roughness = 0.11;
    m.clearcoat = 0.83;
    m.clearcoatRoughness = 0.1;
    m.envMapIntensity = 1.03;
  }
  if (type === 'magnet') {
    m.roughness = 0.56;
    m.metalness = 0.025;
    m.clearcoat = 0.06;
    m.envMapIntensity = 0.44;
  }
  if (type === 'skyline') {
    m.color.multiplyScalar(0.69);
    m.emissiveIntensity *= 0.68;
    m.envMapIntensity = 0.58;
  }
  obj.material = m;
  materialLibrary.set(key, m);
  probeMaterials.add(m);
}

export function useProbe(texture) {
  for (const m of probeMaterials)
    if (m.envMap !== texture) {
      const first = !m.envMap;
      m.envMap = texture;
      if (first) m.needsUpdate = true;
    }
}

// Prismatic and vortex fallback swatches. HD/LQIP samplers replace the swatches
// with the lower ribbon of the actual artwork immediately after it is bound.
const samplesByKV = {
  prismatic: ['#4575b9', '#5299df', '#649dcc', '#487bb0', '#788db1', '#eb9256'],
  vortex: ['#c9e629', '#6ad91c', '#00b4b0', '#269773', '#adce20', '#dee935'],
};
const strips = new Map();
const screenPalette = Array.from({ length: 6 }, () => new THREE.Color());
const bandWidth = 128,
  bandHeight = 48;
const bandPixels = new Uint8Array(bandWidth * bandHeight * 4);
const bandTexture = new THREE.DataTexture(bandPixels, bandWidth, bandHeight);
bandTexture.colorSpace = THREE.SRGBColorSpace;
bandTexture.channel = 2;
bandTexture.minFilter = bandTexture.magFilter = THREE.LinearFilter;
bandTexture.name = 'KV lower edge reflected on the stage';
let bandSignature = '';

function refreshBand(palette) {
  const signature = palette.map((color) => color.getHexString()).join('');
  if (signature === bandSignature) return;
  bandSignature = signature;
  const mixed = new THREE.Color();
  for (let y = 0; y < bandHeight; y++)
    for (let x = 0; x < bandWidth; x++) {
      const span = (x + 0.5) / bandWidth;
      const dz = Math.abs(span - 0.5) * 2;
      const deckX = 1.0 + ((y + 0.5) / bandHeight) * 6;
      const setback = deckX - (1.13 + 3.62 * dz * dz);
      const widthFall = 1 - THREE.MathUtils.smoothstep(dz, 0.84, 1.03);
      const depthFall =
        Math.exp(-Math.max(setback, 0) * 0.9) * THREE.MathUtils.smoothstep(setback, -0.1, 0.38);
      const u = span * 5,
        i = Math.floor(u),
        offset = 4 * (y * bandWidth + x);
      mixed
        .copy(palette[i])
        .lerp(palette[i + 1], u - i)
        .multiplyScalar(widthFall * depthFall * 0.26)
        .convertLinearToSRGB();
      bandPixels[offset] = Math.round(mixed.r * 255);
      bandPixels[offset + 1] = Math.round(mixed.g * 255);
      bandPixels[offset + 2] = Math.round(mixed.b * 255);
      bandPixels[offset + 3] = 255;
    }
  bandTexture.needsUpdate = true;
}
export function updateSpill(kv, texture) {
  if (texture?.image && !strips.has(kv + texture.uuid)) {
    const c = document.createElement('canvas');
    c.width = 72;
    c.height = 12;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const im = texture.image;
    if (im.width && im.height) {
      ctx.drawImage(im, 0, im.height * 0.67, im.width, im.height * 0.28, 0, 0, c.width, c.height);
      const pixels = ctx.getImageData(0, 0, c.width, c.height).data,
        colors = [],
        t = new THREE.Color();
      for (let block = 0; block < 6; block++) {
        const sum = new THREE.Color(0, 0, 0);
        for (let y = 0; y < c.height; y++)
          for (let x = block * 12; x < (block + 1) * 12; x++) {
            const i = (y * c.width + x) * 4;
            sum.add(
              t.setRGB(pixels[i] / 255, pixels[i + 1] / 255, pixels[i + 2] / 255, THREE.SRGBColorSpace),
            );
          }
        colors.push(sum.multiplyScalar(1 / 144));
      }
      strips.set(kv, colors);
      strips.set(kv + texture.uuid, true);
    }
  }
  const palette = screenPalette,
    sampled = strips.get(kv),
    fallback = samplesByKV[kv] || samplesByKV.prismatic;
  for (let i = 0; i < 6; i++) {
    palette[i].set(fallback[i]);
    if (sampled) palette[i].lerp(sampled[i], 0.73);
  }
  refreshBand(palette);
  return palette;
}

// The diffuse spill and the live specular image are separate. Trace only the
// screen, using the surveyed curve at 1:1. No second render of the auditorium.
const mirrors = new Map();
export function bindMirror(zone, texture) {
  const u = mirrors.get(zone);
  if (u) u.value = texture;
}
function installMirror(material, zone) {
  if (!mirrors.has(zone)) mirrors.set(zone, { value: null });
  const projection = {
    ballroom: `
      // Positive exit from the cylinder containing the observer's mirror point.
      vec2 d = ray.xz;
      vec2 q = P.xz - vec2(12.043, 0.);
      float b = dot(q,d);
      float a = max(dot(d,d),1e-5);
      float t = (-b + sqrt(max(0.,b*b-a*(dot(q,q)-116.813))))/a;
      vec3 Q = P + ray*t;
      vec2 st = vec2(.5 - atan(Q.z, 12.043-Q.x)/1.66545, 1. - (Q.y-.52)/5.);
      float strength = .62 * smoothstep(.485,.496,P.y);
    `,
    lobby: `
      float t = (-4.656-P.x)/max(ray.x,.001);
      vec3 Q = P + ray*t;
      vec2 st = vec2(.5 + (Q.z-26.81)/4., 1. - (Q.y-.40)/3.);
      float strength = .24 * smoothstep(.02,.32,ray.x) * (1.-smoothstep(1.6,7.,t));
    `,
    cocktail: `
      float t = (65.294-P.z)/max(ray.z,.001);
      vec3 Q = P + ray*t;
      vec2 st = vec2(.5 - (Q.x-15.25)/6.4, 1. - (Q.y+3.96)/2.6);
      float strength = .44 * smoothstep(62.6,63.,P.z) * smoothstep(.1,.4,ray.z);
    `,
  }[zone];
  material.customProgramCacheKey = () => 'screen-reflection-' + zone;
  material.onBeforeCompile = shader => {
    shader.uniforms.reflectedArt = mirrors.get(zone);
    shader.vertexShader = 'varying vec3 mirrorPoint,mirrorEye;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', `
      #include <project_vertex>
      float sceneScale = max(.01,length(modelMatrix[0].xyz));
      mirrorPoint = (modelMatrix*vec4(transformed,1.)).xyz / sceneScale;
      mirrorEye = cameraPosition / sceneScale;`);
    shader.fragmentShader = 'varying vec3 mirrorPoint,mirrorEye; uniform sampler2D reflectedArt;\n' +
      shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        {
          vec3 P = mirrorPoint;
          vec3 ray = normalize(P - mirrorEye);
          ray.y = -ray.y;
          ${projection}
          vec2 border = min(st,1.-st);
          float mask = smoothstep(0.,.014,min(border.x,border.y)) * step(.0,t)
             * smoothstep(.86,.998, dot(normalize(mat3(viewMatrix)*vec3(0.,1.,0.)), normal));
          float fresnel = .25+.75*pow(1.-clamp(ray.y,0.,1.),4.);
          vec3 led = texture2D(reflectedArt, clamp(st,0.,1.), 2.65).rgb;
          totalEmissiveRadiance += led * strength * mask * fresnel;
        }`);
  };
}
export function installScreenReflection(material, geometry) {
  const pos = geometry.attributes.position,
    normals = geometry.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const top = pos.getY(i) > 0.47 && normals.getY(i) > 0.4;
    uv[2 * i] = top ? (pos.getZ(i) + 8.08) / 16.16 : 0;
    uv[2 * i + 1] = top ? (pos.getX(i) - 1.0) / 6.0 : 0;
  }
  geometry.setAttribute('uv2', new THREE.BufferAttribute(uv, 2));
  material.emissive.setScalar(1);
  material.emissiveMap = bandTexture;
  installMirror(material, 'ballroom');
}

export function acrylicInk(m) {
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying float acrylicFresnel;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      float nv=abs(dot(normalize(normalMatrix*normal),normalize(-mvPosition.xyz)));
      acrylicFresnel=.04+.96*pow(1.-clamp(nv,0.,1.),5.);`,
      );
    s.fragmentShader =
      'varying float acrylicFresnel;\n' +
      s.fragmentShader.replace(
        '#include <alphatest_fragment>',
        `
      #ifdef USE_MAP
      vec2 edgeDist=min(vMapUv,1.-vMapUv);
      float edge=1.-smoothstep(.001,.007,min(edgeDist.x,edgeDist.y));
      float glint=edge*(.23+.77*acrylicFresnel);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.70,.90,1.),glint);
      diffuseColor.a=max(diffuseColor.a,glint*.77);
      #endif
      #include <alphatest_fragment>`,
      );
  };
  m.customProgramCacheKey = () => 'v11b_acrylic_ink';
}

export function instancedHalos(group, geometry, material, centers, aim, offset) {
  if (!centers.length) return;
  const halo = new THREE.InstancedMesh(geometry, material, centers.length),
    pivot = new THREE.Object3D(),
    dir = new THREE.Vector3();
  centers.forEach((c, i) => {
    dir.subVectors(aim, c).normalize();
    pivot.position.copy(c).addScaledVector(dir, offset);
    pivot.lookAt(aim);
    pivot.updateMatrix();
    halo.setMatrixAt(i, pivot.matrix);
  });
  halo.name = 'Instanced_' + group.name;
  halo.computeBoundingSphere();
  group.add(halo);
}

export function buildBeams(points, group) {
  if (!points.length) return null;
  const g = new THREE.ConeGeometry(0.60, 2.8, 12, 1, true);
  const m = new THREE.MeshBasicMaterial({
    color: '#ffe4b8',
    transparent: true,
    opacity: 0.052,
    depthTest: true,
    depthWrite: false,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
  });
  m.onBeforeCompile = (s) => {
    s.fragmentShader =
      'varying float beamAtten;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        'diffuseColor.a*=beamAtten;\n#include <opaque_fragment>',
      );
    s.vertexShader =
      'varying float beamAtten;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nbeamAtten=pow(clamp(position.y/2.8+.5,0.,1.),1.6);',
      );
  };
  const fixtures = points.slice().sort((a, b) => a.z - b.z);
  const beam = new THREE.InstancedMesh(g, m, 2),
    pivot = new THREE.Object3D();
  for (let i = 0; i < 2; i++) {
    const p = fixtures[Math.round((fixtures.length - 1) * [0.23, 0.77][i])];
    pivot.rotation.z = 0.26;
    pivot.position.copy(p).add(new THREE.Vector3(Math.sin(0.26) * 1.4, -Math.cos(0.26) * 1.4, 0));
    pivot.updateMatrix();
    beam.setMatrixAt(i, pivot.matrix);
  }
  beam.name = 'HotelLightCones';
  beam.computeBoundingSphere();
  group.add(beam);
  return beam;
}

// Project the two Beni tyre footprints onto the actual mat, hump or obstacle mesh.
export function createWheelContacts(ground, texture, group) {
  const geometry = new THREE.PlaneGeometry(0.24, 0.14);
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const contacts = new THREE.InstancedMesh(geometry, material, 2);
  contacts.name = 'BeniTyreContacts';
  contacts.frustumCulled = false;
  contacts.renderOrder = 2;
  group.add(contacts);
  const pivot = new THREE.Object3D(),
    ray = new THREE.Raycaster(),
    down = new THREE.Vector3(0, -1, 0);
  const up = new THREE.Vector3(0, 0, 1),
    n = new THREE.Vector3(),
    normMatrix = new THREE.Matrix3();
  const point = new THREE.Vector3(),
    inverseGroup = new THREE.Matrix4();
  return (foot, yaw) => {
    group.updateWorldMatrix(true, false);
    inverseGroup.copy(group.matrixWorld).invert();
    let gap = 0;
    for (let i = 0; i < 2; i++) {
      const lateral = i === 0 ? -0.205 : 0.205;
      point.set(foot.x - lateral * Math.sin(yaw), foot.y + 0.65, foot.z - lateral * Math.cos(yaw));
      point.applyMatrix4(group.matrixWorld);
      ray.set(point, down);
      const hit = ray.intersectObjects(ground, false)[0];
      if (hit) {
        n.copy(hit.face.normal).applyNormalMatrix(normMatrix.getNormalMatrix(hit.object.matrixWorld));
        if (n.y < 0) n.negate();
        pivot.position.copy(hit.point).applyMatrix4(inverseGroup).addScaledVector(n, 0.003);
        pivot.quaternion.setFromUnitVectors(up, n);
        gap = Math.max(0, foot.y - pivot.position.y);
        pivot.scale.setScalar(1 + gap);
      } else pivot.scale.setScalar(0);
      pivot.updateMatrix();
      contacts.setMatrixAt(i, pivot.matrix);
    }
    contacts.instanceMatrix.needsUpdate = true;
    material.opacity = 0.93 * Math.max(0.2, 1 - gap * 2.4);
  };
}

// Close the open back of the LL atrium only within its modeled footprint.
// Presentation infill, not a surveyed partition. No changes to portals, steps or floor area.
export function lineLowerAtrium(rooms, nonStage, merge) {
  const blocks = [[],[],[]];
  const box = (type,x,y,z,w,d,h) => blocks[type].push(new THREE.BoxGeometry(w,h,d).translate(x,z,-y));
  // The original LL slab ends at x = -2.5, 27.75 and y = -24, -44.
  box(0,12.625,-23.91,-2.22,30.6,.18,4.56);
  box(0,-2.59,-34,-2.22,.18,20,4.56);
  box(0,27.84,-34,-2.22,.18,20,4.56);
  box(0,1,-44.09,-2.22,7,.18,4.56);
  box(0,27.125,-44.09,-2.22,1.25,.18,4.56);
  box(0,4.41,-46.4,-2.22,.18,4.8,4.56);
  box(0,26.59,-46.4,-2.22,.18,4.8,4.56);
  box(0,6.14,-48.86,-2.66,3.45,.12,3.7);
  box(0,24.96,-48.86,-2.66,3.42,.12,3.7);
  for (let i=0;i<27;i++)box(1,-2.45+1.16*i,-24.08,-2.22,.11,.19,4.50);
  for (const x of [-2.42,27.67]) {
    for(let i=0;i<18;i++)box(1,x,-24.48-i*1.12,-2.22,.18,.11,4.50);
    box(2,x,-34,-.42,.22,20,.042);
  }
  box(2,12.62,-24.09,-.42,30.24,.22,.042);
  box(2,12.62,-24.09,-4.31,30.24,.22,.035);
  // Short apron at the last tread, extending over the decorative pool edge.
  box(0,12.86,-42.41,-4.486,2.38,2.37,.126);
  box(2,12.86,-43.588,-4.429,2.38,.022,.024);
  const mats=[new THREE.MeshStandardMaterial({color:0xae9378,roughness:.68}),
    new THREE.MeshStandardMaterial({color:0x4e2d1f,roughness:.47}),
    new THREE.MeshBasicMaterial({color:0xffcf88})];
  blocks.forEach((parts,i)=>{
    const mesh=new THREE.Mesh(merge(parts,false),mats[i]);
    parts.forEach(g=>g.dispose());
    mesh.name='LL_Atrium_Lining_CX_'+i;
    rooms.add(mesh,'cocktail');
    nonStage.push(mesh);
  });
}

// Restore three inset carpets truncated at the same world Y in the legacy export.
// Keep the panels within the jambs and reuse the batch and existing material.
export function alcoveFinish(mesh, merge) {
  const panels = [[11.80,-17.81,5.91,3.22,.14],[19.90,-18.02,5.98,2.56,.25],[28.33,-16.35,4.93,2.42,.34]];
  const parts = panels.map(([x,y,w,d,yaw])=>{
    const g = new THREE.BoxGeometry(w,.009,d);
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w*.35,uv.getY(i)*d*.35);
    return g.rotateY(yaw).translate(x,.0045,-y).applyMatrix4(mesh.matrixWorld.clone().invert());
  });
  mesh.geometry=merge(parts,false);
  parts.forEach(g=>g.dispose());
}
