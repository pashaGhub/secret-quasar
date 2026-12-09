// Draynor Village at night: the OSRS cut (draynor.glb) with one custom flat-shaded material, plus the
// props of the Wise Old Man's study (a code-built lectern, candles, the open tome and the Wise Old Man
// from scene.glb).
//
// Lighting is done in the village shader instead of three's lights, because nothing casts shadows:
//   - moon: cool directional key + bright blue hemisphere fill outside; switched off inside the study
//     (an interior box mask), so it never leaks through the walls
//   - door: a cool "spot" from the open front door onto the rug (the only moonlight that gets in)
//   - up to 4 warm/magic point lights (tome, scrying window, candles) that only light the interior
//   - blue exponential fog toward the horizon colour
// The tome, the Wise Old Man and the lectern are MeshStandardMaterials lit by three's own
// hemisphere + point lights, which mirror the shader's interior lights.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOON_DIR } from './sky.js';

import { BOARD_PAPERS } from './board.js';

export const DRAYNOR_URL = '/projects/story-mode/draynor.glb';
export const PROPS_URL = '/projects/story-mode/scene.glb';

/** Study geometry (GLB metres; docs/story-mode-draynor-notes.md). */
export const STUDY = {
  floor: 2.5625,
  ceiling: 4.4375,
  // interior mask box (slightly inside the wall centre lines)
  min: new THREE.Vector3(17.04, 2.3, -19.96),
  max: new THREE.Vector3(24.96, 4.44, -15.04),
  // the hero is the north corridor (between the middle-row bookcase, z −17.7, and the north wall's,
  // z −19.5), seen from its east end looking west: the lectern stands in the middle of it, its reader
  // side (`lecternFace`, unit) turned east to the camera
  lectern: new THREE.Vector3(21.88, 2.5625, -18.9),
  lecternFace: new THREE.Vector3(1, 0, 0),
  // the storyteller: at the east end of the middle row (its north face is z −17.875, its end x 22.92; the
  // floor papers east of him are left free), left foreground of the hero, in near-profile (body ~68°, head ~82°
  // from facing the camera), turned toward the window as if watching the video, his far (left) hand stroking
  // his beard (kept clear of the player, which is drawn over the canvas)
  wise: { pos: new THREE.Vector3(22.8, 2.5625, -18.27), ry: 2.9 },
  door: { hinge: 'wom_door', open: 1.75 },
  // the scrying window: a 16:9 quad hanging over the tome (it faces the hero camera head-on, see
  // mount.js); the DOM player is projected onto it (anchors.js)
  window: { center: new THREE.Vector3(21.76, 3.88, -18.9), width: 1.2 },
};
STUDY.window.height = STUDY.window.width * 9 / 16;
// the writing desk on the south wall, east of the stair top (the second stop; measured by ray casts, see
// docs/story-mode-draynor-notes.md): wood top y 3.3438 (0.781 m) over x 23.2–24.8, z −16.01…−15.35 (a hutch
// back 1.25 m high behind it, z −15.05…−15.3), a green leather inlay (2 mm proud, y 3.3457) over
// x 23.73–24.39, z −15.93…−15.43, and the orrery on its west end (x 23.37–23.73, top y 3.754).
// A parchment lies on the inlay, turned a little (`yaw`, about +y), read from the desk's front (north): its
// text runs west (screen right for a camera looking south) and its top edge is the far (south) edge. The
// line on it is DOM text pinned to the same quad (anchors.js, 'desk-page').
STUDY.desk = {
  top: 3.3438,
  inlayTop: 3.3457,
  parchment: { center: new THREE.Vector3(24.065, 3.3497, -15.69), width: 0.56, height: 0.38, yaw: -0.06 },
  inkpot: new THREE.Vector3(24.48, 3.3438, -15.66),
  candle: new THREE.Vector3(24.65, 3.3438, -15.45),
};
STUDY.desk.parchment.right = new THREE.Vector3(-1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), STUDY.desk.parchment.yaw);
// the map by the front door (the third stop): the game's own treasure map on the south wall, between the door
// casing (x ≤ 19.125) and the stair foot, measured from the GLB's triangles (untextured, vertex colours):
// a dark brown sheet x 19.234–19.836, y 3.750–4.242, folded into five vertical panels: the middle one flat
// (x 19.461–19.609, z −15.004), the two beside it slanting to z −15.031 at x 19.31 / 19.75, the outer two
// curling out to z −15.117 at the edges. Drawings (screen left = east = larger x, the camera looks south):
// a compass star (centre 19.672, 4.109; x 19.609–19.727, y 4.047–4.172) top left, a skull and crossbones
// (x 19.633–19.766, y 3.781–3.937) bottom left, a dashed route of five dashes zig-zagging down the middle
// (x 19.531–19.625, y 3.766–4.063, `dashes`), a long thin crack (x 19.40–19.52, full height) and a small one
// (x 19.336–19.44, y 3.83–3.95) on the right. The sentence on it is DOM text pinned to `text` (anchors.js
// 'map-page'): the free right half, x 19.33–19.61, y 3.77–4.235 (clear of the curled outer panel), a plane
// fitted to the two panels it lies on (normal turned 6.7° east). Its glowing route is map-glow.js.
STUDY.map = {
  text: {
    center: new THREE.Vector3(19.47, 4.0025, -15.0115),
    width: 0.28,
    height: 0.465,
    normal: new THREE.Vector3(0.117, 0, -0.993).normalize(),
  },
  /** the route's dashes, top to bottom; corners [a, b, c, d] in order round the dash: a–b its top end, c–d its
   * bottom end (the game's quads, 1/128 m grid) */
  dashes: [
    [[19.6172, 4.0625, -15.0156], [19.625, 4.0469, -15.0156], [19.5781, 4.0156, -15.0156], [19.5625, 4.0234, -15.0078]],
    [[19.5625, 4.0156, -15.0078], [19.5781, 4.0078, -15.0156], [19.5859, 3.9609, -15.0156], [19.5703, 3.9688, -15.0078]],
    [[19.5703, 3.9609, -15.0078], [19.5859, 3.9531, -15.0156], [19.5625, 3.8906, -15.0078], [19.5469, 3.8984, -15.0078]],
    [[19.5469, 3.8906, -15.0078], [19.5625, 3.8828, -15.0078], [19.5781, 3.8281, -15.0156], [19.5625, 3.8359, -15.0078]],
    [[19.5625, 3.8281, -15.0078], [19.5781, 3.8203, -15.0156], [19.5469, 3.7656, -15.0078], [19.5313, 3.7734, -15.0078]],
  ],
  /** the compass star's four blades (the game's triangles): the route's end, lit after the last dash */
  star: [
    [[19.6719, 4.1094, -15.0234], [19.7266, 4.125, -15.0313], [19.7266, 4.0938, -15.0313]],
    [[19.6875, 4.0469, -15.0234], [19.6563, 4.0469, -15.0234], [19.6719, 4.1094, -15.0234]],
    [[19.6094, 4.0938, -15.0156], [19.6094, 4.125, -15.0156], [19.6719, 4.1094, -15.0234]],
    [[19.6563, 4.1719, -15.0234], [19.6875, 4.1719, -15.0234], [19.6719, 4.1094, -15.0234]],
  ],
  /** the lettering's light on the sheet (a light slot, mount.js): in front of the text, short range */
  light: new THREE.Vector3(19.47, 4.0, -15.28),
};
/** the room the window is in: the player shows only while the camera is inside it */
STUDY.room = new THREE.Box3(new THREE.Vector3(17.04, 2.3, -19.96), new THREE.Vector3(24.96, 4.44, -15.1));
export const FOG = new THREE.Color('#111c3d');
const LIGHTS = 4;
// three's lights divide by π (Lambert): ~1.15π matches the village shader's moon key
const STREET_KEY = 3.4;
const STREET_FILL = 2.1;
/** the fill comes from the north-east, low: the side the 'what' camera looks from */
const STREET_FILL_DIR = new THREE.Vector3(0.75, 0.45, -0.5).normalize();

/** the moon's shadow map: an orthographic view down the moonlight over the whole cut (35 x 31 m) */
const SHADOW = { center: new THREE.Vector3(17.5, 3, -15.5), half: 27, dist: 60, size: 2048 };

/**
 * Light slots shared by the village shader and the three.js lights. `shadows`: the moon (the street key light)
 * casts shadows (three's shadow map; the village shader reads the same map, see villageMaterial).
 */
export function createLightRig(scene, { shadows = false } = {}) {
  const slots = Array.from({ length: LIGHTS }, () => ({
    pos: new THREE.Vector3(0, -100, 0), color: new THREE.Color(0, 0, 0), range: 1, interior: 1,
  }));
  const hemi = new THREE.HemisphereLight('#8a9cff', '#4a3a55', 1.05);
  scene.add(hemi);
  // the street's moonlight for three-lit objects (the residents): a cool key from the moon and a softer fill
  // from the street side (the moonlit house fronts), so faces turned away from the moon still read. Both stay
  // at 0 while the camera is in the study (setStreet), where they would light the Wise Old Man through the
  // walls; created here so the light count (part of every program's key) never changes after the first compile
  const key = new THREE.DirectionalLight('#b9d0ff', 0);
  key.position.copy(SHADOW.center).addScaledVector(MOON_DIR, SHADOW.dist);
  key.target.position.copy(SHADOW.center);
  scene.add(key.target);
  if (shadows) {
    key.castShadow = true;
    key.shadow.mapSize.set(SHADOW.size, SHADOW.size);
    const c = key.shadow.camera;
    c.left = c.bottom = -SHADOW.half;
    c.right = c.top = SHADOW.half;
    c.near = 10;
    c.far = SHADOW.dist + 45;
    c.updateProjectionMatrix();
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.03;
  }
  const fill = new THREE.DirectionalLight('#a8bfff', 0);
  fill.position.copy(STREET_FILL_DIR).multiplyScalar(10);
  scene.add(key, fill);
  const points = slots.map(() => {
    const l = new THREE.PointLight(0xffffff, 0, 4, 2);
    scene.add(l);
    return l;
  });
  return {
    slots,
    hemi,
    /** the moon (its shadow map and matrix feed the village shader) */
    key,
    shadows,
    /** street light level, 0 (camera in the study) … 1 (outside) */
    setStreet(k) {
      key.intensity = STREET_KEY * k;
      fill.intensity = STREET_FILL * k;
    },
    /** copy the slots into the three.js lights (called once per frame) */
    sync() {
      slots.forEach((s, i) => {
        const l = points[i];
        l.position.copy(s.pos);
        l.color.copy(s.color);
        const peak = Math.max(s.color.r, s.color.g, s.color.b);
        if (peak > 0) l.color.multiplyScalar(1 / peak);
        l.intensity = peak * 2.2;
        l.distance = s.range;
      });
    },
  };
}

function villageMaterial(map, rig) {
  const u = {
    map: { value: map },
    uMoonDir: { value: MOON_DIR },
    uMoon: { value: new THREE.Color('#b9d0ff').multiplyScalar(1.3) },
    uSky: { value: new THREE.Color('#6b7fd6').multiplyScalar(0.6) },
    uGround: { value: new THREE.Color('#2c2f5c').multiplyScalar(0.7) },
    uIn: { value: new THREE.Color('#5d6f96').multiplyScalar(0.26) },   // dim cool ambient inside
    uInWarm: { value: new THREE.Color('#ff9a52').multiplyScalar(0.16) },
    uBoxMin: { value: STUDY.min },
    uBoxMax: { value: STUDY.max },
    uLP: { value: rig.slots.map((s) => s.pos) },
    uLC: { value: rig.slots.map((s) => s.color) },
    uLR: { value: rig.slots.map(() => 1) },
    uLI: { value: rig.slots.map(() => 1) },
    // the moonlight patch through the open door: source outside the door, aimed NNE into the aisle
    uDoorP: { value: new THREE.Vector3(17.2, 5.6, -12.3) },
    uDoorD: { value: new THREE.Vector3(0.36, -0.55, -0.75).normalize() },
    uDoorC: { value: new THREE.Color('#a9c4ff').multiplyScalar(1.5) },
    uFog: { value: FOG },
    uFogD: { value: 0.034 },
    // the moon's shadow map (three's, RGBA-packed depth) and its world -> map matrix; uShadowOn 0 until it exists
    uShadowMap: { value: null },
    uShadowM: { value: rig.key.shadow.matrix },
    uShadowOn: { value: 0 },
    uShadowTexel: { value: 1 / SHADOW.size },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexColors: true,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec4 vCol;
      varying vec3 vWorld;
      void main() {
        vUv = uv;
        #ifdef USE_COLOR_ALPHA
          vCol = color;
        #else
          vCol = vec4(color, 1.0);
        #endif
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      #define NL ${LIGHTS}
      uniform sampler2D map;
      uniform vec3 uMoonDir, uMoon, uSky, uGround, uIn, uInWarm, uBoxMin, uBoxMax;
      uniform vec3 uLP[NL]; uniform vec3 uLC[NL]; uniform float uLR[NL]; uniform float uLI[NL];
      uniform vec3 uDoorP, uDoorD, uDoorC, uFog;
      uniform float uFogD;
      uniform sampler2D uShadowMap;
      uniform mat4 uShadowM;
      uniform float uShadowOn, uShadowTexel;
      varying vec2 vUv;
      varying vec4 vCol;
      varying vec3 vWorld;
      #include <packing>
      // 1 = in moonlight, 0 = in shadow: 3 x 3 taps of the moon's depth map (soft edges)
      float moonlit(vec3 wp) {
        vec4 sc = uShadowM * vec4(wp, 1.0);
        sc.xyz /= sc.w;
        if (sc.x < 0.0 || sc.x > 1.0 || sc.y < 0.0 || sc.y > 1.0 || sc.z > 1.0) return 1.0;
        float lit = 0.0;
        for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
          float d = unpackRGBAToDepth(texture2D(uShadowMap, sc.xy + vec2(float(x), float(y)) * uShadowTexel * 1.25));
          lit += step(sc.z - 0.0012, d);
        }
        return lit / 9.0;
      }
      void main() {
        vec4 base = texture2D(map, vUv) * vCol;
        if (base.a < 0.2) discard;
        vec3 N = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
        vec3 V = cameraPosition - vWorld;
        if (dot(N, V) < 0.0) N = -N;
        // 1 inside the study, 0 outside (hard box: walls sit on its faces)
        vec3 a = step(uBoxMin, vWorld) * step(vWorld, uBoxMax);
        float inside = a.x * a.y * a.z;
        // the south wall's inner face lies ON the wall line (z −15.0, outside the box): while the camera is in
        // the study, surfaces just past the box faces count as inside too (else that wall lit as the street)
        vec3 ca = step(uBoxMin, cameraPosition) * step(cameraPosition, uBoxMax);
        vec3 b = step(uBoxMin - 0.06, vWorld) * step(vWorld, uBoxMax + 0.06);
        inside = max(inside, ca.x * ca.y * ca.z * b.x * b.y * b.z);

        vec3 hemi = mix(uGround, uSky, N.y * 0.5 + 0.5);
        // the moon's shadow: no direct moonlight there, and a little less of the sky's light (it is the open,
        // moonlit sky that is hidden too)
        float lit = uShadowOn > 0.5 && inside < 0.5 ? moonlit(vWorld + N * 0.05) : 1.0;
        vec3 light = mix(hemi * mix(0.8, 1.0, lit) + uMoon * max(dot(N, uMoonDir), 0.0) * lit, uIn + uInWarm, inside);
        // door moonlight (inside only): a soft cone from outside the door
        vec3 dp = vWorld - uDoorP;
        float dl = length(dp);
        float cone = smoothstep(0.9, 0.975, dot(dp / dl, uDoorD));
        light += inside * uDoorC * cone * max(dot(N, -dp / dl), 0.0) * clamp(1.0 - (dl - 3.0) / 5.0, 0.0, 1.0);
        for (int i = 0; i < NL; i++) {
          vec3 d = uLP[i] - vWorld;
          float dist = length(d);
          float att = clamp(1.0 - dist / uLR[i], 0.0, 1.0);
          att *= att;
          float lam = 0.35 + 0.65 * max(dot(N, d / max(dist, 1e-3)), 0.0);
          light += uLC[i] * att * lam * mix(1.0, inside, uLI[i]);
        }
        // inside, surfaces facing down (the low ceiling) recede: they'd otherwise fill the top of the frame
        light *= 1.0 - inside * 0.5 * (1.0 - smoothstep(-0.85, -0.4, N.y));
        // open ground outside (the pale market paving, paths) takes the sky + moon head-on and blew out to a
        // flat lavender: level outdoor faces get a darker, slightly green-grey night tint
        light *= mix(vec3(1.0), vec3(0.6, 0.66, 0.63), smoothstep(0.7, 0.98, N.y) * (1.0 - inside));
        vec3 col = base.rgb * light;
        float fd = length(V) * uFogD;
        col = mix(col, uFog, 1.0 - exp(-fd * fd));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  mat.extensions = { derivatives: true };
  mat.userData.u = u;
  return mat;
}

/** A plain OSRS-flat reading stand: plinth, post, slanted desk (one merged mesh). Top ≈ 0.77 m (low, so
 * the scrying window fits between the tome and the 1.875 m ceiling). */
function buildLectern() {
  const parts = [];
  const box = (w, h, d, x, y, z, rx = 0) => {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    g.translate(x, y, z);
    parts.push(g.toNonIndexed());
  };
  box(0.46, 0.06, 0.38, 0, 0.03, 0);          // foot
  box(0.32, 0.05, 0.26, 0, 0.085, 0);
  box(0.12, 0.56, 0.12, 0, 0.38, 0);          // post
  box(0.2, 0.05, 0.18, 0, 0.66, 0);           // collar
  // desk: tilted toward -z (the reader stands north of it, on the camera side)
  box(0.52, 0.04, 0.42, 0, 0.72, 0, -0.3);
  box(0.52, 0.035, 0.03, 0, 0.705, -0.205, -0.3);   // book ledge on the low (reader) edge
  const g = mergeGeometries(parts);
  const mat = new THREE.MeshStandardMaterial({ color: '#6b4428', roughness: 0.85, flatShading: true });
  const m = new THREE.Mesh(g, mat);
  m.name = 'lectern';
  return m;
}

/** Candle: a stub of wax with an additive flame sprite. Returns { group, flame, lightPos }. */
function buildCandle(flameTex, height = 0.16) {
  const group = new THREE.Group();
  const wax = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.034, height, 8),
    new THREE.MeshStandardMaterial({ color: '#efe3c8', roughness: 0.6, emissive: '#ffb070', emissiveIntensity: 0.25 }),
  );
  wax.position.y = height / 2;
  group.add(wax);
  const flame = new THREE.Sprite(new THREE.SpriteMaterial({
    map: flameTex, color: '#ffc27a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false,
  }));
  flame.scale.set(0.09, 0.16, 1);
  flame.position.y = height + 0.06;
  group.add(flame);
  return { group, flame, top: height + 0.05 };
}

/** A tiny deterministic PRNG (the parchment's fibres and deckle are the same on every load). */
function lcg(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** The parchment's texture: warm laid paper, fibres, a few stains, darker worn edges and a deckled outline
 * (alpha), lit warmer toward the desk candle (the texture's top-left corner: the far east corner). Drawn
 * unlit (toneMapped off) so the DOM ink over it always has the same contrast. */
function parchmentTexture(w = 1024, h = 696) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  const rnd = lcg(7);
  // deckled outline: a jittered rectangle, inset a little
  const pts = [];
  const edge = (x0, y0, x1, y1, n) => {
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const j = (rnd() - 0.5) * 7;
      const nx = y1 - y0, ny = x0 - x1, l = Math.hypot(nx, ny) || 1;
      pts.push([x0 + (x1 - x0) * t + (nx / l) * j, y0 + (y1 - y0) * t + (ny / l) * j]);
    }
  };
  const m = 10;
  edge(m, m, w - m, m, 60); edge(w - m, m, w - m, h - m, 40); edge(w - m, h - m, m, h - m, 60); edge(m, h - m, m, m, 40);
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.save();
  g.clip();
  // base: candlelit parchment, brighter toward the candle (top-left), dimmer toward the near west corner
  const lit = g.createRadialGradient(w * 0.08, h * 0.02, 0, w * 0.2, h * 0.1, w * 1.15);
  lit.addColorStop(0, '#f6dfb0');
  lit.addColorStop(0.45, '#e9c993');
  lit.addColorStop(1, '#b98d58');
  g.fillStyle = lit;
  g.fillRect(0, 0, w, h);
  // fibres
  for (let i = 0; i < 900; i++) {
    const x = rnd() * w, y = rnd() * h, l = 8 + rnd() * 30, a = (rnd() - 0.5) * 0.6;
    g.strokeStyle = rnd() < 0.5 ? 'rgba(120,80,40,0.07)' : 'rgba(255,245,215,0.09)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // a few faint stains
  for (let i = 0; i < 6; i++) {
    const x = rnd() * w, y = rnd() * h, r = 30 + rnd() * 90;
    const s = g.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, 'rgba(150,105,55,0.08)');
    s.addColorStop(0.7, 'rgba(150,105,55,0.05)');
    s.addColorStop(1, 'rgba(150,105,55,0)');
    g.fillStyle = s;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // worn, darker edges
  const vig = (x0, y0, x1, y1) => {
    const v = g.createLinearGradient(x0, y0, x1, y1);
    v.addColorStop(0, 'rgba(105,62,25,0.55)');
    v.addColorStop(1, 'rgba(105,62,25,0)');
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
  };
  vig(0, 0, 0, 40); vig(0, h, 0, h - 40); vig(0, 0, 44, 0); vig(w, 0, w - 44, 0);
  // the near (north) half is further from the candle: a little more falloff toward the reader
  const near = g.createLinearGradient(0, h * 0.4, 0, h);
  near.addColorStop(0, 'rgba(70,40,15,0)');
  near.addColorStop(1, 'rgba(70,40,15,0.22)');
  g.fillStyle = near;
  g.fillRect(0, 0, w, h);
  g.restore();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/**
 * The desk stop's props: a parchment on the inlay (slightly curled short edges, lifted 4 mm: no
 * z-fighting), an inkpot with a quill standing in it, and a candle on a brass dish at the back corner.
 * Returns { group, parchment, candle: { group, flame, top } }.
 */
/** the parchment's light (a linear multiplier on its unlit texture): ~10–15% under the texture, so the sheet
 * sits in the dim, tone-mapped room instead of reading like a pasted-in card; ± PARCHMENT_FLICKER with the
 * desk candle's flame */
export const PARCHMENT_LIGHT = 0.78;
export const PARCHMENT_FLICKER = 0.035;

function buildDeskProps(flameTex) {
  const D = STUDY.desk, P = D.parchment;
  const group = new THREE.Group();
  group.name = 'desk-props';

  // parchment: plane in the xz plane, its texture's top at +z (far side) and right at −x (read from the north)
  const geo = new THREE.PlaneGeometry(P.width, P.height, 16, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = Math.abs(pos.getX(i)) / (P.width / 2);        // 0 centre … 1 short edge
    pos.setZ(i, 0.006 * Math.pow(THREE.MathUtils.smoothstep(u, 0.82, 1), 2));
  }
  geo.rotateX(-Math.PI / 2);         // face +y, texture top → −z
  geo.rotateY(Math.PI);              // texture top → +z (far), texture right → −x
  // unlit (the ink's contrast stays fixed), but dimmed below the texture's own values and breathing with
  // the desk candle: mount.js sets material.color each frame (PARCHMENT_LIGHT ± the flame's flicker)
  const parchment = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    map: parchmentTexture(), alphaTest: 0.5, toneMapped: false, side: THREE.DoubleSide,
  }));
  parchment.material.color.setScalar(PARCHMENT_LIGHT);
  parchment.name = 'parchment';
  parchment.position.copy(P.center);
  parchment.rotation.y = P.yaw;
  group.add(parchment);

  // inkpot: a squat dark glass pot with a neck and a lip
  const glass = new THREE.MeshStandardMaterial({ color: '#16110e', roughness: 0.25, metalness: 0.1, flatShading: true });
  const pot = new THREE.Mesh(mergeGeometries([
    new THREE.CylinderGeometry(0.03, 0.034, 0.04, 10).translate(0, 0.02, 0),
    new THREE.CylinderGeometry(0.016, 0.026, 0.014, 10).translate(0, 0.047, 0),
    new THREE.CylinderGeometry(0.019, 0.017, 0.008, 10).translate(0, 0.058, 0),
  ]), glass);
  pot.position.copy(D.inkpot);
  group.add(pot);

  // quill: a shaft and a long narrow vane, standing in the pot and leaning back and east (away from the page)
  const quill = new THREE.Group();
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0018, 0.0028, 0.3, 5).translate(0, 0.15, 0),
    new THREE.MeshStandardMaterial({ color: '#d8ccb4', roughness: 0.7, flatShading: true }),
  );
  quill.add(shaft);
  const vaneShape = new THREE.Shape();
  vaneShape.moveTo(0, 0.08);
  vaneShape.quadraticCurveTo(0.03, 0.16, 0.012, 0.3);
  vaneShape.quadraticCurveTo(0.004, 0.31, 0, 0.3);
  vaneShape.quadraticCurveTo(-0.014, 0.2, 0, 0.08);
  const vane = new THREE.Mesh(
    new THREE.ShapeGeometry(vaneShape, 6),
    new THREE.MeshStandardMaterial({ color: '#efe6d4', roughness: 0.8, flatShading: true, side: THREE.DoubleSide }),
  );
  quill.add(vane);
  quill.position.set(D.inkpot.x, D.inkpot.y + 0.01, D.inkpot.z);
  quill.rotation.set(0.5, -0.1, -0.1, 'YXZ');      // leans south, away from the reader (up the frame, clear of the page)
  group.add(quill);

  // candle on a small brass dish at the back corner (its flame flickers with the others; no light slot of its own)
  const dish = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.056, 0.012, 12).translate(0, 0.006, 0),
    new THREE.MeshStandardMaterial({ color: '#8a6a32', roughness: 0.35, metalness: 0.7, flatShading: true }),
  );
  dish.position.copy(D.candle);
  group.add(dish);
  const candle = buildCandle(flameTex, 0.12);
  candle.group.position.set(D.candle.x, D.candle.y + 0.012, D.candle.z);
  group.add(candle.group);

  return { group, parchment, candle };
}

/** Soft round glow texture (also used for the tome's halo and window spill). */
export function glowTexture(size = 64) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  grd.addColorStop(0.6, 'rgba(255,255,255,0.12)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Loads both GLBs and stages the study.
 * @returns {Promise<{ root, ground, tome, wise, candles, desk, mats, glow, raycastDown }>}
 */
export async function loadWorld(scene, rig, { signal } = {}) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [village, props] = await Promise.all([loader.loadAsync(DRAYNOR_URL), loader.loadAsync(PROPS_URL)]);
  if (signal?.aborted) {
    for (const g of [village, props]) disposeTree(g.scene);
    return null;
  }

  // ---- village
  const root = village.scene.getObjectByName('draynor') ?? village.scene;
  let map = null;
  root.traverse((o) => {
    if (o.isMesh && !map) map = o.material.map;
  });
  if (map) {
    map.anisotropy = 4;
    map.needsUpdate = true;
  }
  const vmat = villageMaterial(map, rig);
  // shadow casting: the village's own depth material (its atlas cuts the leaves and fences out)
  const vdepth = rig.shadows
    ? new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.2, side: THREE.DoubleSide })
    : null;
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.material.dispose();
    o.material = vmat;
    if (vdepth) { o.castShadow = true; o.customDepthMaterial = vdepth; }
    o.matrixAutoUpdate = false;
    o.updateMatrix();
  });
  const door = root.getObjectByName(STUDY.door.hinge);
  if (door) door.rotation.y = STUDY.door.open;
  scene.add(village.scene);
  village.scene.updateMatrixWorld(true);
  const ground = root.getObjectByName('ground');
  // the cache's pair of legs dangling from the tree south-west of the bank (tile 3086, 3244): from the
  // street-level cameras the foliage hides the rest, so it read as a character cut in half. Its ~133
  // triangles are collapsed (the trunk next to it is kept).
  hideTriangles(ground, new THREE.Box3(new THREE.Vector3(16.0, 2.6, -8.45), new THREE.Vector3(16.4, 3.75, -8.09)));
  // the notice board on the study's west wall (the 'how' stop): the frame stays, the game's sheets and pins on
  // it go (board.js hangs the page's notes there instead)
  hideTriangles(ground, BOARD_PAPERS);

  const ray = new THREE.Raycaster();
  const down = new THREE.Vector3(0, -1, 0);
  /** highest surface of the ground group below (x, fromY, z) */
  const raycastDown = (x, z, fromY = 4.3) => {
    ray.set(new THREE.Vector3(x, fromY, z), down);
    ray.far = 6;
    const hit = ground ? ray.intersectObject(ground, true)[0] : null;
    return hit ? hit.point.y : null;
  };

  // ---- props from scene.glb: only the tome and the Wise Old Man
  const glow = glowTexture();
  const book = props.scene.getObjectByName('book');
  const wise = props.scene.getObjectByName('wise_old_man');
  // Dragons Poor (the `avatar`): kept for the creators at the last stop (creators.js places and adds him)
  const avatar = props.scene.getObjectByName('avatar') ?? null;
  // a three-triangle dark sliver left on the torso where the model was cut into head and torso (the tip of a
  // head piece below the cut): it stuck out through the beard, which moves with the head. Box in the torso
  // mesh's own units.
  hideTriangles(
    avatar?.getObjectByName('avatar__torso__mesh'),
    new THREE.Box3(new THREE.Vector3(0.05, 0.94, 0.32), new THREE.Vector3(0.16, 1.01, 0.42)),
    true,
  );
  // look names up before anything is moved out of the glTF tree
  const n = (name) => props.scene.getObjectByName(name) ?? book?.getObjectByName(name) ?? wise?.getObjectByName(name);

  // the lectern's desk tilts toward its reader (−z in the model): turn that side to STUDY.lecternFace
  const face = STUDY.lecternFace;
  const lecternRy = Math.atan2(-face.x, -face.z);
  const lectern = buildLectern();
  lectern.position.copy(STUDY.lectern);
  lectern.rotation.y = lecternRy;
  scene.add(lectern);

  // tome: open, lying on the slanted desk, reader side (+Z) turned to the reader (STUDY.lecternFace)
  const tome = new THREE.Group();
  tome.name = 'tome';
  if (book) {
    book.removeFromParent();
    book.position.set(0, 0, 0);
    book.rotation.set(0, 0, 0);
    tome.add(book);
    const vt = 0.12;
    // open pose (as book.js sets it when fully open), clasp swung back
    const OPEN = { book__front: Math.PI - vt, book__back: vt, book__spine: Math.PI / 2, book__clasp: -2.9 };
    for (const [name, rz] of Object.entries(OPEN)) {
      const j = n(name);
      if (j) j.rotation.z = rz;
    }
    const turn = n('book__page_turn__mesh');
    if (turn) turn.visible = false;
    book.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (m.name === 'book_paper') { m.emissiveMap = m.map; m.emissive = new THREE.Color('#ffb46e'); m.emissiveIntensity = 0.22; m.color.setScalar(0.5); }
        if (m.name === 'book_rune_glow') { m.emissive = new THREE.Color('#ff9a3c'); m.emissiveIntensity = 2.2; }
        if (m.name === 'book_metal') { m.metalness = 0.6; m.roughness = 0.45; }
      }
    });
    // the clasp's metal plates lie exactly on its leather strap (coplanar, same-facing): they z-fought (flickered)
    // in the first frames of the walk; the metal wins in the depth test
    const claspMetal = n('book__clasp__mesh_2');
    if (claspMetal?.isMesh) {
      claspMetal.material = claspMetal.material.clone();
      Object.assign(claspMetal.material, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    }
  }
  // on the lectern desk (top ≈ 0.77 m), tilted with it
  tome.position.set(STUDY.lectern.x - face.x * 0.01, STUDY.lectern.y + 0.775, STUDY.lectern.z - face.z * 0.01);
  tome.rotation.set(0.3, Math.PI + lecternRy, 0, 'YXZ');
  scene.add(tome);
  const tomeGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glow, color: '#ffb466', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.55, fog: false,
  }));
  tomeGlow.scale.set(1.1, 0.7, 1);
  tomeGlow.position.set(STUDY.lectern.x, STUDY.lectern.y + 0.87, STUDY.lectern.z);
  scene.add(tomeGlow);

  // Wise Old Man: the storyteller beside the tome, in near-profile, watching the window and stroking his beard
  let wiseRig = null;
  if (wise) {
    wise.removeFromParent();
    wise.position.copy(STUDY.wise.pos);
    wise.rotation.set(0, STUDY.wise.ry, 0);
    scene.add(wise);
    // the crown's points are thin double-faced plates (back-to-back coplanar faces): they z-fought (flickered)
    // under the double-sided material; each face is pushed 0.5 mm toward its own side
    wise.updateMatrixWorld(true);
    wise.traverse((o) => { if (o.isMesh) separateCoplanar(o, 0.0005); });
    const J = {};
    for (const k of ['torso_base', 'neck', 'shoulder_L', 'elbow_L', 'wrist_L', 'shoulder_R', 'elbow_R']) J[k] = n(`wise_old_man__${k}`);
    const stroke = J.shoulder_L && J.elbow_L && J.wrist_L && J.neck && J.torso_base
      ? beardStroke(wise, J, n('wise_old_man__hand_L__mesh')) : null;
    // near (right) arm hangs relaxed; the far (left) hand is posed per frame by `stroke` (an IK solved once
    // here for a few points down the beard)
    const POSE = { shoulder_R: [0.06, 0, -0.08], elbow_R: [-0.15, 0, 0], neck: BEARD.neck };
    for (const [k, r] of Object.entries(POSE)) J[k]?.rotation.set(r[0], r[1], r[2]);
    stroke?.apply(0);
    const base = Object.fromEntries(Object.entries(J).map(([k, o]) => [k, o ? o.rotation.clone() : null]));
    // he fades out as the camera passes close by him (no near-plane slabs of beard or robe on the way out)
    const wmats = [];
    wise.traverse((o) => {
      if (!o.isMesh) return;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (!wmats.includes(m)) wmats.push(m);
    });
    const head = new THREE.Vector3(STUDY.wise.pos.x, STUDY.wise.pos.y + 1.45, STUDY.wise.pos.z);
    let fade = 1;
    wiseRig = {
      /** opacity from the camera's distance to his head: 1 beyond 0.55 m, gone at 0.3 m (only where he
       * would meet the near plane; the walk passes him at ≥ 0.85 m, so he never fades on the path) */
      near(camPos) {
        const f = THREE.MathUtils.smoothstep(camPos.distanceTo(head), 0.3, 0.55);
        if (f === fade) return;
        fade = f;
        wise.visible = f > 0.001;
        for (const m of wmats) {
          const tr = f < 0.999;
          if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
          m.opacity = f;
        }
      },
      /** idle at time t (s); t = 0 (reduced motion: time stands still) is the static pose, hand at the top */
      update(t) {
        // breathing: the whole upper body (head and arms ride on torso_base, so the hand stays on the beard)
        if (J.torso_base && base.torso_base) J.torso_base.rotation.x = base.torso_base.x + 0.012 * Math.sin(t * 1.3);
        // the stroke: slowly down the beard, a breath's pause, back up a little quicker; smoothstep ends, so
        // the loop has no velocity jump; the head and arm keys come from beardStroke (head tilts with it)
        const u = (t / BEARD.period) % 1;
        const s = u < 0.6 ? THREE.MathUtils.smoothstep(u, 0, 0.6) : 1 - THREE.MathUtils.smoothstep(u, 0.6, 1);
        stroke?.apply(s);
        // a slow, small drift of his gaze around the window (a few mm at the beard: the hand stays on it)
        if (J.neck) J.neck.rotation.y += 0.025 * Math.sin(t * 0.23 + 1.0);
        if (J.shoulder_R && base.shoulder_R) J.shoulder_R.rotation.x = base.shoulder_R.x + 0.015 * Math.sin(t * 1.3 + 0.4);
      },
    };
  }
  // the rest of scene.glb is never added to the scene (never uploaded); it is left to the GC

  // ---- candles: on the low NE table beside the hero camera and on the chest (the lit pair: the first two
  // in the list drive light slots; heights by ray cast), and an iron floor stand in the aisle
  const flameTex = glow;
  const candles = [];
  const addCandle = (x, z, y, h) => {
    if (y == null) return;
    const c = buildCandle(flameTex, h);
    c.group.position.set(x, y, z);
    scene.add(c.group);
    candles.push({ ...c, light: new THREE.Vector3(x, y + c.top + 0.08, z) });
  };
  const standGeo = mergeGeometries([
    new THREE.CylinderGeometry(0.14, 0.17, 0.04, 8).translate(0, 0.02, 0),
    new THREE.CylinderGeometry(0.018, 0.022, 0.98, 6).translate(0, 0.51, 0),
    new THREE.CylinderGeometry(0.07, 0.04, 0.04, 8).translate(0, 1.0, 0),
  ]);
  const standMat = new THREE.MeshStandardMaterial({ color: '#2b2622', roughness: 0.5, metalness: 0.6, flatShading: true });
  const addStand = (x, z) => {
    const stand = new THREE.Mesh(standGeo, standMat);
    stand.position.set(x, STUDY.floor, z);
    scene.add(stand);
    addCandle(x, z, STUDY.floor + 1.02, 0.2);
  };
  // on the low NE table beside the hero camera (out of frame): the warm light on the Wise Old Man's face
  addCandle(23.4, -19.25, raycastDown(23.4, -19.25), 0.16);
  addCandle(24.45, -16.45, raycastDown(24.45, -16.45), 0.16);
  addStand(17.72, -17.15);          // in the aisle, west of the middle row (the way to the door)
  // the desk stop: parchment, inkpot and quill, and a candle at the desk's back corner (after the lit pair:
  // its flame flickers, the chest candle in front of the desk lights the desktop)
  const desk = buildDeskProps(flameTex);
  scene.add(desk.group);
  candles.push({ ...desk.candle, light: new THREE.Vector3().copy(STUDY.desk.candle).setY(STUDY.desk.candle.y + 0.2) });

  return {
    root,
    ground,
    tome,
    tomeGlow,
    wise: wiseRig,
    candles,
    desk,
    mats: { village: vmat },
    glow,
    raycastDown,
    /** pages centre in world space (the beam and motes start here) */
    pagesPoint: new THREE.Vector3(STUDY.lectern.x - face.x * 0.02, STUDY.lectern.y + 0.82, STUDY.lectern.z - face.z * 0.02),
    wiseObject: wise ?? null,
    avatar,
  };
}

/** The Wise Old Man's beard stroke (scene.glb has no clips: the pose is built from his joints here).
 * Targets are the hand's centre in the neck's frame (so the hand follows the head), from just under the mouth
 * down to the beard's tip, ~1.5 cm in front of its surface; the elbow is drawn toward `elbow` (torso frame, out
 * to his left and a little forward, so the forearm stays behind his chest from the hero camera). */
const BEARD = {
  period: 6.5,                                   // s, one stroke down and back up
  neck: [0.05, 0.1, 0.04],                       // head turned toward the window, slightly tilted
  neckDelta: [-0.05, 0.02, 0.03],                // chin lifts and the head tilts a little as the hand goes down
  top: new THREE.Vector3(0, -0.055, 0.128),
  bottom: new THREE.Vector3(0.006, -0.105, 0.133),
  elbow: new THREE.Vector3(0.18, 0.08, 0.12),
  seed: [-0.315, -0.998, -0.09, -1.675],         // shoulder_L x, y, z, elbow_L x (a solution found offline)
  wristCurl: -0.14,                              // fingers curl a little toward the end of the stroke
  keys: 6,
};

/**
 * Solves the left arm for BEARD.keys points of the stroke (warm-started coordinate descent: deterministic,
 * a few ms) and returns { apply(s) } that sets the neck, shoulder, elbow and wrist for stroke phase s ∈ [0, 1]
 * (linear between the keys, which are 1 cm apart).
 */
function beardStroke(wise, J, handMesh) {
  const { torso_base: torso, neck, shoulder_L: sh, elbow_L: el, wrist_L: wr } = J;
  torso.rotation.set(0, 0, 0);
  neck.rotation.set(...BEARD.neck);
  sh.rotation.set(0, 0, 0);
  el.rotation.set(0, 0, 0);
  wise.updateMatrixWorld(true);
  // the hand's centre in the wrist's frame
  const hc = new THREE.Vector3();
  const v = new THREE.Vector3();
  const wInv = new THREE.Matrix4().copy(wr.matrixWorld).invert();
  if (handMesh) {
    const P = handMesh.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) hc.add(v.fromBufferAttribute(P, i).applyMatrix4(handMesh.matrixWorld).applyMatrix4(wInv));
    hc.multiplyScalar(1 / P.count);
  }
  const LIM = [[-2.8, 0.6], [-1.8, 1.8], [-1.6, 0.8], [-2.6, -0.2]];
  const tgt = new THREE.Vector3(), hand = new THREE.Vector3(), elb = new THREE.Vector3(), tInv = new THREE.Matrix4();
  const keys = [];
  let x = [...BEARD.seed];
  for (let k = 0; k < BEARD.keys; k++) {
    const s = k / (BEARD.keys - 1);
    const nk = BEARD.neck.map((a, i) => a + BEARD.neckDelta[i] * s);
    neck.rotation.set(nk[0], nk[1], nk[2]);
    torso.updateMatrixWorld(true);
    tInv.copy(torso.matrixWorld).invert();
    const target = new THREE.Vector3().lerpVectors(BEARD.top, BEARD.bottom, s).applyMatrix4(neck.matrixWorld);
    const cost = (p) => {
      for (let i = 0; i < 4; i++) if (p[i] < LIM[i][0] || p[i] > LIM[i][1]) return Infinity;
      sh.rotation.set(p[0], p[1], p[2]);
      el.rotation.set(p[3], 0, 0);
      sh.updateMatrixWorld(true);
      hand.copy(hc).applyMatrix4(wr.matrixWorld);
      elb.setFromMatrixPosition(el.matrixWorld).applyMatrix4(tInv);
      return hand.distanceToSquared(tgt.copy(target)) * 1e5 + elb.distanceToSquared(BEARD.elbow) * 3e3;
    };
    let best = cost(x), step = 0.1;
    for (let it = 0; it < 2000 && step > 1e-5; it++) {
      let better = false;
      for (let i = 0; i < 4; i++) for (const d of [step, -step]) {
        const y = x.slice();
        y[i] += d;
        const c = cost(y);
        if (c < best) { best = c; x = y; better = true; }
      }
      if (!better) step *= 0.5;
    }
    keys.push({ neck: nk, arm: x.slice(), wrist: BEARD.wristCurl * s });
  }
  return {
    apply(s) {
      const f = THREE.MathUtils.clamp(s, 0, 1) * (keys.length - 1);
      const i = Math.min(keys.length - 2, Math.floor(f));
      const a = keys[i], b = keys[i + 1], w = f - i;
      const L = (p, q) => p + (q - p) * w;
      neck.rotation.set(L(a.neck[0], b.neck[0]), L(a.neck[1], b.neck[1]), L(a.neck[2], b.neck[2]));
      sh.rotation.set(L(a.arm[0], b.arm[0]), L(a.arm[1], b.arm[1]), L(a.arm[2], b.arm[2]));
      el.rotation.set(L(a.arm[3], b.arm[3]), 0, 0);
      wr.rotation.set(L(a.wrist, b.wrist), 0, 0);
    },
    keys,
  };
}

/**
 * Pushes the faces of `mesh` that overlap a coplanar face of the same mesh off it (z-fighting under a
 * double-sided material): back-to-back faces each `eps` (world m) toward their own side, the smaller of two
 * same-facing faces `eps` up. Rebuilds the geometry non-indexed with float attributes (only when needed).
 */
function separateCoplanar(mesh, eps) {
  const g = mesh.geometry;
  const P = g.attributes.position, I = g.index;
  const n = I ? I.count : P.count;
  const idx = (k) => (I ? I.getX(k) : k);
  const tris = [];
  for (let t = 0; t < n; t += 3) {
    const v = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(P, idx(t + k)));
    const nrm = new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0]));
    const area = nrm.length() / 2;
    if (area < 1e-12) { tris.push(null); continue; }
    nrm.normalize();
    tris.push({ v, n: nrm, d: nrm.dot(v[0]), area });
  }
  const scale = mesh.getWorldScale(new THREE.Vector3()).x || 1;
  const tolD = 0.001 / scale, tolO = 0.001 / scale;
  const off = new Float32Array(tris.length);
  const u = new THREE.Vector3(), w = new THREE.Vector3();
  const overlaps = (A, B) => {
    const a = Math.abs(A.n.x) > 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    u.crossVectors(A.n, a).normalize();
    w.crossVectors(A.n, u);
    const P2 = (t) => t.v.map((p) => [p.dot(u), p.dot(w)]);
    const a2 = P2(A), b2 = P2(B);
    for (const S of [a2, b2]) for (let i = 0; i < 3; i++) {
      const p = S[i], q = S[(i + 1) % 3];
      const ax = [p[1] - q[1], q[0] - p[0]];
      const l = Math.hypot(ax[0], ax[1]);
      if (l < 1e-12) continue;
      const pa = a2.map((r) => (r[0] * ax[0] + r[1] * ax[1]) / l), pb = b2.map((r) => (r[0] * ax[0] + r[1] * ax[1]) / l);
      if (Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb)) < tolO) return false;
    }
    return true;
  };
  let found = 0;
  for (let i = 0; i < tris.length; i++) for (let j = i + 1; j < tris.length; j++) {
    const A = tris[i], B = tris[j];
    if (!A || !B) continue;
    const dot = A.n.dot(B.n);
    if (Math.abs(dot) < 0.9995) continue;
    if (Math.max(...B.v.map((p) => Math.abs(A.n.dot(p) - A.d))) > tolD) continue;
    if (!overlaps(A, B)) continue;
    found++;
    if (dot < 0) { off[i] = Math.max(off[i], 1); off[j] = Math.max(off[j], 1); }
    else if (A.area < B.area) off[i] = Math.max(off[i], 1);
    else off[j] = Math.max(off[j], 1);
  }
  if (!found) return 0;
  // non-indexed float copies of every attribute (getX..getW read normalised / interleaved data correctly)
  const ng = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) {
    const arr = new Float32Array(n * a.itemSize);
    const get = [a.getX, a.getY, a.getZ, a.getW];
    for (let k = 0; k < n; k++) for (let c = 0; c < a.itemSize; c++) arr[k * a.itemSize + c] = get[c].call(a, idx(k));
    ng.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
  }
  const pos = ng.attributes.position.array;
  for (let t = 0; t < tris.length; t++) if (off[t] && tris[t]) {
    for (let k = 0; k < 3; k++) for (let c = 0; c < 3; c++) pos[(t * 3 + k) * 3 + c] += tris[t].n.getComponent(c) * (eps / scale) * off[t];
  }
  g.dispose();
  mesh.geometry = ng;
  return found;
}

/** Collapse (degenerate) every triangle of `group`'s meshes whose centroid lies in the world box
 *  (`local`: the box is in each mesh's own coordinates instead). */
function hideTriangles(group, box, local = false) {
  if (!group) return 0;
  const v = new THREE.Vector3(), c = new THREE.Vector3();
  let hidden = 0;
  group.updateMatrixWorld(true);
  group.traverse((m) => {
    const g = m.isMesh ? m.geometry : null;
    if (!g?.index) return;
    const P = g.attributes.position, I = g.index.array;
    for (let t = 0; t < I.length; t += 3) {
      c.set(0, 0, 0);
      for (let k = 0; k < 3; k++) {
        v.fromBufferAttribute(P, I[t + k]);
        c.add(local ? v : v.applyMatrix4(m.matrixWorld));
      }
      if (box.containsPoint(c.multiplyScalar(1 / 3))) {
        I[t + 1] = I[t + 2] = I[t];
        hidden++;
      }
    }
    g.index.needsUpdate = true;
  });
  return hidden;
}

function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose?.();
    const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) {
      for (const k in m) if (m[k]?.isTexture) m[k].dispose();
      m.dispose?.();
    }
  });
}
