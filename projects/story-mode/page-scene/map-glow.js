// The treasure map's route lighting up (the 'map' stop): the game's own five dashes on the map by the front
// door glow one after another, bottom to top (toward the compass star, the map's mark), in the scrying window's
// amber magic (scry.js colours), then the star itself lights; all hold softly. One additive mesh: per dash a flat quad round the dash's own corners, widened by a margin for the
// halo, 1.5 mm in front of the dash's most proud corner (the game's dashes are tilted up to 8 mm across their
// 1.7 cm width: a quad on their corners would dip behind them), so it is depth-tested in front of the drawing
// without z-fighting (the walls still hide it). The fragment shader measures the distance to the dash's own quadrilateral (the game's corners, in the
// dash's frame), so the core covers exactly the game's drawing at every camera position. 1 draw call.
import * as THREE from 'three';

/** halo margin around each dash (m) */
const MARGIN = 0.014;
/** how far in front of the sheet the glow lies (m) */
const LIFT = 0.0015;
/** s between two dashes lighting; s one dash takes to fill from its bottom end to its top end */
const DASH_STEP = 0.24;
const DASH_FILL = 0.2;

const FRAG = /* glsl */ `
  uniform float uT, uAlpha, uTime, uCount;
  varying vec2 vLoc;          // (along from the top end, across from the centre line), m
  varying vec2 vDash;         // (index, length), m
  varying vec4 vQ0, vQ1;      // the game's four corners in the same frame
  // signed distance to a quadrilateral (iq's polygon SDF)
  float sdQuad(vec2 p, vec2 v0, vec2 v1, vec2 v2, vec2 v3) {
    vec2 v[4]; v[0] = v0; v[1] = v1; v[2] = v2; v[3] = v3;
    float d = dot(p - v[0], p - v[0]);
    float sg = 1.0;
    for (int i = 0; i < 4; i++) {
      vec2 a = v[i], b = v[i == 3 ? 0 : i + 1];
      vec2 e = b - a, w = p - a;
      vec2 q = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
      d = min(d, dot(q, q));
      bvec3 c = bvec3(p.y >= a.y, p.y < b.y, e.x * w.y > e.y * w.x);
      if (all(c) || all(not(c))) sg = -sg;
    }
    return sg * sqrt(d);
  }
  void main() {
    float s = vLoc.x, L = vDash.y;
    float d = sdQuad(vLoc, vQ0.xy, vQ0.zw, vQ1.xy, vQ1.zw);
    // this dash's clock (the bottom dash first): it fills from its bottom end up, flares, then settles to a soft hold
    float t = uT - (uCount - 1.0 - vDash.x) * ${DASH_STEP.toFixed(3)};
    if (t <= 0.0) discard;
    float front = clamp(t / ${DASH_FILL.toFixed(3)}, 0.0, 1.0) * (L + 0.02);
    float lit = 1.0 - smoothstep(front - 0.006, front, L - s);
    float flare = exp(-max(t - ${DASH_FILL.toFixed(3)}, 0.0) / 0.7);
    float breathe = 0.94 + 0.06 * sin(uTime * 1.3 + vDash.x * 0.9);
    float level = mix(0.38 * breathe, 0.8, flare) * lit;
    vec3 gold = vec3(1.0, 0.80, 0.50);
    vec3 pale = vec3(1.0, 0.93, 0.78);
    float core = 1.0 - smoothstep(-0.0008, 0.0012, d);
    float halo = exp(-max(d, 0.0) / 0.0045) * 0.4 + exp(-max(d, 0.0) / 0.011) * 0.16;
    halo *= 1.0 - smoothstep(${(MARGIN * 0.6).toFixed(4)}, ${MARGIN.toFixed(4)}, d);
    // the halo ends with the dash (3 mm past its ends): neighbouring dashes' halos do not add up into knots
    halo *= 1.0 - smoothstep(0.0, 0.003, max(-s, s - L));
    // an ember, not a tube: hottest (pale) along the dash's middle, deeper gold to its edges
    float heat = smoothstep(-0.0005, -0.0045, d);
    vec3 ember = mix(vec3(1.0, 0.62, 0.30), mix(gold, pale, 0.4 + 0.6 * flare), heat);
    vec3 col = ember * core * 0.6 + vec3(1.0, 0.62, 0.30) * halo;
    gl_FragColor = vec4(col * level * uAlpha, 1.0);
  }`;

/**
 * @param {THREE.Scene} scene
 * @param {number[][][]} dashes  per dash, corners [a, b, c, d] (a–b the top end, c–d the bottom end)
 * @param {number[][][]} [star]  the compass star's triangles (the game's own), lit after the last dash
 */
export function createMapGlow(scene, dashes, star = []) {
  const pos = [], loc = [], info = [], q0 = [], q1 = [], index = [];
  const V = (p) => new THREE.Vector3(...p);
  dashes.forEach((corners, i) => {
    const [a, b, c, d] = corners.map(V);
    const top = a.clone().add(b).multiplyScalar(0.5);
    const bot = c.clone().add(d).multiplyScalar(0.5);
    const u = bot.clone().sub(top);
    const L = u.length();
    u.normalize();
    const v = b.clone().sub(a);
    v.addScaledVector(u, -v.dot(u)).normalize();          // across, from the a/d side to the b/c side
    const hw = (a.distanceTo(b) + c.distanceTo(d)) / 4;
    const base = pos.length / 3;
    // the dash's frame: origin the top end's midpoint, x along the dash, y across it
    const local = (p) => [p.clone().sub(top).dot(u), p.clone().sub(top).dot(v)];
    const Q = [a, b, c, d].map(local).flat();
    // corners of the widened quad (the room side is −z)
    const front = Math.min(a.z, b.z, c.z, d.z) - LIFT;
    for (const [end, side, src] of [[top, -1, a], [top, 1, b], [bot, 1, c], [bot, -1, d]]) {
      const along = end === top ? -MARGIN : MARGIN;
      const p = end.clone().addScaledVector(u, along).addScaledVector(v, side * (hw + MARGIN));
      p.z = src.z;
      loc.push(...local(p));
      p.z = front;
      pos.push(p.x, p.y, p.z);
      info.push(i, L);
      q0.push(Q[0], Q[1], Q[2], Q[3]);
      q1.push(Q[4], Q[5], Q[6], Q[7]);
    }
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aLoc', new THREE.Float32BufferAttribute(loc, 2));
  geo.setAttribute('aDash', new THREE.Float32BufferAttribute(info, 2));
  geo.setAttribute('aQ0', new THREE.Float32BufferAttribute(q0, 4));
  geo.setAttribute('aQ1', new THREE.Float32BufferAttribute(q1, 4));
  geo.setIndex(index);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: -1 }, uAlpha: { value: 0 }, uTime: { value: 0 }, uCount: { value: dashes.length } },
    vertexShader: /* glsl */ `
      attribute vec2 aLoc, aDash;
      attribute vec4 aQ0, aQ1;
      varying vec2 vLoc, vDash;
      varying vec4 vQ0, vQ1;
      void main() {
        vLoc = aLoc;
        vDash = aDash;
        vQ0 = aQ0;
        vQ1 = aQ1;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: FRAG,
    transparent: true, depthTest: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'map-route-glow';
  mesh.renderOrder = 20;
  mesh.visible = false;
  scene.add(mesh);
  const routeDur = (dashes.length - 1) * DASH_STEP + DASH_FILL;
  const starGlow = star.length ? createStar(scene, star) : null;
  return {
    mesh,
    /** seconds the whole route takes to light */
    duration: routeDur + (starGlow ? STAR_FILL : 0),
    /**
     * @param {number} t  s since the route started (< 0: not yet)
     * @param {number} alpha  0..1
     * @param {number} time  the scene clock (s), for the slow breathing of the hold
     */
    update(t, alpha, time) {
      mesh.visible = t > 0 && alpha > 0.001;
      mat.uniforms.uT.value = t;
      mat.uniforms.uAlpha.value = alpha;
      mat.uniforms.uTime.value = time;
      starGlow?.update(t - routeDur + 0.05, alpha, time);
    },
  };
}

/** s the star takes to light once the route reaches it */
const STAR_FILL = 0.45;

/** The compass star at the route's end: the game's own four blades as an additive ember (lit from the centre
 * out), plus a soft halo quad round it. 2 small draw calls, same depth rules as the dashes. */
function createStar(scene, tris) {
  const V = (p) => new THREE.Vector3(...p);
  const pts = tris.flat().map(V);
  // the blades share one vertex: the star's centre
  const key = (p) => p.toArray().join(',');
  const count = new Map();
  pts.forEach((p) => count.set(key(p), (count.get(key(p)) ?? 0) + 1));
  const centre = pts.find((p) => count.get(key(p)) === tris.length) ?? pts.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length);
  const radius = Math.max(...pts.map((p) => p.distanceTo(centre)));
  const front = Math.min(...pts.map((p) => p.z)) - LIFT;
  const pos = [], rad = [];
  pts.forEach((p) => { pos.push(p.x, p.y, p.z - LIFT); rad.push(p.distanceTo(centre) / radius); });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aRad', new THREE.Float32BufferAttribute(rad, 1));
  const uniforms = { uT: { value: -1 }, uAlpha: { value: 0 }, uTime: { value: 0 } };
  const common = { uniforms, transparent: true, depthTest: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide };
  const LEVEL = /* glsl */ `
    uniform float uT, uAlpha, uTime;
    float level(float r) {
      if (uT <= 0.0) return 0.0;
      float front = clamp(uT / ${STAR_FILL.toFixed(3)}, 0.0, 1.0) * 1.15;
      float lit = 1.0 - smoothstep(front - 0.15, front, r);
      float flare = exp(-max(uT - ${STAR_FILL.toFixed(3)}, 0.0) / 0.8);
      float breathe = 0.94 + 0.06 * sin(uTime * 1.3 + 4.0);
      return mix(0.42 * breathe, 0.9, flare) * lit * uAlpha;
    }`;
  const blades = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    ...common,
    vertexShader: /* glsl */ `
      attribute float aRad;
      varying float vRad;
      void main() { vRad = aRad; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${LEVEL}
      varying float vRad;
      void main() {
        vec3 col = mix(vec3(1.0, 0.86, 0.62), vec3(1.0, 0.62, 0.30), smoothstep(0.1, 1.0, vRad));
        gl_FragColor = vec4(col * 0.9 * level(vRad), 1.0);
      }`,
  }));
  const R = radius * 1.7;
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(2 * R, 2 * R), new THREE.ShaderMaterial({
    ...common,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      ${LEVEL}
      varying vec2 vUv;
      void main() {
        float r = length(vUv);
        float g = exp(-r * r * 5.0) * 0.22 * (1.0 - smoothstep(0.7, 1.0, r));
        gl_FragColor = vec4(vec3(1.0, 0.62, 0.30) * g * level(r * 0.6), 1.0);
      }`,
  }));
  halo.position.set(centre.x, centre.y, front - 0.0005);
  halo.rotation.y = Math.PI;            // the sheet faces the room (-z)
  const group = new THREE.Group();
  group.name = 'map-star-glow';
  group.add(blades, halo);
  blades.renderOrder = halo.renderOrder = 20;
  group.visible = false;
  scene.add(group);
  return {
    group,
    update(t, alpha, time) {
      group.visible = t > 0 && alpha > 0.001;
      uniforms.uT.value = t;
      uniforms.uAlpha.value = alpha;
      uniforms.uTime.value = time;
    },
  };
}
