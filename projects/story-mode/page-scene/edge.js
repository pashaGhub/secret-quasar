// What lies beyond the edges of the Draynor cut (the ground mesh simply ends at x 0 / 35, z 0 / -31): a ring of
// slow ground mist that hides the edge, will-o'-wisps drifting in it, and a few tall, faint pillars of light far
// out, as if something old were awake in the dark around the village. Three instanced draw calls, all
// camera-facing quads with soft alpha (no depth write); the village hides them by depth. Everything is a
// function of the clock the caller passes, so reduced motion (a frozen clock) is a still frame.
import * as THREE from 'three';

/** the cut's ground rectangle (GLB metres) and its paving level */
const X0 = 0, X1 = 35, Z0 = -31, Z1 = 0, GROUND = 2.2;

function lcg(seed) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** a point `out` metres outside the rectangle, at fraction `f` of the way round it */
function ringPoint(f, out, v) {
  const w = X1 - X0, d = Z1 - Z0, per = 2 * (w + d);
  let t = ((f % 1) + 1) % 1 * per;
  if (t < w) return v.set(X0 + t, 0, Z1 + out);
  t -= w;
  if (t < d) return v.set(X1 + out, 0, Z1 - t);
  t -= d;
  if (t < w) return v.set(X1 - t, 0, Z0 - out);
  t -= w;
  return v.set(X0 - out, 0, Z0 + t);
}

const COMMON_VERT = /* glsl */ `
  attribute vec3 aPos;      // centre (world)
  attribute vec4 aSeed;     // x, y: half size (m); z: phase; w: variant 0..1
  uniform float uTime;
  varying vec2 vUv;
  varying vec4 vSeed;
  varying float vDist;`;

/** one instanced set of camera-facing quads */
function quads(count, fill, material) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const pos = new Float32Array(count * 3), seed = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) fill(i, pos, seed);
  geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  geo.instanceCount = count;
  const mesh = new THREE.Mesh(geo, material);
  mesh.frustumCulled = false;
  return mesh;
}

const NOISE = /* glsl */ `
  float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 x) {
    vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
  }`;

/**
 * @param {THREE.Scene} scene
 * @param {{ light?: boolean }} [opts]  light = phones: fewer of everything
 */
export function createEdge(scene, { light = false } = {}) {
  const group = new THREE.Group();
  group.name = 'edge';
  const rnd = lcg(977);
  const v = new THREE.Vector3();
  const uTime = { value: 0 };

  // ---- ground mist: big soft puffs in two rings just outside the cut, rolling slowly
  const mistN = light ? 44 : 84;
  const mistMat = new THREE.ShaderMaterial({
    uniforms: { uTime },
    vertexShader: /* glsl */ `${COMMON_VERT}
      void main() {
        vUv = position.xy;
        vSeed = aSeed;
        vec3 c = aPos;
        c.x += sin(uTime * 0.05 + aSeed.z) * 1.6;
        c.z += cos(uTime * 0.04 + aSeed.z * 1.7) * 1.6;
        c.y += sin(uTime * 0.07 + aSeed.z * 2.3) * 0.25;
        vec4 mv = viewMatrix * vec4(c, 1.0);
        mv.xy += position.xy * aSeed.xy;
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec4 vSeed;
      varying float vDist;
      ${NOISE}
      void main() {
        float r = length(vUv);
        vec2 q = vUv * 1.7 + vSeed.z * 7.0 + vec2(uTime * 0.02, -uTime * 0.013);
        float n = vn(q) * 0.6 + vn(q * 2.3 + 4.0) * 0.4;
        float a = (1.0 - smoothstep(0.25, 1.0, r)) * smoothstep(0.2, 0.75, n + 0.25 * (1.0 - r));
        a *= smoothstep(-1.0, -0.55, vUv.y);                    // no hard foot where it meets the ground
        a *= smoothstep(1.5, 6.0, vDist);                       // never a wall of fog in the camera's face
        // moonlit smoke: grey-blue, with a breath of teal or violet from the lights inside it
        vec3 col = mix(vec3(0.13, 0.16, 0.30), mix(vec3(0.10, 0.34, 0.42), vec3(0.34, 0.18, 0.55), vSeed.w), 0.5);
        gl_FragColor = vec4(col, a * 0.3);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  });
  const mist = quads(mistN, (i, pos, seed) => {
    const far = i % 3 === 0;
    ringPoint(i / mistN + rnd() * 0.01, far ? 8 + rnd() * 9 : 1.5 + rnd() * 4.5, v);
    const h = far ? 2.0 + rnd() * 1.6 : 1.4 + rnd() * 1.2;
    pos.set([v.x, GROUND - 0.6 + h * 0.75, v.z], i * 3);
    seed.set([(far ? 7 : 4.5) + rnd() * 4, h, rnd() * 6.283, rnd()], i * 4);
  }, mistMat);
  mist.renderOrder = 3;
  group.add(mist);

  // ---- pillars of light far out: tall narrow glows, breathing slowly (behind the mist)
  const pillarN = light ? 5 : 9;
  const pillarMat = new THREE.ShaderMaterial({
    uniforms: { uTime },
    vertexShader: /* glsl */ `${COMMON_VERT}
      void main() {
        vUv = position.xy;
        vSeed = aSeed;
        // upright: turned about the vertical to the camera, never tilted
        vec3 toCam = cameraPosition - aPos;
        vec3 right = normalize(vec3(toCam.z, 0.0, -toCam.x));
        vec3 w = aPos + right * position.x * aSeed.x + vec3(0.0, (position.y * 0.5 + 0.5) * aSeed.y, 0.0);
        vec4 mv = viewMatrix * vec4(w, 1.0);
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec4 vSeed;
      void main() {
        float x = abs(vUv.x), y = vUv.y * 0.5 + 0.5;
        float core = exp(-x * x * 26.0) * 0.55 + exp(-x * x * 3.5) * 0.45;
        float fall = (1.0 - smoothstep(0.0, 1.0, y)) * smoothstep(0.0, 0.06, y);
        float pulse = 0.72 + 0.28 * sin(uTime * (0.25 + 0.2 * vSeed.w) + vSeed.z);
        vec3 col = vSeed.w < 0.34 ? vec3(0.30, 0.95, 0.90) : vSeed.w < 0.67 ? vec3(0.62, 0.42, 1.0) : vec3(0.35, 0.62, 1.0);
        gl_FragColor = vec4(col * core * fall * pulse * 0.65, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pillars = quads(pillarN, (i, pos, seed) => {
    ringPoint((i + 0.35 + rnd() * 0.4) / pillarN, 14 + rnd() * 16, v);
    pos.set([v.x, GROUND - 1, v.z], i * 3);
    seed.set([1.1 + rnd() * 1.3, 16 + rnd() * 14, rnd() * 6.283, rnd()], i * 4);
  }, pillarMat);
  pillars.renderOrder = 2;
  group.add(pillars);

  // ---- will-o'-wisps: small lights wandering through the mist
  const wispN = light ? 26 : 60;
  const wispMat = new THREE.ShaderMaterial({
    uniforms: { uTime },
    vertexShader: /* glsl */ `${COMMON_VERT}
      void main() {
        vUv = position.xy;
        vSeed = aSeed;
        vec3 c = aPos;
        float t = uTime * (0.12 + 0.1 * aSeed.w) + aSeed.z;
        c.x += sin(t) * 1.4 + sin(t * 0.37 + 2.0) * 0.8;
        c.z += cos(t * 0.81) * 1.4 + cos(t * 0.29 + 1.0) * 0.8;
        c.y += sin(t * 1.3) * 0.45;
        vec4 mv = viewMatrix * vec4(c, 1.0);
        mv.xy += position.xy * aSeed.x;
        vDist = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec4 vSeed;
      void main() {
        float r = length(vUv);
        float glow = exp(-r * r * 9.0) * 0.5 + exp(-r * r * 90.0) * 1.3;
        float tw = 0.6 + 0.4 * sin(uTime * (0.7 + vSeed.w * 1.6) + vSeed.z * 3.0);
        vec3 col = vSeed.w < 0.4 ? vec3(0.35, 1.0, 0.92) : vSeed.w < 0.75 ? vec3(0.70, 0.50, 1.0) : vec3(1.0, 0.78, 0.45);
        gl_FragColor = vec4(col * glow * tw * (1.0 - smoothstep(0.7, 1.0, r)), 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const wisps = quads(wispN, (i, pos, seed) => {
    ringPoint(rnd(), 1.5 + rnd() * 11, v);
    pos.set([v.x, GROUND + 0.5 + rnd() * 2.6, v.z], i * 3);
    seed.set([0.28 + rnd() * 0.32, 0, rnd() * 6.283, rnd()], i * 4);
  }, wispMat);
  wisps.renderOrder = 4;
  group.add(wisps);

  scene.add(group);
  return {
    group,
    update(t) { uTime.value = t; },
    dispose() {
      group.removeFromParent();
      for (const m of [mist, pillars, wisps]) { m.geometry.dispose(); m.material.dispose(); }
    },
  };
}
