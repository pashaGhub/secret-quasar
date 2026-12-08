// The sentence that hangs in the air over the residents at the 'what' stop: the few sparks round it. The letters
// themselves are page text (the section's heading, pinned to the same quad by anchors.js, appearing letter by
// letter in CSS); nobody casts it, it appears by itself. This is the 3D part round the letters:
//
//   glints  small four-point star glints on and round the letters, each waking as the sweep passes it, then
//           twinkling now and then
//   motes   warm golden dust rising slowly round the sentence once it is there
//
// One THREE.Points draw call, additive, depth-tested (residents and trees in front hide them), no depth write.
// Every particle's motion is in the vertex shader from fixed seeds and a few uniforms: no buffer is written
// after setup.
import * as THREE from 'three';
import { SPELL } from './lines.js';

// few and small: the sparks accompany the words, they do not compete with the residents
const GLINTS = 46, MOTES = 28;
const VERT = /* glsl */ `
  attribute vec4 aSeed;
  attribute float aKind;          // 0 glint, 2 mote
  uniform float uT, uTime, uScale;
  uniform vec3 uC, uR, uU, uN;
  uniform vec2 uSize;             // quad width, height (m)
  uniform vec4 uRow[4];           // per row: x0, y0, x1, y1 (fractions of the quad, y from the top)
  uniform vec2 uRead[4];          // per row: reading fraction at its start and end
  uniform float uSweepAt, uSweepLen;
  varying vec3 vCol;
  varying float vA;
  varying float vKind;

  vec3 quadPoint(vec2 f) { return uC + uR * (f.x - 0.5) * uSize.x + uU * (0.5 - f.y) * uSize.y; }
  float hash(float n) { return fract(sin(n) * 43758.5453); }

  void main() {
    vec3 amber = vec3(1.0, 0.62, 0.30), gold = vec3(1.0, 0.82, 0.48), pale = vec3(1.0, 0.95, 0.82);
    vec3 p;
    float size, a;
    vKind = aKind;
    vCol = gold;
    if (aKind < 0.5) {
      // glint: on a letter row (85%) or in the air round the sentence
      int k = int(min(aSeed.x * 4.0, 3.0));
      float u = aSeed.y;
      vec2 f = vec2(mix(uRow[k].x, uRow[k].z, u), mix(uRow[k].y - 0.04, uRow[k].w + 0.04, hash(aSeed.w * 91.0)));
      float r = mix(uRead[k].x, uRead[k].y, u);
      if (aSeed.w > 0.85) {
        f = vec2(-0.06 + hash(aSeed.x * 37.0) * 1.12, -0.12 + hash(aSeed.y * 53.0) * 1.24);
        r = clamp(f.x, 0.0, 1.0) * 0.5 + 0.5 * clamp(f.y, 0.0, 1.0);
      }
      p = quadPoint(f) + uN * (aSeed.z - 0.5) * 0.3;
      p += uU * sin(uTime * 0.4 + aSeed.w * 30.0) * 0.012;
      float lit = uT - (uSweepAt + r * uSweepLen);
      if (lit < 0.0) { a = 0.0; size = 0.0; }
      else {
        float flare = exp(-lit / 0.7);
        // the calm shimmer: a faint steady sparkle on every glint and frequent short twinkles (about twice as
        // many lit at once as a sparse flash would give: the home title's steady golden dust)
        float per = 1.8 + aSeed.z * 2.8;
        float tw = pow(max(0.0, sin(uTime * 6.2831 / per + aSeed.w * 40.0)), 9.0);
        a = smoothstep(0.0, 0.2, lit) * (0.12 + 0.75 * tw + 0.5 * flare);
        size = (0.028 + aSeed.y * 0.03) * (1.0 + 0.8 * flare + 0.7 * tw);
        vCol = mix(gold, pale, clamp(flare + tw, 0.0, 1.0));
      }
    } else {
      // mote: rises slowly round the sentence once it is lit
      float per = 7.0 + aSeed.z * 6.0;
      float ph = fract(uTime / per + aSeed.w);
      vec2 f = vec2(-0.18 + aSeed.x * 1.36, 1.25 - ph * 1.55);
      p = quadPoint(f) + uN * (aSeed.y - 0.5) * 0.6 + uR * sin(uTime * 0.5 + aSeed.w * 12.0) * 0.05;
      float on = smoothstep(0.0, 1.5, uT - uSweepAt - uSweepLen * aSeed.x);
      a = on * smoothstep(0.0, 0.2, ph) * (1.0 - smoothstep(0.7, 1.0, ph)) * (0.3 + 0.2 * sin(uTime * 3.0 + aSeed.y * 30.0));
      size = 0.02 + aSeed.y * 0.018;
      vCol = mix(amber, gold, aSeed.z);
    }
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vA = a;
    gl_PointSize = a > 0.0 ? clamp(size * uScale / max(-mv.z, 0.1), 1.0, 96.0) : 0.0;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAG = /* glsl */ `
  uniform float uAlpha;
  varying vec3 vCol;
  varying float vA;
  varying float vKind;
  void main() {
    vec2 c = (gl_PointCoord - 0.5) * 2.0;
    float r2 = dot(c, c);
    if (r2 > 1.0) discard;
    float core = exp(-r2 * 14.0);
    float halo = exp(-r2 * 3.5) * 0.35;
    float rays = 0.0;
    if (vKind < 0.5) {
      // a four-point star: thin bright rays along the axes
      vec2 q = abs(c);
      rays = (exp(-q.x * 26.0) * exp(-q.y * 3.2) + exp(-q.y * 26.0) * exp(-q.x * 3.2)) * 0.7;
      halo *= 0.6;
    }
    float a = (core + halo + rays) * vA * uAlpha;
    if (a < 0.003) discard;
    gl_FragColor = vec4(vCol * min(a, 1.4), 1.0);
  }
`;

/**
 * @param {THREE.Scene} scene
 * @param {{ center: THREE.Vector3, width: number, height: number }} quad  the sentence's quad (anchors 'what-spell')
 */
export function createSpell(scene, quad) {
  const n = GLINTS + MOTES;
  const seed = new Float32Array(n * 4), kind = new Float32Array(n);
  // deterministic (the same sparkle on every visit)
  let s = 0x2545f491;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 4; k++) seed[i * 4 + k] = rnd();
    kind[i] = i < GLINTS ? 0 : 2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  g.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
  g.boundingSphere = new THREE.Sphere(quad.center.clone(), 8);
  const rows = [0, 1, 2, 3].map((k) => new THREE.Vector4(0.05, 0.06 + k * 0.23, 0.95, 0.26 + k * 0.23));
  const read = [0, 1, 2, 3].map((k) => new THREE.Vector2(k / 4, (k + 1) / 4));
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    uniforms: {
      uT: { value: -1 }, uTime: { value: 0 }, uScale: { value: 800 }, uAlpha: { value: 0 },
      uC: { value: quad.center.clone() }, uR: { value: new THREE.Vector3(1, 0, 0) },
      uU: { value: new THREE.Vector3(0, 1, 0) }, uN: { value: new THREE.Vector3(0, 0, 1) },
      uSize: { value: new THREE.Vector2(quad.width, quad.height) },
      uRow: { value: rows }, uRead: { value: read },
      uSweepAt: { value: SPELL.at }, uSweepLen: { value: SPELL.len },
    },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    fog: false,
  });
  const points = new THREE.Points(g, mat);
  points.name = 'what-spell';
  points.renderOrder = 4;
  points.visible = false;
  scene.add(points);
  const u = mat.uniforms;

  return {
    /** move / resize the quad (the tall-screen layout hangs the sentence over the residents) */
    setQuad(center, width, height) {
      u.uC.value.copy(center);
      u.uSize.value.set(width, height);
      g.boundingSphere.center.copy(center);
    },
    /** the quad's frame (from the anchor: right / up / normal) */
    setFrame(right, up, normal) {
      u.uR.value.copy(right);
      u.uU.value.copy(up);
      u.uN.value.copy(normal);
    },
    /**
     * The rows as laid out on the page: per row [x0, y0, x1, y1] in fractions of the quad (y from the top) and
     * its number of characters (the reading fractions follow them, as the CSS word delays do).
     * @param {{ box: number[], chars: number }[]} list
     */
    setRows(list) {
      const total = list.reduce((a, r) => a + r.chars, 0) || 1;
      let c = 0;
      list.slice(0, 4).forEach((r, k) => {
        rows[k].set(r.box[0], r.box[1], r.box[2], r.box[3]);
        read[k].set(c / total, (c + r.chars) / total);
        c += r.chars;
      });
    },
    /**
     * @param {number} t      s since the spell started (< 0 = not cast: nothing drawn)
     * @param {number} time   the scene clock (twinkle, drift)
     * @param {number} alpha  0..1 (the anchor's visibility)
     * @param {number} scale  drawing-buffer px per metre at 1 m (height / (2 tan(fov / 2)))
     */
    update(t, time, alpha, scale) {
      const on = t >= 0 && alpha > 0.004;
      points.visible = on;
      if (!on) return;
      u.uT.value = t;
      u.uTime.value = time;
      u.uAlpha.value = alpha;
      u.uScale.value = scale;
    },
    dispose() {
      points.removeFromParent();
      g.dispose();
      mat.dispose();
    },
  };
}
