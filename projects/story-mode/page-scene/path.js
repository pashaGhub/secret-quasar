// The camera's one continuous path through the Draynor cut, driven by scroll.
//
// Keyframes are camera position + look target in GLB metres. Some keyframes are "stops" bound to DOM
// sections (data-smp-stop="hero" | "what" | "how" | "envoi" | "credits"): when that section's top
// reaches ~38% of the viewport, the camera arrives at its stop. Between stops the camera eases along a
// centripetal Catmull-Rom spline; the page scrolls natively (no scroll-jacking) and the camera follows
// through a critically damped spring.
//
// HERO (keyframe 0) and the walk out of the study (keyframes 1-3, the hero's tall scroll range on the
// desktop stage) are designed: the hero's look direction is solved every layout so the scrying window
// lands where CSS asks (--smp-anchor-x/-y, see mount.js / aimAt()); the walk turns left round the Wise
// Old Man at the east end of the middle-row bookcase (the window, and the DOM player pinned to it, slides
// off to the right and is left behind the bookcase), goes west along the south half of the room and turns
// left out of the door. ALL LATER KEYFRAMES ARE
// PROVISIONAL: a calm walk along the road to the market, kept clear of walls (doorway x 18.09-18.90,
// lintel y 4.35; study ceiling 4.44). They will be redesigned section by section.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const KEYS = [
  // --- final
  { stop: 'hero', p: V(24.25, 3.75, -19.25), t: V(21.7, 3.85, -18.9) },        // east end of the north corridor, eye 1.19 m, looking west; t is replaced by the solved aim
  // the walk out of the study (hero range): round the Wise Old Man, west along the south half, out of the door
  { p: V(23.85, 3.74, -19.0), t: V(22.0, 3.66, -16.2) },                          // a step toward the window, turning left to him: the window slides off to the right before he could pass in front of it
  { p: V(24.05, 3.72, -17.5), t: V(23.2, 3.62, -14.5) },                           // past him (≥ 1.1 m from his head), between the bookcase end and the east wall, facing the desk on the south wall
  { p: V(22.7, 3.72, -16.5), t: V(18.2, 3.66, -16.35) },                          // the south half: stairs left, middle-row bookcase right, the rug and the aisle ahead
  { p: V(19.05, 3.76, -16.45), t: V(18.15, 3.86, -12.6) },                        // the aisle's foot: turning left to the door
  { p: V(18.5, 3.82, -15.75), t: V(18.5, 3.92, -11.5) },                          // in front of the open door, aimed through its middle
  // --- PROVISIONAL from here on
  { stop: 'what', p: V(18.5, 3.98, -13.7), t: V(18.15, 4.4, -9.72) },              // doorstep, looking S: the moon to the right of the text (SW)
  { p: V(17.6, 3.92, -12.6), t: V(13.8, 4.6, -9.6) },                             // on the road
  { stop: 'how', p: V(15.6, 3.85, -12.75), t: V(15.0, 4.25, -8.8) },               // road west, looking SSW: moon right, river mouth
  { stop: 'envoi', p: V(13.6, 3.75, -11.9), t: V(10.6, 3.6, -15.2) },             // market edge, stalls to the north
  { stop: 'credits', p: V(11.3, 3.8, -12.1), t: V(18.5, 4.3, -16.2) },            // market: looking NE back at the study door (bank corner kept off the right edge)
];
export const STOP_NAMES = KEYS.filter((k) => k.stop).map((k) => k.stop);

export function createPath() {
  const pos = new THREE.CatmullRomCurve3(KEYS.map((k) => k.p.clone()), false, 'centripetal');
  const tgt = new THREE.CatmullRomCurve3(KEYS.map((k) => k.t.clone()), false, 'centripetal');
  const n = KEYS.length - 1;
  const stopU = KEYS.map((k, i) => (k.stop ? i / n : null)).filter((u) => u !== null);
  return {
    pos,
    tgt,
    stopU,
    /** stop progress (0 .. stops-1, fractional) → curve parameter u, eased so the camera rests at stops */
    uAt(progress) {
      const i = Math.max(0, Math.min(stopU.length - 2, Math.floor(progress)));
      const f = THREE.MathUtils.clamp(progress - i, 0, 1);
      const e = f * f * (3 - 2 * f);
      return THREE.MathUtils.lerp(stopU[i], stopU[i + 1], e);
    },
    /** sample camera position/target at u */
    sample(u, outP, outT) {
      pos.getPoint(THREE.MathUtils.clamp(u, 0, 1), outP);
      tgt.getPoint(THREE.MathUtils.clamp(u, 0, 1), outT);
    },
    /** set the hero look target (keyframe 0) */
    setHeroTarget(v) { tgt.points[0].copy(v); },
  };
}

/**
 * Scroll → stop progress. Each stop element's anchor is the scroll offset at which its top reaches
 * `line` of the viewport (the hero's is 0). Measured on resize/layout change, not every frame.
 */
export function createScrollMap(getStops) {
  let anchors = [0];
  return {
    measure() {
      const els = getStops();
      const vh = innerHeight;
      const max = Math.max(1, document.documentElement.scrollHeight - vh);
      anchors = els.map((el, i) => {
        if (!el || i === 0) return 0;
        const top = el.getBoundingClientRect().top + scrollY;
        return Math.max(0, top - vh * 0.38);
      });
      // stops near the end of the page may lie past the real max scroll: spread those evenly between the
      // last reachable stop and the max scroll, so the final stop is reached at the bottom of the page
      const j = anchors.findIndex((a, i) => i > 0 && a > max - 1);
      if (j > 0) {
        const lo = anchors[j - 1], n = anchors.length - j;
        for (let k = 0; k < n; k++) anchors[j + k] = lo + ((max - lo) * (k + 1)) / n;
      }
      for (let i = 1; i < anchors.length; i++) anchors[i] = Math.max(anchors[i], anchors[i - 1] + 1);
    },
    /** fractional stop index for a scroll offset */
    progress(y) {
      if (anchors.length < 2) return 0;
      for (let i = 0; i < anchors.length - 1; i++) {
        if (y < anchors[i + 1]) return i + Math.max(0, (y - anchors[i]) / (anchors[i + 1] - anchors[i]));
      }
      return anchors.length - 1;
    },
  };
}

/** Critically damped spring toward a moving target (stable for any dt). */
export function spring(omega = 3.2) {
  let x = 0, v = 0, init = false;
  return {
    get value() { return x; },
    set(val) { x = val; v = 0; init = true; },
    step(target, dt) {
      if (!init) { this.set(target); return x; }
      const w = omega, e = Math.exp(-w * dt);
      const d = x - target;
      const nx = target + (d + (v + w * d) * dt) * e;
      v = (v - w * (v + w * d) * dt) * e;
      x = nx;
      return x;
    },
  };
}

/**
 * Turn `camera` (at its current position) so the world point `p` lands on NDC (nx, ny), with no roll.
 * Returns a look target 3 m along the solved direction.
 */
export function aimAt(camera, p, nx, ny, out = new THREE.Vector3()) {
  const d = out.copy(p).sub(camera.position);
  let yaw = Math.atan2(-d.x, -d.z);
  let pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
  const ty = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), tx = ty * camera.aspect;
  const q = new THREE.Vector3();
  camera.rotation.order = 'YXZ';
  for (let i = 0; i < 6; i++) {
    camera.rotation.set(pitch, yaw, 0);
    camera.updateMatrixWorld(true);
    q.copy(p).project(camera);
    yaw += Math.atan(nx * tx) - Math.atan(q.x * tx);
    pitch += Math.atan(q.y * ty) - Math.atan(ny * ty);
  }
  camera.rotation.set(pitch, yaw, 0);
  const dir = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation);
  return out.copy(camera.position).addScaledVector(dir, 3);
}
