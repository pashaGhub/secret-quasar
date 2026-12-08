// World-anchored DOM: page content that lives at a place in the scene instead of in the page flow.
//
// An element marked data-smp-anchor="<name>" is pinned to a flat rectangle in the world (a "quad":
// centre, width and height in metres, facing a direction). Every frame, in the same rAF as the
// render and from the same camera matrices, the element (position: fixed, top-left at 0,0,
// transform-origin 0 0) gets a CSS matrix3d that is the exact perspective projection of that quad:
// it shifts, scales and skews like an object in the room. The quad itself is the element's child
// marked data-smp-anchor-quad (or the whole element); everything else in the element (a caption
// above or below it) lies in the same plane around it.
//
// The element's base width W (CSS px) is chosen at layout so the quad is drawn at ~1:1 at its stop
// (sharp text, a sane iframe layout); the engine writes it to --smp-anchor-w. Where the quad lands
// at its stop comes from CSS: --smp-anchor-x / --smp-anchor-y on the element (viewport fractions of
// the quad's centre), read at layout by the caller (see mount.js).
//
// Visibility: the element fades out and turns inert (no pointer events, out of the tab order,
// visibility: hidden once gone) when the quad nears the camera plane, turns edge-on or away, covers
// too much of the screen, or the camera leaves the room the quad is in. It is never removed from the
// DOM (a playing video keeps playing).
//
// Def: { name, center: Vector3, width, height, room?: Box3, normal?: Vector3, right?: Vector3, facing?: [lo, hi], passive?: bool }
//   normal  facing direction (unit); set later with orient() if omitted
//   right   the quad's reading direction (+x of the element), for quads lying on a surface (normal = world up),
//           where "up × normal" is undefined; projected into the quad's plane. The element's top edge is then
//           normal × right (for a page on a desk read from its near side: the far edge)
//   facing  cosine range (normal · direction to the camera) over which the element fades in; default
//           [0.45, 0.7]. A page lying on a desk is seen from above at 30–50°: a lower range suits it
//   room    the camera must be inside this box for the element to show (a cheap wall test)
//   large   the element may fill the screen and run past its edges (a phone reading one part of it at a time):
//           no fade for covering too much of the view
//   passive the element holds no interactive content (plain text): when hidden it only goes transparent and
//           click-through (opacity 0, pointer-events none), so it stays in the accessibility tree; no inert,
//           no visibility: hidden
import * as THREE from 'three';

const _m = new THREE.Matrix4();
const _q = new THREE.Vector4();
const _c = new THREE.Vector3();
const _corner = new THREE.Vector3();

/**
 * @param {HTMLElement} page
 * @param {Array<{ name: string, center: THREE.Vector3, width: number, height: number, room?: THREE.Box3, normal?: THREE.Vector3, right?: THREE.Vector3, facing?: number[], passive?: boolean }>} defs
 */
export function createAnchors(page, defs) {
  const items = defs.map((d) => ({
    def: d,
    el: null,
    W: 0,              // base width, CSS px
    elH: 0,            // element height, CSS px (incl. content around the quad)
    offX: 0, offY: 0,  // the quad's top-left inside the element, CSS px (untransformed layout)
    origin: new THREE.Vector3(),   // world point of the element's (0, 0)
    right: new THREE.Vector3(1, 0, 0),
    up: new THREE.Vector3(0, 1, 0),
    normal: (d.normal ?? new THREE.Vector3(0, 0, 1)).clone().normalize(),
    tl: new THREE.Vector3(),
    s: 0,              // metres per base px
    alpha: 0,
    shown: null,       // last applied visible state (null = never applied)
    lastT: '',
    lastO: '',
    corners: [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()],
  }));
  const byName = new Map(items.map((it) => [it.def.name, it]));

  const basis = (it) => {
    // right = up(world) × normal (no roll), or the given reading direction; up = normal × right
    const n = it.normal;
    if (it.def.right) it.right.copy(it.def.right).addScaledVector(n, -it.def.right.dot(n));
    else it.right.set(0, 1, 0).cross(n);
    if (it.right.lengthSq() < 1e-6) it.right.set(1, 0, 0);
    it.right.normalize();
    it.up.copy(n).cross(it.right).normalize();
    it.tl.copy(it.def.center)
      .addScaledVector(it.right, -it.def.width / 2)
      .addScaledVector(it.up, it.def.height / 2);
    it.s = it.W > 0 ? it.def.width / it.W : 0;
    it.origin.copy(it.tl).addScaledVector(it.right, -it.offX * it.s).addScaledVector(it.up, it.offY * it.s);
  };
  items.forEach(basis);

  /** screen-space homogeneous row values of C·[vec, w] (C = projection·view) */
  const toScreen = (C, x, y, z, w, vw, vh, out) => {
    _q.set(x, y, z, w).applyMatrix4(C);
    out[0] = 0.5 * vw * (_q.x + _q.w);
    out[1] = 0.5 * vh * (_q.w - _q.y);
    out[2] = _q.w;
  };
  const A = [0, 0, 0], B = [0, 0, 0], T = [0, 0, 0];

  const clearStyle = (it) => {
    const el = it.el;
    if (!el) return;
    el.style.removeProperty('transform');
    el.style.removeProperty('opacity');
    el.style.removeProperty('visibility');
    el.style.removeProperty('--smp-anchor-w');
    el.inert = false;
    it.shown = null;
    it.lastT = it.lastO = '';
  };

  return {
    items,
    get: (name) => byName.get(name),

    /** find the elements (call when the DOM may have changed) */
    bind() {
      for (const it of items) {
        const el = page.querySelector(`[data-smp-anchor="${it.def.name}"]`);
        if (el !== it.el) { clearStyle(it); it.el = el; }
      }
    },

    /** turn a quad to face the camera head-on (parallel to its image plane), e.g. at its stop */
    orient(name, camera) {
      const it = byName.get(name);
      if (!it) return;
      camera.updateMatrixWorld();
      camera.getWorldDirection(it.normal).negate();
      basis(it);
    },

    /**
     * Base size: W = the quad's projected width with `camera` where it is now (its stop), so the
     * element is drawn ~1:1 there. Writes --smp-anchor-w; reads the element's height (layout time).
     */
    size(name, camera, vw, vh, { min = 360, max = 1600 } = {}) {
      const it = byName.get(name);
      if (!it?.el) return 0;
      camera.updateMatrixWorld();
      const p = [0, 1, 2, 3].map((k) => {
        _corner.copy(it.tl)
          .addScaledVector(it.right, k & 1 ? it.def.width : 0)
          .addScaledVector(it.up, k & 2 ? -it.def.height : 0)
          .project(camera);
        return new THREE.Vector2((_corner.x * 0.5 + 0.5) * vw, (0.5 - _corner.y * 0.5) * vh);
      });
      const w = (p[0].distanceTo(p[1]) + p[2].distanceTo(p[3])) / 2;
      it.W = Math.round(THREE.MathUtils.clamp(w, min, max));
      it.el.style.setProperty('--smp-anchor-w', `${it.W}px`);
      // layout offsets (offsetTop chain: unaffected by the element's own transform)
      it.offX = it.offY = 0;
      const quad = it.el.querySelector('[data-smp-anchor-quad]');
      for (let e = quad; e && e !== it.el; e = /** @type {HTMLElement} */ (e.offsetParent)) {
        it.offX += e.offsetLeft;
        it.offY += e.offsetTop;
      }
      it.elH = it.el.offsetHeight || it.W * (it.def.height / it.def.width);
      basis(it);
      return it.W;
    },

    /**
     * Per frame. `gate` (0..1) multiplies every anchor's alpha (0 = stage off: styles are cleared).
     * No layout reads here.
     */
    update(camera, vw, vh, gate = 1) {
      _m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      for (const it of items) {
        if (!it.el || !it.W) continue;
        if (gate <= 0) { if (it.shown !== null) clearStyle(it); it.alpha = 0; continue; }
        const a = _c.copy(it.right).multiplyScalar(it.s);
        toScreen(_m, a.x, a.y, a.z, 0, vw, vh, A);
        const b = _c.copy(it.up).multiplyScalar(-it.s);
        toScreen(_m, b.x, b.y, b.z, 0, vw, vh, B);
        toScreen(_m, it.origin.x, it.origin.y, it.origin.z, 1, vw, vh, T);

        // corners of the whole element (quad + caption) in clip w (≈ view depth)
        const H = it.W * (it.def.height / it.def.width);
        const eh = Math.max(H + it.offY, it.elH);
        let minW = Infinity;
        for (let k = 0; k < 4; k++) {
          const u = k & 1 ? it.W : 0, v = k & 2 ? eh : 0;
          minW = Math.min(minW, T[2] + A[2] * u + B[2] * v);
        }
        // projected quad, clockwise from top-left (for the size test and for callers)
        let area = 0, edge = 0;
        if (minW > 1e-3) {
          for (let k = 0; k < 4; k++) {
            const u = it.offX + (k === 1 || k === 2 ? it.W : 0), v = it.offY + (k >= 2 ? H : 0);
            const w = T[2] + A[2] * u + B[2] * v;
            it.corners[k].set((T[0] + A[0] * u + B[0] * v) / w, (T[1] + A[1] * u + B[1] * v) / w);
          }
          // how much of the screen it covers: its bounding box clipped to the viewport (a quad sliding
          // out over an edge is fine, one filling the view is not)
          let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
          for (const p of it.corners) {
            x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
          }
          area = (Math.max(0, Math.min(x1, vw) - Math.max(x0, 0)) * Math.max(0, Math.min(y1, vh) - Math.max(y0, 0))) / (vw * vh);
          // grazing views: the longest projected edge (a quad seen almost edge-on stretches into a huge
          // sliver of which only a strip is on screen; the area test misses it)
          for (let k = 0; k < 4; k++) edge = Math.max(edge, it.corners[k].distanceTo(it.corners[(k + 1) & 3]));
          edge /= vw;
        }
        // facing: cosine between the quad's normal and the direction to the camera
        _c.copy(camera.position).sub(it.def.center).normalize();
        const facing = _c.dot(it.normal);
        const [f0, f1] = it.def.facing ?? [0.45, 0.7];
        let alpha = gate
          * THREE.MathUtils.smoothstep(minW, 0.12, 0.4)
          * THREE.MathUtils.smoothstep(facing, f0, f1)
          * (it.def.large ? 1 : (1 - THREE.MathUtils.smoothstep(area, 0.5, 0.75)) * (1 - THREE.MathUtils.smoothstep(edge, 0.8, 1.3)));
        if (it.def.room) {
          const r = it.def.room, p = camera.position;
          const inside = Math.min(p.x - r.min.x, r.max.x - p.x, p.y - r.min.y, r.max.y - p.y, p.z - r.min.z, r.max.z - p.z);
          alpha *= THREE.MathUtils.smoothstep(inside, 0, 0.12);
        }
        it.alpha = alpha;

        const show = alpha > 0.004;
        if (show !== it.shown) {
          it.shown = show;
          if (it.def.passive) {
            // plain text: transparent and click-through, but still read by screen readers
            it.el.style.pointerEvents = show ? '' : 'none';
            if (!show) { it.el.style.opacity = '0'; it.lastO = '0'; }
          } else {
            it.el.style.visibility = show ? '' : 'hidden';
            // focus must not stay in a hidden player (keys would go to an invisible iframe)
            if (!show) {
              const f = document.activeElement;
              if (f instanceof HTMLElement && it.el.contains(f)) f.blur();
            }
            it.el.inert = !show;
          }
        }
        if (!show) continue;
        // normalise so the translation's w is 1 (keeps the numbers small)
        const k = 1 / T[2];
        const f = (x) => (x * k).toPrecision(8);       // the w terms are tiny: keep significant digits
        const t = `matrix3d(${f(A[0])},${f(A[1])},0,${f(A[2])},${f(B[0])},${f(B[1])},0,${f(B[2])},0,0,1,0,${f(T[0])},${f(T[1])},0,1)`;
        if (t !== it.lastT) { it.el.style.transform = t; it.lastT = t; }
        const o = alpha > 0.996 ? '1' : alpha.toFixed(3);
        if (o !== it.lastO) { it.el.style.opacity = o; it.lastO = o; }
      }
    },

    /** remove every inline style the anchors wrote (stage off, dispose) */
    clear() { items.forEach(clearStyle); },
  };
}
