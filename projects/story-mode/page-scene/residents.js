// Three Draynor residents on the street right outside the study (the 'what' stop), one compact group round the
// street bench, three personalities: NED, the old sailor, sits on the bench (the game's garden-bench sit loop,
// a chuckle at the end of his line, the odd head-scratch); AGGIE the witch sits beside him with her arms crossed;
// MARTIN the Master Gardener stands at its east end, nodding and shrugging. The sentence in the sky above them
// (spell.js) appears by itself: nobody casts it. The market square, its stalls and the road to it stay
// free for later sections. residents.glb: the game's own models and animations, rigid bones (see
// docs/story-mode-draynor-notes.md "'what' stop (as built)").
//
// Each character idles (the game's loops, offset so they never move in sync) and plays gestures crossfaded in
// and out. A slow conversation loops (`buildSchedule`): one line at a time, each speaker's gesture with their
// line, pauses between, a longer rest at the end. A line lasts as long as its voice clip (voices.js) or, without
// one, a time estimated from its text. On the desktop stage the line shows as a yellow overhead chat text (the
// game's way of showing speech); it lives in the canvas, so it is aria-hidden with it (the page carries the three
// lines once as real text). Every pose is set from clocks the caller passes in, so reduced motion (frozen
// clocks) is a still frame.
//
// Lit by three's lights: the shared hemisphere plus the street key/fill of createLightRig (setStreet).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { LINES } from './lines.js';

export { LINES };

export const RESIDENTS_URL = '/projects/story-mode/residents.glb';

/**
 * Placement (GLB metres; ground by a downward ray cast). `ry` turns the model (it faces +Z at 0). `lift` = metres
 * above the ray-cast ground (standing models' boots reach ~5 cm below their origin; the seated clips are baked
 * with the soles on the ground). `fromY` = where the ray starts (under the bench seat for Ned: from above it would
 * land on the planks). `head` = height of the chat line's base above the ground.
 */
export const RESIDENTS = {
  // Ned on the street bench (x 14.07-15.94, seat 0.446 m over the paving, faces north): on the front of the seat
  // (his legs are too short for a deeper seat: thighs over the plank edge, shins in front of the rail), turned
  // toward Aggie (π + 0.35 is the most the bench allows that way; measured triangle-against-triangle in the asset
  // step). His origin is the paving under him (2.1875), not the seat
  ned: { x: 15.45, z: -10.66, ry: Math.PI + 0.35, lift: 0, fromY: 2.5, idle: 'sit_idle', idleOffset: 0, head: 1.36 },
  // The camera looks at the bench from the north-west, low (path.js 'what'): the two on the bench face it.
  // Aggie sits beside Ned on the bench's west half, arms crossed (the same bench sit with the upper body of the
  // game's crossed-arms stance: residents recipe in video-studio), turned a little toward him
  aggie: { x: 14.52, z: -10.66, ry: Math.PI - 0.25, lift: 0, fromY: 2.5, idle: 'sit_idle', idleOffset: 1.7, head: 1.55 },
  // Martin the Master Gardener: standing off the bench's east end (frame left), turned west to the two and the camera
  martin: { x: 16.35, z: -10.95, ry: -1.85, lift: 0.045, idle: 'idle', idleOffset: 3.3, head: 1.65 },
};

/** s before the first line, between lines, and resting after the last (with idle gestures) */
const LEAD = 1.4, GAP = 1.5, REST = 6.0;
/** idle gestures in the rest after the last line: [who, clip, s after it ends] */
const REST_GESTURES = [['ned', 'sit_scratch', 1.0], ['martin', 'nod', 2.6], ['ned', 'sit_think', 4.6]];
/** a line's overhead text stays this long after its clip ends (s) */
const LINE_TAIL = 0.5;
const FADE = 0.35;        // s, gesture crossfade
const LINE_FADE = 0.25;   // s, chat line fade in/out
const CHAT_LIFT = 0.14;   // m, chat line base above the head
const CHAT_PX = 44;       // canvas px of the chat font (0.13 m tall)
const CHAT_ROW = 30;      // characters per overhead row before it wraps

/** speaking time of a line without a voice clip (s): a calm reading pace */
export const estimateDuration = (text) => 0.6 + 0.058 * text.length;

/**
 * One cycle of the conversation from the lines' durations (voice clip lengths where known).
 * @param {(who: string, i: number) => number | null} durationOf
 */
export function buildSchedule(durationOf) {
  let t = LEAD;
  const lines = [], gestures = [];
  LINES.forEach((l, i) => {
    const len = durationOf(l.who, i) ?? estimateDuration(l.text);
    lines.push({ i, who: l.who, start: t, len, show: len + LINE_TAIL });
    if (l.gesture) gestures.push([l.who, l.gesture, l.at === 'end' ? t + len - 0.1 : l.at < 0 ? t + len + l.at : t + l.at]);
    t += len + (i < LINES.length - 1 ? GAP : 0);
  });
  for (const [who, g, dt] of REST_GESTURES) gestures.push([who, g, t + dt]);
  return { lines, gestures, period: t + REST };
}

/**
 * Loads residents.glb and places the three. Returns their `group` NOT yet in the scene (compile it, then add it).
 * @param {(x: number, z: number, fromY?: number) => number | null} raycastDown
 */
export async function loadResidents(raycastDown, { signal } = {}) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(RESIDENTS_URL);
  if (signal?.aborted) {
    disposeTree(gltf.scene);
    return null;
  }
  const group = new THREE.Group();
  group.name = 'residents';
  const chars = {};
  for (const [name, def] of Object.entries(RESIDENTS)) {
    const node = gltf.scene.getObjectByName(name);
    if (!node) continue;
    node.removeFromParent();
    const y = raycastDown(def.x, def.z, def.fromY) ?? 2.1875;
    node.position.set(def.x, y + def.lift, def.z);
    node.rotation.set(0, def.ry, 0);
    node.traverse((o) => {
      if (!o.isMesh) return;
      // single-sided, as exported (back-to-back skirt / cape faces would flicker double-sided)
      o.material.side = THREE.FrontSide;
      o.castShadow = true;
      o.receiveShadow = true;
    });
    group.add(node);
    const mixer = new THREE.AnimationMixer(node);
    const actions = {};
    for (const a of gltf.animations) {
      if (!a.name.startsWith(`${name}_`)) continue;
      const act = mixer.clipAction(a);
      act.setLoop(THREE.LoopRepeat, Infinity);
      act.play();
      act.setEffectiveWeight(0);
      actions[a.name.slice(name.length + 1)] = act;
    }
    const idle = actions[def.idle];
    chars[name] = {
      node, def, mixer, actions, idle, idleLen: idle?.getClip().duration ?? 5,
      head: new THREE.Vector3(def.x, y + def.head, def.z),
    };
  }
  // not added to `scene` here: the caller compiles `group` first (compileAsync), then adds it
  // whatever else the file held (the three characters were taken out above); the one material is shared
  // with the characters, so only geometry goes
  gltf.scene.traverse((o) => o.geometry?.dispose?.());

  // overhead chat: one small canvas texture per line
  const chat = LINES.map((l) => {
    const c = chars[l.who];
    if (!c) return null;
    const sprite = chatSprite(l.text);
    sprite.position.copy(c.head).y += CHAT_LIFT;
    // visible (at opacity 0) until the first update(), so the caller's compile includes the sprite program
    group.add(sprite);
    return { sprite, head: c.head };
  });

  const ramp = (x, a, b) => THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  /** weight of a one-shot gesture `lt` s after it starts (0 outside it) */
  const envelope = (lt, dur) => (lt <= 0 || lt >= dur ? 0 : ramp(lt, 0, FADE) * (1 - ramp(lt, dur - FADE, dur)));
  const _ndc = new THREE.Vector3();

  return {
    group,
    chars,
    /**
     * Pose everyone and show the current line.
     * @param {number} t        idle clock (s)
     * @param {THREE.Vector3} camPos
     * @param {number} chatOn   0..1, the overhead lines (desktop stage only)
     * @param {{ lines: any[], gestures: any[], period: number }} sched  this cycle of the conversation
     * @param {number} ct       conversation clock (s into `sched`; < 0 = no conversation)
     * @param {THREE.Camera} [camera]  this frame's camera (matrices updated): chat lines fade near the frame's sides
     */
    update(t, camPos, chatOn, sched, ct, camera = null) {
      for (const [name, c] of Object.entries(chars)) {
        for (const a of Object.values(c.actions)) a.setEffectiveWeight(0);
        let gw = 0;
        if (ct >= 0 && sched) {
          for (const [who, g, at] of sched.gestures) {
            if (who !== name) continue;
            const act = c.actions[g];
            if (!act) continue;
            const dur = act.getClip().duration;
            const lt = ct - at;
            const w = envelope(lt, dur);
            if (w <= 0) continue;
            act.time = THREE.MathUtils.clamp(lt, 0, dur);
            act.setEffectiveWeight(w);
            gw = Math.max(gw, w);
          }
        }
        if (c.idle) {
          c.idle.time = (((t + c.def.idleOffset) % c.idleLen) + c.idleLen) % c.idleLen;
          c.idle.setEffectiveWeight(Math.max(0, 1 - gw));
        }
        c.mixer.update(0);
      }
      for (let i = 0; i < chat.length; i++) {
        const l = chat[i];
        if (!l) continue;
        const s = ct >= 0 && sched ? sched.lines.find((x) => x.i === i) : null;
        let a = 0;
        if (s) {
          const lt = ct - s.start;
          a = lt <= 0 || lt >= s.show ? 0 : ramp(lt, 0, LINE_FADE) * (1 - ramp(lt, s.show - LINE_FADE, s.show));
        }
        // only from the street: gone up close and far away
        const d = camPos.distanceTo(l.head);
        a *= chatOn * ramp(d, 2.2, 3.2) * (1 - ramp(d, 12, 15));
        // and only while its speaker is in the frame: it fades as the head nears a side edge (never a line in the
        // sky with nobody under it as the camera turns away)
        if (a > 0 && camera) {
          _ndc.copy(l.head).project(camera);
          a *= _ndc.z > 1 ? 0 : 1 - ramp(Math.abs(_ndc.x), 0.72, 0.92);
        }
        l.sprite.visible = a > 0.01;
        l.sprite.material.opacity = a;
      }
    },
    /** world position of the head (the chat line's base) of `who` */
    head: (who) => chars[who]?.head ?? null,
    dispose() {
      for (const c of Object.values(chars)) {
        c.mixer.stopAllAction();
        c.mixer.uncacheRoot(c.node);
      }
      group.removeFromParent();
      disposeTree(group);
    },
  };
}

/** Wrap a line into rows of at most CHAT_ROW characters (word boundaries), balanced. */
function wrap(text) {
  if (text.length <= CHAT_ROW) return [text];
  const words = text.split(' ');
  // the break that makes the two rows most even
  let best = [text], bestD = Infinity;
  for (let k = 1; k < words.length; k++) {
    const a = words.slice(0, k).join(' '), b = words.slice(k).join(' ');
    const d = Math.abs(a.length - b.length);
    if (d < bestD) { bestD = d; best = [a, b]; }
  }
  return best;
}

/** A yellow game-style overhead line (one or two rows) with a hard black shadow (canvas texture, 0.13 m text). */
function chatSprite(text) {
  const px = CHAT_PX, pad = 8, lh = Math.round(px * 1.12);
  const font = `700 ${px}px Verdana, "Trebuchet MS", Arial, sans-serif`;
  const rows = wrap(text);
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = font;
  const w = Math.ceil(Math.max(...rows.map((r) => g.measureText(r).width))) + pad * 2 + 3;
  c.width = w;
  c.height = lh * rows.length + pad * 2;
  g.font = font;
  g.textBaseline = 'middle';
  g.textAlign = 'center';
  rows.forEach((r, k) => {
    const y = pad + lh * (k + 0.5);
    g.fillStyle = '#000';
    g.fillText(r, w / 2 + 2, y + 3);
    g.fillStyle = '#ffff00';
    g.fillText(r, w / 2 - 1, y);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0,
  });
  const s = new THREE.Sprite(mat);
  const k = 0.13 / px;      // metres per canvas px
  s.scale.set(c.width * k, c.height * k, 1);
  s.center.set(0.5, 0);
  s.renderOrder = 5;
  return s;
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
