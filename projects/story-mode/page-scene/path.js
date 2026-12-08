// The camera's one continuous path through the Draynor cut, driven by scroll.
//
// Keyframes are camera position + look target in GLB metres. Some keyframes are "stops" bound to DOM
// sections (data-smp-stop="hero" | "desk" | "map" | "what" | "how" | "credits"): when that section's top
// reaches ~38% of the viewport, the camera arrives at its stop; a stop element with data-smp-hold="<k>" keeps
// the camera there for k more viewport heights of scrolling (a rest), then it walks on. Between stops the camera eases along a
// centripetal Catmull-Rom spline; the page scrolls natively (no scroll-jacking) and the camera follows
// through a critically damped spring.
//
// HERO (keyframe 0) and the walk out of the study (keyframes 1-3, the hero's tall scroll range on the
// desktop stage) are designed: the hero's look direction is solved every layout so the scrying window
// lands where CSS asks (--smp-anchor-x/-y, see mount.js / aimAt()); the walk turns left round the Wise
// Old Man at the east end of the middle-row bookcase (the window, and the DOM player pinned to it, slides
// off to the right and is left behind the bookcase), steps up to the writing desk on the south wall (the
// 'desk' stop: tips down onto the parchment, whose line is DOM text pinned to it, and rests there), goes west
// along the south half of the room to the treasure map by the door (the 'map' stop: the sentence writes itself
// on it and its route lights up) and turns right, out of the door. The 'what' stop is the street outside: a walk west past the bench and a low look
// back south-east at the residents on it. The 'how' stop is the notice board on the study's west wall, a few steps east of there. The 'credits' stop is the creators in the middle of the market. All keys are
// kept clear of walls (doorway x 18.09-18.90, lintel y 4.35; study ceiling 4.44) and of the residents.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const KEYS = [
  // --- final
  { stop: 'hero', p: V(24.25, 3.75, -19.25), t: V(21.7, 3.85, -18.9) },        // east end of the north corridor, eye 1.19 m, looking west; t is replaced by the solved aim
  // the walk out of the study (hero range): round the Wise Old Man, west along the south half, out of the door
  { p: V(23.85, 3.74, -19.0), t: V(22.0, 3.66, -16.2) },                          // a step toward the window, turning left to him: the window slides off to the right before he could pass in front of it
  { p: V(24.05, 3.72, -17.5), t: V(23.2, 3.62, -14.5) },                           // past him (≥ 1.1 m from his head), between the bookcase end and the east wall, facing the desk on the south wall
  // --- 'desk' (2026-12-05): the writing desk east of the stair top. The camera steps up to its front and tips
  // down onto the parchment on the inlay (the line on it is DOM text pinned to the page, anchors.js), the
  // candle and the orrery round it; it rests there (data-smp-hold) while the line writes itself, then walks on
  { stop: 'desk', p: V(24.08, 4.12, -16.32), t: V(24.12, 3.38, -15.58) },   // aimed a little east of the page: candle and quill in, the orrery mostly out
  // leaving: the head lifts and turns right, over the orrery to the stair top (an in-between gaze, so the turn
  // to the west is spread over the walk instead of a whip pan); the page slides off the bottom-left of the frame
  { p: V(23.55, 3.95, -16.4), t: V(21.9, 3.55, -15.75) },
  { p: V(22.7, 3.72, -16.5), t: V(18.6, 3.8, -15.85) },                           // the south half: stairs left, middle-row bookcase right; the gaze down the aisle, drifting left toward the map by the door
  { p: V(20.5, 3.79, -16.58), t: V(19.25, 3.92, -15.1) },                           // past the stair's foot (mid-aisle, between its side and the bookcase), the map ahead-left
  // --- 'map' (2026-12-05): the game's own treasure map on the south wall between the stair foot and the door.
  // The camera stops in front of it (0.88 m from it, the sheet ~8° off square-on, ~60% of the frame width, left of centre),
  // the door casing and the open door's moonlit view at the right edge, and rests (data-smp-hold) while the
  // sentence writes itself on the map and its dashed route lights up
  { stop: 'map', p: V(19.645, 3.82, -15.88), t: V(19.36, 4.02, -15.0) },
  { p: V(19.1, 3.82, -15.88), t: V(18.75, 3.92, -13.0) },                          // a step west, turning right to the open door
  { p: V(18.5, 3.82, -15.75), t: V(18.5, 3.92, -11.5) },                          // in front of the open door, aimed through its middle
  // --- 'what' (residents scene, 2026-12-05): out of the door the camera walks west along the grass strip in
  // front of the study, sinking as it goes and keeping its eye on the bench across the street (the view swings
  // from south-west through south), and stops north-west of the bench, low, looking SOUTH-EAST and a little up at
  // the three: Ned and Aggie on the bench facing it, Martin standing left, the house and the trees behind them and
  // the sentence standing on the road behind Martin (spell.js). Eye 1.1 m over the paving: low, not on the ground. The stop is a slow
  // move, not a halt (ease): the camera leaves it already walking toward the board.
  { p: V(18.35, 3.8, -14.55), t: V(15.5, 3.75, -10.9) },                            // through the doorway (x 18.09-18.90), the bench ahead-right
  { p: V(16.3, 3.5, -14.35), t: V(15.75, 3.68, -11.15) },                             // west along the strip, sinking
  { p: V(14.0, 3.42, -14.4), t: V(15.65, 3.66, -11.2) },                              // level with the bench: looking south
  { stop: 'what', ease: 0.5, p: V(11.7, 3.3, -14.2), t: V(15.58, 3.62, -11.23) },
  // --- 'how' (the notice board, 2026-12-07; the move simplified 2026-12-08): the game's board on the study's west
  // wall, facing the market. One move, no detour: the camera sets off east toward the board with its eye still on
  // the residents (they slide to the right of the frame), passes 1 m south of the stall (x 13.5-14.75, z < -15.1,
  // canopy top y ~3.95), and only then turns left to the board and steps up to it: 1.05 m from it, eye 1.35 m over
  // the ground there, ~3 deg off square-on. It rests there (data-smp-hold)
  { p: V(12.9, 3.46, -14.05), t: V(15.5, 3.65, -11.15) },                           // walking east, still watching the residents
  { p: V(14.2, 3.68, -14.1), t: V(15.9, 3.74, -12.0) },                             // level with the stall: the gaze starts to leave them
  { p: V(15.2, 3.85, -14.65), t: V(16.98, 3.9, -14.8) },                            // the turn left, the board coming in
  { stop: 'how', p: V(15.93, 3.95, -15.44), t: V(16.98, 3.945, -15.51) },
  // --- 'credits' (the creators, 2026-12-08): Phyce and Dragons Poor in the middle of the market (creators.js).
  // From the board the camera turns LEFT, the long way round (east -> north -> west -> south-south-west), stepping
  // back, walking round the pair between them and the stall (x 13.5-14.5, z -15.5..-16.5), sinking, and ends low (0.56 m over the paving)
  // north of the pair, looking south and up at them: the moon (azimuth 215, 20 up) between
  // their heads, the credits text small on their left
  { p: V(15.5, 3.85, -14.9), t: V(15.3, 3.8, -18.2) },                              // a step back, turning left: north
  { p: V(13.8, 3.45, -14.7), t: V(10.2, 3.3, -14.0) },                              // west between the stall and the pair (2 m from them), seeing them from the side
  { p: V(12.7, 2.95, -16.1), t: V(10.4, 3.2, -14.0) },                              // round the stall's corner to their front, sinking
  { stop: 'credits', p: V(11.71, 2.75, -16.59), t: V(9.99, 3.01, -14.14) },
];
export const STOP_NAMES = KEYS.filter((k) => k.stop).map((k) => k.stop);

export function createPath() {
  const pos = new THREE.CatmullRomCurve3(KEYS.map((k) => k.p.clone()), false, 'centripetal');
  const tgt = new THREE.CatmullRomCurve3(KEYS.map((k) => k.t.clone()), false, 'centripetal');
  const n = KEYS.length - 1;
  const stopU = KEYS.map((k, i) => (k.stop ? i / n : null)).filter((u) => u !== null);
  // a stop's `ease` = the slope (0 = rest) the camera leaves it with: > 0 makes the stop a slow move
  const stopEase = KEYS.filter((k) => k.stop).map((k) => k.ease ?? 0);
  return {
    pos,
    tgt,
    stopU,
    /** stop progress (0 .. stops-1, fractional) → curve parameter u, eased so the camera rests at stops */
    uAt(progress) {
      const i = Math.max(0, Math.min(stopU.length - 2, Math.floor(progress)));
      const f = THREE.MathUtils.clamp(progress - i, 0, 1);
      // cubic Hermite from 0 to 1: arrives at rest, leaves with slope s0 (smoothstep when s0 = 0)
      const s0 = stopEase[i];
      const e = f * f * (3 - 2 * f) + s0 * f * (1 - f) * (1 - f);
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
  let leaves = [0];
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
      // rests: the camera stays at a stop until `hold` viewport heights later (never past the next stop)
      leaves = anchors.map((a, i) => {
        const hold = i > 0 ? parseFloat(els[i]?.dataset.smpHold ?? '') || 0 : 0;
        const next = i < anchors.length - 1 ? anchors[i + 1] - 1 : Infinity;
        return Math.min(a + Math.max(0, hold) * vh, next);
      });
    },
    /** fractional stop index for a scroll offset */
    progress(y) {
      if (anchors.length < 2) return 0;
      for (let i = 0; i < anchors.length - 1; i++) {
        if (y < anchors[i + 1]) return i + Math.max(0, (y - leaves[i]) / (anchors[i + 1] - leaves[i]));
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
