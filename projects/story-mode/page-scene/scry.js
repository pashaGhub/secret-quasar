// The tome's scrying window: a rune-lit frame hanging in the study above the open tome. It is a world
// object (a quad from anchors.js); the sharp, clickable YouTube player is a DOM element projected onto
// the same quad every frame (anchors.js), so the inside of the frame is left empty for it. The frame's
// rune band is measured in the anchor's base px (≈ screen px at the hero stop). A soft beam and
// rising motes connect the open pages to the window's lower edge.
// 3 draw calls (frame, beam, motes); all additive and depth-tested (walls hide them from outside).
import * as THREE from 'three';

const PAD = 46;            // px of frame drawn around the player rect
const MOTES = 70;

const FRAME_FRAG = /* glsl */ `
  uniform vec2 uHalf;      // half size of the player rect, px
  uniform vec2 uSize;      // full plane size, px
  uniform float uTime, uAlpha;
  varying vec2 vUv;

  float sdBox(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
  float band(float x, float a, float b, float soft) { return smoothstep(a - soft, a, x) * (1.0 - smoothstep(b, b + soft, x)); }

  void main() {
    vec2 p = (vUv - 0.5) * uSize;
    float sd = sdBox(p, uHalf);
    if (sd < -1.0) discard;
    vec3 gold = vec3(1.0, 0.80, 0.50);
    vec3 pale = vec3(1.0, 0.93, 0.78);
    float a = 0.0;
    vec3 col = vec3(0.0);

    // two gilt rules
    float l1 = band(sd, 1.5, 3.0, 0.9);
    float l2 = band(sd, 9.0, 9.9, 0.8) * 0.55;
    col += pale * l1 * 1.1 + gold * l2;

    // rune band: glyphs every 24 px along each edge, a slow wave of light running around
    bool side = (abs(p.x) - uHalf.x) > (abs(p.y) - uHalf.y);
    float along = side ? p.y : p.x;
    float edgeId = side ? (p.x > 0.0 ? 1.0 : 3.0) : (p.y > 0.0 ? 0.0 : 2.0);
    float cellW = 24.0;
    float ci = floor(along / cellW);
    vec2 g = vec2((fract(along / cellW) - 0.5) * cellW, sd - 17.0);
    float h = fract(sin(ci * 12.9898 + edgeId * 78.233) * 43758.5453);
    float glyph;
    if (h < 0.4) glyph = 1.0 - smoothstep(3.0, 4.2, abs(g.x) + abs(g.y));                  // diamond
    else if (h < 0.75) glyph = (1.0 - smoothstep(0.7, 1.5, abs(g.x))) * (1.0 - smoothstep(3.8, 4.6, abs(g.y)));   // stave
    else glyph = (1.0 - smoothstep(0.7, 1.5, abs(abs(g.x) - 2.2))) * (1.0 - smoothstep(3.0, 3.8, abs(g.y)));    // double stave
    glyph *= band(sd, 11.5, 22.5, 1.0);
    float wave = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 0.9 - along * 0.018 + edgeId * 1.7), 3.0);
    col += pale * glyph * wave * 0.9;

    // corner gems
    vec2 c = abs(p) - (uHalf + 17.0);
    float gem = 1.0 - smoothstep(6.0, 7.5, abs(c.x) + abs(c.y));
    float gemCore = 1.0 - smoothstep(2.0, 3.5, abs(c.x) + abs(c.y));
    col += gold * gem * 0.9 + pale * gemCore * 0.8;

    // soft light around it, strongest along the bottom edge (where the beam arrives)
    float glow = exp(-max(sd, 0.0) / 16.0) * 0.30 + exp(-max(sd, 0.0) / 5.0) * 0.25;
    glow *= 1.0 + 0.6 * (1.0 - smoothstep(-uHalf.y, 0.0, p.y));
    col += vec3(1.0, 0.62, 0.30) * glow;
    // fade the plane's own border
    float edgeFade = 1.0 - smoothstep(${PAD - 12}.0, ${PAD}.0, sd);
    gl_FragColor = vec4(col * uAlpha * edgeFade, 1.0);
  }`;

/** Frame band width in the anchor's base px (the DOM caption sits below it). */
export const SCRY_PAD = PAD;

export function createScry(scene, glowTex, { calm = false } = {}) {
  // ---- frame (world quad around the anchor)
  const frameMat = new THREE.ShaderMaterial({
    uniforms: { uHalf: { value: new THREE.Vector2(1, 1) }, uSize: { value: new THREE.Vector2(2, 2) }, uTime: { value: 0 }, uAlpha: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: FRAME_FRAG,
    transparent: true, depthTest: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), frameMat);
  frame.renderOrder = 20;
  frame.frustumCulled = false;
  frame.matrixAutoUpdate = false;
  scene.add(frame);

  // ---- beam (world space, 4 vertices)
  const beamGeo = new THREE.BufferGeometry();
  beamGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
  beamGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
  beamGeo.setIndex([0, 1, 2, 2, 1, 3]);
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAlpha: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform float uTime, uAlpha;
      varying vec2 vUv;
      void main() {
        float x = abs(vUv.x * 2.0 - 1.0);
        float core = pow(1.0 - x, 2.2);
        float streak = 0.65 + 0.35 * sin(vUv.y * 22.0 - uTime * 2.2 + sin(vUv.x * 9.0) * 2.0);
        float ends = smoothstep(0.0, 0.12, vUv.y) * (0.55 + 0.45 * (1.0 - smoothstep(0.7, 1.0, vUv.y)));
        vec3 col = mix(vec3(1.0, 0.66, 0.32), vec3(1.0, 0.9, 0.7), vUv.y);
        gl_FragColor = vec4(col * core * streak * ends * 0.6 * uAlpha, 1.0);
      }`,
    transparent: true, depthTest: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.renderOrder = 18;
  beam.frustumCulled = false;
  scene.add(beam);

  // ---- motes rising from the pages into the window
  let s = 0x51ed27;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const seed = new Float32Array(MOTES * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = rnd();
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 3), 3));
  moteGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const moteMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uAlpha: { value: 0 }, uPR: { value: 1 }, uScale: { value: 400 }, uMaxPx: { value: 6 },
      uA: { value: new THREE.Vector3() }, uB0: { value: new THREE.Vector3() }, uB1: { value: new THREE.Vector3() },
      uR: { value: new THREE.Vector3(1, 0, 0) }, uMap: { value: glowTex },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      uniform float uTime, uPR, uScale, uMaxPx;
      uniform vec3 uA, uB0, uB1, uR;
      varying float vA;
      void main() {
        float speed = mix(0.08, 0.2, aSeed.w);
        float t = fract(aSeed.x + uTime * speed);
        // a narrow column from the pages to the middle of the window's bottom edge
        vec3 a = uA + uR * (aSeed.y - 0.5) * 0.24;
        vec3 b = mix(uB0, uB1, 0.3 + 0.4 * aSeed.z);
        vec3 p = mix(a, b, t * t * (3.0 - 2.0 * t));
        p += uR * sin(uTime * (0.7 + aSeed.w) + aSeed.y * 20.0) * 0.05 * sin(3.1416 * t);
        vA = smoothstep(0.0, 0.15, t) * (1.0 - smoothstep(0.75, 1.0, t)) * (0.5 + 0.5 * aSeed.y);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        // small sparks, never lens-sized blobs (capped in CSS px)
        gl_PointSize = min(mix(1.5, 4.0, aSeed.w) * uScale / max(-mv.z, 0.2) * 0.012, uMaxPx) * uPR;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uAlpha;
      uniform sampler2D uMap;
      varying float vA;
      void main() {
        float a = texture2D(uMap, gl_PointCoord).a * vA * uAlpha;
        gl_FragColor = vec4(vec3(1.0, 0.82, 0.55) * a * 1.4, 1.0);
      }`,
    transparent: true, depthTest: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.renderOrder = 19;
  motes.frustumCulled = false;
  scene.add(motes);

  const b0 = new THREE.Vector3(), b1 = new THREE.Vector3(), basis = new THREE.Matrix4();
  const out = {
    /** bottom centre of the window in world space (for the window light) */
    lightPos: new THREE.Vector3(),
    alpha: 0,
  };

  /**
   * @param {number} t  time, s
   * @param {object | null} q  the anchor item (anchors.js): tl, right, up, normal, def.{center,width,height}, W, s
   * @param {THREE.Vector3} pages  world point the beam starts from
   * @param {number} alpha  0..1 overall visibility
   * @param {number} pixelRatio
   * @param {number} vw  viewport width (CSS px)
   * @param {number} vh  viewport height (CSS px)
   * @param {number} [moteAlpha]  motes' visibility (fade out earlier than the frame); defaults to alpha
   */
  out.update = (t, q, pages, alpha, pixelRatio, vw, vh, moteAlpha = alpha) => {
    const time = calm ? 7.5 : t;
    frameMat.uniforms.uTime.value = time;
    beamMat.uniforms.uTime.value = time;
    moteMat.uniforms.uTime.value = time;
    moteMat.uniforms.uPR.value = pixelRatio;
    moteMat.uniforms.uScale.value = vh;
    moteMat.uniforms.uMaxPx.value = vw < 768 ? 5 : 7;
    if (!q || !q.W || alpha <= 0.001) {
      frame.visible = beam.visible = motes.visible = false;
      out.alpha = 0;
      return;
    }
    frame.visible = beam.visible = true;
    motes.visible = moteAlpha > 0.001;
    out.alpha = alpha;

    const { width: w, height: h, center } = q.def;
    const Hpx = q.W * (h / w);
    const padM = PAD * q.s;
    basis.makeBasis(q.right, q.up, q.normal).setPosition(center);
    frame.matrix.copy(basis).scale(b0.set(w + 2 * padM, h + 2 * padM, 1));
    frame.matrixWorldNeedsUpdate = true;
    frameMat.uniforms.uHalf.value.set(q.W / 2, Hpx / 2);
    frameMat.uniforms.uSize.value.set(q.W + PAD * 2, Hpx + PAD * 2);
    frameMat.uniforms.uAlpha.value = alpha;

    // window's bottom edge (slightly inset)
    const by = h - 4 * q.s;
    b0.copy(q.tl).addScaledVector(q.up, -by).addScaledVector(q.right, w * 0.2);
    b1.copy(q.tl).addScaledVector(q.up, -by).addScaledVector(q.right, w * 0.8);
    out.lightPos.lerpVectors(b0, b1, 0.5);
    const right = q.right;

    const pos = beamGeo.attributes.position;
    const bw = 0.16;
    pos.setXYZ(0, pages.x - right.x * bw, pages.y - right.y * bw, pages.z - right.z * bw);
    pos.setXYZ(1, pages.x + right.x * bw, pages.y + right.y * bw, pages.z + right.z * bw);
    pos.setXYZ(2, b0.x, b0.y, b0.z);
    pos.setXYZ(3, b1.x, b1.y, b1.z);
    pos.needsUpdate = true;
    beamMat.uniforms.uAlpha.value = alpha;

    moteMat.uniforms.uA.value.copy(pages);
    moteMat.uniforms.uB0.value.copy(b0);
    moteMat.uniforms.uB1.value.copy(b1);
    moteMat.uniforms.uR.value.copy(right);
    moteMat.uniforms.uAlpha.value = moteAlpha;
  };
  return out;
}
