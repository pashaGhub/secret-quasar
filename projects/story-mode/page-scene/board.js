// The notice board at the 'how' stop: the game's own board on the study's west wall, facing the market. Its
// frame is the cache's (kept as it is); what hung on it (curled sheets, pins) is collapsed out of the village
// mesh (world.js, BOARD_PAPERS) and replaced by a cork field, a title strip and three pinned notes. The words on
// them are DOM text pinned to the same field (anchors.js 'how-board'; layout from lines.js BOARD, shared with the
// page's CSS), so the sheets here carry no lettering.
//
// Measured on the GLB (ray casts, 4 cm grid; +x east, +z south): the wall face is x 17.0; the frame x 16.94-16.97,
// outer z -16.00 … -15.03, y 3.57 … 4.32; the field inside it z -15.89 … -15.11, y 3.68 … 4.21 at x 16.984.
import * as THREE from 'three';
import { BOARD } from './lines.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** the field inside the frame (the cork sits 4 mm in front of the game's backing) */
export const BOARD_FIELD = { center: V(16.98, 3.945, -15.5), width: 0.78, height: 0.53, normal: V(-1, 0, 0) };
/** how far the sheets stand off the cork (m); the DOM text lies on their face */
const SHEET = 0.011;
export const BOARD_TEXT = {
  center: BOARD_FIELD.center.clone().addScaledVector(BOARD_FIELD.normal, SHEET + 0.001),
  width: BOARD_FIELD.width,
  height: BOARD_FIELD.height,
  normal: BOARD_FIELD.normal,
};
/** the game's own sheets and pins on the board (centroids; the frame's inner lip lies outside this box) */
export const BOARD_PAPERS = new THREE.Box3(V(16.86, 3.695, -15.885), V(16.9835, 4.205, -15.115));
/** the text is on the notes wherever the camera's path can see the board: the street west of it and the ground in
 * front (from there no stall post or resident comes between; the DOM is drawn over the canvas) */
export const BOARD_ROOM = new THREE.Box3(V(10, 2, -16.7), V(16.95, 6, -12));
/** moonlight on the unlit sheets (a linear multiplier: the DOM ink over them keeps its contrast) */
const NIGHT = new THREE.Color(0.6, 0.66, 0.8);

function lcg(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function texture(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** a sheet of worn paper with a deckled outline (alpha) */
function paperTexture(w, h, seed) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const rnd = lcg(seed);
  const m = 8, pts = [];
  const edge = (x0, y0, x1, y1) => {
    const n = Math.max(8, Math.round(Math.hypot(x1 - x0, y1 - y0) / 18));
    for (let i = 0; i < n; i++) {
      const t = i / n, j = (rnd() - 0.5) * 6;
      const nx = y1 - y0, ny = x0 - x1, l = Math.hypot(nx, ny) || 1;
      pts.push([x0 + (x1 - x0) * t + (nx / l) * j, y0 + (y1 - y0) * t + (ny / l) * j]);
    }
  };
  edge(m, m, w - m, m); edge(w - m, m, w - m, h - m); edge(w - m, h - m, m, h - m); edge(m, h - m, m, m);
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.save();
  g.clip();
  const base = g.createLinearGradient(0, 0, w * 0.3, h);
  base.addColorStop(0, '#f1e2bd');
  base.addColorStop(0.6, '#e6d2a4');
  base.addColorStop(1, '#d3b987');
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 900; i++) {
    const x = rnd() * w, y = rnd() * h, l = 6 + rnd() * 26, a = (rnd() - 0.5) * 0.7;
    g.strokeStyle = rnd() < 0.5 ? 'rgba(120,85,45,0.06)' : 'rgba(255,248,225,0.09)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  for (let i = 0; i < 4; i++) {
    const x = rnd() * w, y = rnd() * h, r = 24 + rnd() * 70;
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, 'rgba(150,110,60,0.09)');
    s.addColorStop(1, 'rgba(150,110,60,0)');
    g.fillStyle = s;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // worn edges
  const wear = Math.min(w, h) * 0.09;
  const vig = (x0, y0, x1, y1) => {
    const v = g.createLinearGradient(x0, y0, x1, y1);
    v.addColorStop(0, 'rgba(110,70,30,0.42)');
    v.addColorStop(1, 'rgba(110,70,30,0)');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
  };
  vig(0, 0, 0, wear); vig(0, h, 0, h - wear); vig(0, 0, wear, 0); vig(w, 0, w - wear, 0);
  g.restore();
  return texture(c);
}

/** the cork field, with the frame's shade along its edges and each sheet's soft shadow */
function corkTexture(sheets, w = 1024) {
  const h = Math.round((w * BOARD_FIELD.height) / BOARD_FIELD.width);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const rnd = lcg(31);
  g.fillStyle = '#6b4a2c';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 5200; i++) {
    const x = rnd() * w, y = rnd() * h, r = 0.8 + rnd() * 2.6;
    const k = rnd();
    g.fillStyle = k < 0.45 ? 'rgba(40,24,10,0.22)' : k < 0.8 ? 'rgba(150,108,62,0.2)' : 'rgba(205,165,110,0.12)';
    g.beginPath(); g.ellipse(x, y, r * (0.7 + rnd()), r, rnd() * 3, 0, 7); g.fill();
  }
  // the frame stands proud of the field: shade inside its edges (the moon is high: more under the top rail)
  const shade = (x0, y0, x1, y1, a) => {
    const v = g.createLinearGradient(x0, y0, x1, y1);
    v.addColorStop(0, `rgba(12,8,5,${a})`);
    v.addColorStop(1, 'rgba(12,8,5,0)');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
  };
  shade(0, 0, 0, h * 0.16, 0.6); shade(0, 0, w * 0.06, 0, 0.4); shade(w, 0, w * 0.95, 0, 0.35); shade(0, h, 0, h * 0.94, 0.25);
  // sheet shadows
  for (const s of sheets) {
    const [fx, fy, fw, fh] = s.box;
    g.save();
    g.translate((fx + fw / 2) * w, (fy + fh / 2) * h);
    g.rotate(THREE.MathUtils.degToRad(s.roll));
    g.shadowColor = 'rgba(8,5,3,0.75)';
    g.shadowBlur = w * 0.014;
    g.shadowOffsetX = w * 0.004;
    g.shadowOffsetY = w * 0.007;
    g.fillStyle = '#2a1c10';
    g.fillRect((-fw / 2) * w + 5, (-fh / 2) * h + 5, fw * w - 10, fh * h - 10);
    g.restore();
  }
  return texture(c);
}

/** a cut-gem pin head: an octahedron with a shade per face */
function pinGeometry(r) {
  const geo = new THREE.OctahedronGeometry(r).toNonIndexed();
  geo.scale(1, 1, 0.7);
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  const shades = [1, 0.62, 0.8, 0.5, 0.9, 0.56, 0.72, 0.45];
  for (let i = 0; i < n; i++) {
    const s = shades[Math.floor(i / 3) % shades.length];
    col[i * 3] = s; col[i * 3 + 1] = s; col[i * 3 + 2] = s;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

/**
 * Build the board's new contents (the old sheets are hidden by world.js).
 * @param {THREE.Scene} scene
 * @returns {{ group: THREE.Group, dispose(): void }}
 */
export function createBoard(scene) {
  const F = BOARD_FIELD;
  const group = new THREE.Group();
  group.name = 'notice-board';
  // local frame: +x = the reading direction (south, screen right from the market), +y up, +z out of the board (west)
  group.position.copy(F.center);
  group.rotation.y = -Math.PI / 2;

  const sheets = [
    { box: BOARD.titleBox, roll: BOARD.titleRoll, pins: [-0.44, 0.44], seed: 11 },
    ...BOARD.notes.map((n, i) => ({ box: n.box, roll: n.roll, pins: [0], seed: 23 + i * 7 })),
  ];
  const owned = [];
  const basic = (map, extra = {}) => {
    const m = new THREE.MeshBasicMaterial({ map, toneMapped: false, ...extra });
    m.color.copy(NIGHT);
    owned.push(m, map);
    return m;
  };

  const cork = new THREE.Mesh(new THREE.PlaneGeometry(F.width, F.height), basic(corkTexture(sheets)));
  owned.push(cork.geometry);
  group.add(cork);

  const pinGeo = pinGeometry(0.0115);
  const pinMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#d8344e').multiply(NIGHT), vertexColors: true, toneMapped: false });
  owned.push(pinGeo, pinMat);

  sheets.forEach((s, i) => {
    const [fx, fy, fw, fh] = s.box;
    const w = fw * F.width, h = fh * F.height;
    const px = Math.round(1700 * w);
    const sheet = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      basic(paperTexture(Math.max(128, px), Math.max(96, Math.round((px * h) / w)), s.seed), { alphaTest: 0.5 }),
    );
    owned.push(sheet.geometry);
    sheet.position.set((fx + fw / 2 - 0.5) * F.width, (0.5 - fy - fh / 2) * F.height, SHEET + i * 0.0004);
    sheet.rotation.z = -THREE.MathUtils.degToRad(s.roll);
    group.add(sheet);
    for (const p of s.pins) {
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.set(p * w, h / 2 - Math.min(0.022, h * 0.3), 0.006);
      pin.rotation.z = 0.5 + i;
      sheet.add(pin);
    }
  });

  scene.add(group);
  return {
    group,
    dispose() {
      group.removeFromParent();
      for (const o of owned) o.dispose();
    },
  };
}
