// Three Draynor residents in the street outside the Wise Old Man's house (the 'what' stop): Ned and Aggie
// talking, Martin the Master Gardener a step apart, at the mouth of the market (residents.glb: the game's own
// models and animations, rigid bones; see docs/story-mode-draynor-notes.md "'what' stop (as built)").
//
// Each character idles (the game's stand loop, offset so they never move in sync) and plays a short gesture
// now and then (nod, think, laugh, shrug), crossfaded in and out; every pose is set from the clock (`t`), so
// reduced motion (t frozen at 0) is a still frame. On the desktop stage a yellow overhead chat line, the
// game's way of showing speech, appears above whoever is "speaking" (our own lines, not game dialogue); it
// lives in the canvas, so it is aria-hidden with it.
//
// Lit by three's lights: the shared hemisphere plus the street key/fill of createLightRig (setStreet).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const RESIDENTS_URL = '/projects/story-mode/residents.glb';

/** Placement (GLB metres; feet by a downward ray cast). `ry` turns the model (it faces +Z at 0). */
export const RESIDENTS = {
  // Aggie: nearest the street, turned to Ned and three-quarters to the 'what' camera
  aggie: { x: 13.25, z: -11.18, ry: 3.04, idleOffset: 1.7, height: 1.75 },
  // Ned: talking with her, between her and the street
  ned: { x: 12.7, z: -12.14, ry: 0.8, idleOffset: 0, height: 1.61 },
  // Martin the Master Gardener: a step apart by the stall, listening in
  martin: { x: 12.07, z: -13.13, ry: 0.75, idleOffset: 3.3, height: 1.65 },
};
/** the models' boots reach ~5 cm below their origin (the game's ground point): lift them onto the paving */
const FOOT_LIFT = 0.045;

/** One conversation, looped. Gestures: [character, clip, start s]; lines: [character, text, start s, length s]. */
const SCRIPT = {
  period: 26,
  gestures: [
    ['ned', 'nod', 0.5],
    ['aggie', 'laugh', 6.2],
    ['martin', 'shrug', 11.6],
    ['ned', 'think', 16.6],
    ['aggie', 'think', 20.4],
    ['martin', 'nod', 22.6],
  ],
  lines: [
    ['ned', 'Bright night, isn’t it?', 0.2, 4.6],
    ['aggie', 'Bright enough to read by!', 5.6, 4.6],
    ['martin', 'Good for the cabbages, too.', 11.0, 4.6],
    ['ned', 'Hm. Is that so?', 16.4, 3.8],
  ],
};
const FADE = 0.35;        // s, gesture crossfade
const LINE_FADE = 0.3;    // s, chat line fade in/out
const CHAT_LIFT = 0.12;   // m, chat line baseline above the head (`height`)

/**
 * Loads residents.glb and stands the three in the street. Returns their `group` NOT yet in the scene (compile
 * it, then add it).
 * @param {(x: number, z: number, fromY?: number) => number | null} raycastDown
 * @returns {Promise<null | { group: THREE.Group, update(t: number, camPos: THREE.Vector3, chat: number): void, dispose(): void }>}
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
    const y = raycastDown(def.x, def.z) ?? 2.19;
    node.position.set(def.x, y + FOOT_LIFT, def.z);
    node.rotation.set(0, def.ry, 0);
    node.traverse((o) => {
      if (!o.isMesh) return;
      // single-sided, as exported (back-to-back skirt / cape faces would flicker double-sided)
      o.material.side = THREE.FrontSide;
    });
    group.add(node);
    const mixer = new THREE.AnimationMixer(node);
    const clip = (c) => gltf.animations.find((a) => a.name === `${name}_${c}`);
    const actions = {};
    for (const a of gltf.animations) {
      if (!a.name.startsWith(`${name}_`)) continue;
      const act = mixer.clipAction(a);
      act.setLoop(THREE.LoopRepeat, Infinity);
      act.play();
      actions[a.name.slice(name.length + 1)] = act;
    }
    chars[name] = { node, def, mixer, actions, idle: clip('idle')?.duration ?? 5 };
  }
  // not added to `scene` here: the caller compiles `group` first (compileAsync), then adds it
  // whatever else the file held (the three characters were taken out above); the one material is shared
  // with the characters, so only geometry goes
  gltf.scene.traverse((o) => o.geometry?.dispose?.());

  // overhead chat: one small canvas texture per line
  const chat = SCRIPT.lines.map(([who, text, at, len]) => {
    const c = chars[who];
    if (!c) return null;
    const sprite = chatSprite(text);
    sprite.position.set(c.def.x, c.node.position.y + c.def.height + CHAT_LIFT, c.def.z);
    // visible (at opacity 0) until the first update(), so the caller's compile includes the sprite program
    group.add(sprite);
    return { sprite, at, len, head: sprite.position };
  }).filter(Boolean);

  const ramp = (x, a, b) => THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return {
    group,
    /** pose every character for time t (s); `chat` (0..1) shows the overhead lines (desktop stage only) */
    update(t, camPos, chatOn) {
      const tc = ((t % SCRIPT.period) + SCRIPT.period) % SCRIPT.period;
      for (const [name, c] of Object.entries(chars)) {
        let gw = 0;
        for (const [who, g, at] of SCRIPT.gestures) {
          if (who !== name) continue;
          const act = c.actions[g];
          if (!act) continue;
          const dur = act.getClip().duration;
          const lt = tc - at;
          const w = lt <= 0 || lt >= dur ? 0 : ramp(lt, 0, FADE) * (1 - ramp(lt, dur - FADE, dur));
          act.time = THREE.MathUtils.clamp(lt, 0, dur);
          act.setEffectiveWeight(w);
          gw = Math.max(gw, w);
        }
        if (c.actions.idle) {
          c.actions.idle.time = (t + c.def.idleOffset) % c.idle;
          c.actions.idle.setEffectiveWeight(1 - gw);
        }
        c.mixer.update(0);
      }
      for (const l of chat) {
        const lt = tc - l.at;
        let a = lt <= 0 || lt >= l.len ? 0 : ramp(lt, 0, LINE_FADE) * (1 - ramp(lt, l.len - LINE_FADE, l.len));
        // only from the street: gone up close and far away
        const d = camPos.distanceTo(l.head);
        a *= chatOn * ramp(d, 2.5, 3.5) * (1 - ramp(d, 12, 15));
        l.sprite.visible = a > 0.01;
        l.sprite.material.opacity = a;
      }
    },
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

/** A yellow game-style overhead line with a hard black shadow (canvas texture, ~0.13 m tall text). */
function chatSprite(text) {
  const px = 44, pad = 8;
  const font = `700 ${px}px Verdana, "Trebuchet MS", Arial, sans-serif`;
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  g.font = font;
  const w = Math.ceil(g.measureText(text).width) + pad * 2 + 3;
  c.width = w;
  c.height = px + pad * 2;
  g.font = font;
  g.textBaseline = 'middle';
  g.fillStyle = '#000';
  g.fillText(text, pad + 3, c.height / 2 + 3);
  g.fillStyle = '#ffff00';
  g.fillText(text, pad, c.height / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({
    map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0,
  });
  const s = new THREE.Sprite(mat);
  const h = 0.13 * (c.height / px);
  s.scale.set(h * (c.width / c.height), h, 1);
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
