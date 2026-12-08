// The bright full-moon night over Draynor: a sky dome (deep indigo zenith → a luminous horizon, teal under the
// moon and violet-rose opposite it, moon glow, a nebula-coloured milky band, faint colour clouds), a dense star field and a big moon with a soft halo.
// Everything follows the camera (infinitely far), sits on the far plane (so any geometry hides it),
// ignores fog and writes no depth. 3 draw calls.
import * as THREE from 'three';

/** Direction to the moon in GLB space (azimuth 215°, elevation 20°; see docs/story-mode-draynor-notes.md). */
export const MOON_DIR = new THREE.Vector3(-0.539, 0.342, 0.770).normalize();
// milky band: a tilted great circle from low in the SSE up past the zenith, ~50° away from the moon, so it
// crosses the sky left of the text column when the camera looks south from the doorstep and the road
const BAND_NORMAL = new THREE.Vector3(-0.88, 0.305, 0.258).normalize();
const R = 420;

const NOISE = /* glsl */ `
  float h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float vnoise(vec3 x) {
    vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
  }`;

export function createSky(scene, { stars = 4200, calm = false } = {}) {
  const group = new THREE.Group();
  group.name = 'sky';
  group.renderOrder = -10;
  scene.add(group);

  // ---- dome
  const domeMat = new THREE.ShaderMaterial({
    uniforms: {
      uMoon: { value: MOON_DIR },
      uBand: { value: BAND_NORMAL },
      uZenith: { value: new THREE.Color('#02030f') },
      uHorizon: { value: new THREE.Color('#0f2c4c') },
      uHorizonFar: { value: new THREE.Color('#231648') },
      uBelow: { value: new THREE.Color('#0a1228') },
      uGlow: { value: new THREE.Color('#9fc2ee') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;   // on the far plane
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uMoon, uBand, uZenith, uHorizon, uHorizonFar, uBelow, uGlow;
      varying vec3 vDir;
      ${NOISE}
      void main() {
        vec3 d = normalize(vDir);
        float up = max(d.y, 0.0);
        float m = max(dot(d, uMoon), 0.0);
        // which side of the sky: 1 toward the moon (south-west), 0 opposite it
        float side = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(uMoon.xz));
        // horizon: luminous teal under the moon, turning violet-rose on the far side; the zenith a deep indigo
        vec3 hor = mix(uHorizonFar, uHorizon, smoothstep(0.15, 0.85, side));
        vec3 col = mix(hor, uZenith, pow(up, 0.42));           // deep soon above the horizon: stars read
        // a thin warm-rose afterglow hugging the far horizon, a cyan one under the moon
        float low = exp(-up * 9.0);
        col += mix(vec3(0.16, 0.04, 0.16), vec3(0.01, 0.07, 0.10), smoothstep(0.2, 0.8, side)) * low * 0.5;
        col = mix(col, uBelow, 1.0 - smoothstep(-0.25, 0.0, d.y));
        col += uGlow * (0.26 * pow(m, 90.0) + 0.03 * pow(m, 14.0));            // moonlit sky close round the moon
        col += vec3(0.012, 0.035, 0.05) * pow(m, 4.0);                         // a faint cyan wash on the moon's side
        // milky band: a noisy ribbon along a tilted great circle (dark lanes from the noise), dimmed at the
        // horizon and near the moon; coloured like a nebula: magenta and teal clouds drifting through blue
        float b = dot(d, uBand);
        float n = vnoise(d * 7.0) * 0.6 + vnoise(d * 19.0) * 0.4;
        float lane = smoothstep(0.35, 0.75, vnoise(d * 11.0 + 3.0));
        float band = exp(-b * b * 22.0) * (0.35 + 0.9 * n) * (1.0 - 0.45 * lane * exp(-b * b * 90.0))
                   * smoothstep(0.0, 0.18, d.y) * (1.0 - 0.8 * pow(m, 3.0));
        float hue = vnoise(d * 3.1 + 11.0);
        vec3 neb = mix(vec3(0.42, 0.16, 0.44), vec3(0.10, 0.36, 0.42), smoothstep(0.3, 0.7, hue));
        col += mix(vec3(0.22, 0.27, 0.40), neb, 0.7) * band * 1.9;
        // the band's bright heart: a galaxy core, warm white into magenta, where the band climbs highest
        float core = exp(-b * b * 60.0) * pow(max(d.y, 0.0), 1.5) * (0.5 + 0.8 * n);
        col += mix(vec3(0.55, 0.30, 0.50), vec3(0.75, 0.62, 0.55), n) * core * 0.55 * (1.0 - 0.8 * pow(m, 3.0));
        // wide, faint colour clouds off the band (violet and teal), so no part of the sky is one flat blue
        float cloud = smoothstep(0.42, 0.85, vnoise(d * 2.3 + 5.0) * 0.65 + vnoise(d * 5.7 + 1.0) * 0.35);
        col += mix(vec3(0.22, 0.06, 0.30), vec3(0.03, 0.17, 0.24), vnoise(d * 1.7 + 20.0)) * cloud
             * smoothstep(0.02, 0.3, d.y) * (1.0 - 0.7 * pow(m, 2.0)) * 0.7;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 16), domeMat);
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  group.add(dome);

  // ---- stars
  let s = 0x2545f491;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const pos = new Float32Array(stars * 3), seed = new Float32Array(stars * 3);
  const v = new THREE.Vector3(), t1 = new THREE.Vector3(), t2 = new THREE.Vector3();
  t1.set(1, 0, 0).cross(BAND_NORMAL).normalize(); t2.crossVectors(BAND_NORMAL, t1);
  for (let i = 0; i < stars; i++) {
    for (;;) {
      const pick = rnd();
      if (pick < 0.32) {
        // concentrated in the band
        const a = rnd() * Math.PI * 2, off = (rnd() + rnd() + rnd() - 1.5) * 0.16;
        v.copy(t1).multiplyScalar(Math.cos(a)).addScaledVector(t2, Math.sin(a)).addScaledVector(BAND_NORMAL, off).normalize();
      } else if (pick < 0.55) {
        // extra density in the low sky (the strips the street-level cameras see)
        const z = rnd() * 0.4, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - z * z);
        v.set(r * Math.cos(a), z, r * Math.sin(a));
      } else {
        const z = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - z * z);
        v.set(r * Math.cos(a), z, r * Math.sin(a));
      }
      if (v.y > -0.02 && v.dot(MOON_DIR) < 0.985) break;
    }
    pos.set([v.x * R * 0.98, v.y * R * 0.98, v.z * R * 0.98], i * 3);
    // brightness: many faint, few bright (power law); phase; twinkle speed
    seed.set([Math.pow(rnd(), 4.5), rnd() * 6.283, 0.6 + rnd() * 2.2], i * 3);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  sg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
  const starMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPR: { value: 1 }, uTwinkle: { value: calm ? 0 : 1 }, uMoon: { value: MOON_DIR } },
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      uniform float uTime, uPR, uTwinkle;
      uniform vec3 uMoon;
      varying float vA;
      varying vec3 vC;
      void main() {
        vec3 d = normalize(position);
        float mag = aSeed.x;
        float tw = 1.0 - uTwinkle * (0.35 * (0.5 + 0.5 * sin(uTime * aSeed.z + aSeed.y)) * (1.0 - mag));
        float ext = 0.35 + 0.65 * smoothstep(-0.02, 0.12, d.y);      // a little extinction near the horizon
        float moon = 1.0 - 0.8 * smoothstep(0.9, 0.985, dot(d, uMoon)); // washed out right next to the moon
        vA = (0.7 + 0.5 * mag) * tw * ext * moon;
        vC = mix(vec3(0.78, 0.86, 1.0), vec3(1.0, 0.93, 0.82), fract(aSeed.y * 3.7));
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = p.xyww;
        // 1.6 px for the many faint ones, up to ~4.5 px for the few bright ones (CSS px)
        gl_PointSize = (1.6 + 2.9 * mag) * uPR;
      }`,
    fragmentShader: /* glsl */ `
      varying float vA;
      varying vec3 vC;
      void main() {
        float r = length(gl_PointCoord - 0.5) * 2.0;
        float a = vA * (1.0 - smoothstep(0.3, 1.0, r));
        gl_FragColor = vec4(vC * a * 2.0, a);
      }`,
    transparent: true,
    depthWrite: false,
    depthTest: true,             // drawn on the far plane: hidden by any geometry (ceilings, roofs)
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const starPts = new THREE.Points(sg, starMat);
  starPts.renderOrder = -9;
  starPts.frustumCulled = false;
  group.add(starPts);

  // ---- moon: one camera-facing quad, disc + halo (additive)
  const moonMat = new THREE.ShaderMaterial({
    uniforms: { uDisc: { value: 0.16 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        c.xy += position.xy * vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
        vec4 p = projectionMatrix * c;
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uDisc;
      varying vec2 vUv;
      ${NOISE}
      void main() {
        float r = length(vUv);
        float rd = r / uDisc;
        // disc: limb-darkened, soft maria
        vec3 disc = vec3(0.0);
        if (rd < 1.0) {
          float z = sqrt(1.0 - rd * rd);
          float maria = smoothstep(0.45, 0.75, vnoise(vec3(vUv / uDisc * 2.2, 3.0)) * 0.7 + vnoise(vec3(vUv / uDisc * 5.0, 7.0)) * 0.3);
          disc = vec3(1.0, 0.98, 0.93) * (0.82 + 0.18 * z) * (1.0 - 0.2 * maria) * 2.6;
        }
        // values are written in display space (no tone mapping: an additive glow tone-mapped on its
        // own shifts hue where it meets the sky)
        float edge = 1.0 - smoothstep(0.97, 1.0, rd);          // crisp limb
        float o = max(r - uDisc, 0.0);
        float halo = (0.30 * exp(-o * 26.0) + 0.04 * exp(-o * 7.0)) * (1.0 - smoothstep(0.6, 1.0, r));
        vec3 col = min(disc, vec3(1.0)) * edge + vec3(0.78, 0.86, 1.0) * halo * (1.0 - edge);
        gl_FragColor = vec4(col, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    depthTest: true,             // drawn on the far plane: hidden by any geometry (ceilings, roofs)
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), moonMat);
  const MOON_R = R * 0.9;
  moon.position.copy(MOON_DIR).multiplyScalar(MOON_R);
  moon.scale.setScalar(MOON_R * Math.tan((14 * Math.PI) / 180));   // quad half-size: ±14° (halo); disc ≈ 4.5° across
  moon.renderOrder = -8;
  moon.frustumCulled = false;
  group.add(moon);

  return {
    group,
    update(t, camera, pixelRatio) {
      group.position.copy(camera.position);
      starMat.uniforms.uTime.value = t;
      starMat.uniforms.uPR.value = pixelRatio;
    },
    setCalm(c) { starMat.uniforms.uTwinkle.value = c ? 0 : 1; },
  };
}
