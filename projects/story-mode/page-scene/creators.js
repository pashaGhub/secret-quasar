// The creators at the last stop ('credits'): the two people behind Story Mode as their own game characters,
// standing together in the middle of Draynor's market under the moon. PHYCE (author of the Natural Speech plugin;
// creators.glb, exported from the asset library by video-studio scripts/osrs/web-rigid.mjs, his axe on his
// shoulder) and DRAGONS POOR (Story Mode's designer; the `avatar` already in scene.glb). Both are rigid models
// without clips: their idles are a few joints posed in code from the clock the caller passes (frozen clock =
// a still frame). The words are DOM text laid over the foot of the frame like a film poster (CREDITS_QUAD).
//
// Lit by three's lights like the residents: the shared hemisphere plus the street key/fill of createLightRig.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

export const CREATORS_URL = '/projects/story-mode/creators.glb';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
/**
 * Placement (GLB metres; the market's paving is y 2.19, ground by ray cast). The market's open middle lies between
 * its four stalls (x 9.5-10.5 at z -11 and z -18, x 5.5-6.5 at z -14, x 13.5-14.5 at z -16). `ry` turns a model
 * (it faces +Z at 0): both face north to the camera, turned a little to each other.
 */
export const CREATORS = {
  // either side of the line from the 'credits' camera to the moon (azimuth 215), 1.1 m apart, 3.1 m from the
  // camera: the pair in the middle of the frame, the moon between their heads. Phyce on the left (east). Bodies
  // turned ~17 deg toward each other from the bearing to the camera (2.706 / 2.354); `look` turns the head back,
  // so both look into the camera
  phyce: { x: 10.38, z: -13.73, ry: 3.0, look: -0.3 },
  avatar: { x: 9.48, z: -14.37, ry: 2.05, look: 0.3 },
};
/** the 'credits' camera (path.js) and the ground direction it looks in: toward the moon */
const CAM = V(11.71, 2.75, -16.59);
const AHEAD = V(-0.574, 0, 0.819);
/**
 * The poster lettering (the closing line as a title, then a billing row with each creator under their own feet) is
 * DOM text on one quad (anchors 'credits-sign'): 2.4 m in front of the stop's camera, low in its view (11 deg under
 * the horizon), square to it, so it settles into place with the scene as the camera arrives. The centre here is the 16:9
 * place; mount.js re-places it at layout so its lower edge follows the frame's foot at every aspect.
 */
export const POSTER_DIST = 2.4;
const POSTER_ELEV = -0.192;
export const CREDITS_QUAD = {
  center: V(CAM.x, CAM.y, CAM.z).addScaledVector(AHEAD, POSTER_DIST * Math.cos(POSTER_ELEV)).add(V(0, POSTER_DIST * Math.sin(POSTER_ELEV), 0)),
  width: 2.9, height: 0.4,
};

function disposeTree(root) {
  root.traverse((o) => {
    o.geometry?.dispose?.();
    for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) m.dispose?.();
  });
}

/**
 * @param {THREE.Object3D | null} avatar  Dragons Poor, taken out of scene.glb by world.js
 * @param {(x: number, z: number, fromY?: number) => number | null} raycastDown
 * @returns {Promise<{ group: THREE.Group, update(t: number): void, dispose(): void } | null>} `group` is NOT in the scene yet
 */
export async function loadCreators(avatar, raycastDown, { signal } = {}) {
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(CREATORS_URL);
  if (signal?.aborted) {
    disposeTree(gltf.scene);
    return null;
  }
  const group = new THREE.Group();
  group.name = 'creators';
  const nodes = { phyce: gltf.scene.getObjectByName('phyce'), avatar };
  const J = {};
  for (const [name, def] of Object.entries(CREATORS)) {
    const node = nodes[name];
    if (!node) continue;
    node.removeFromParent();
    node.position.set(def.x, raycastDown(def.x, def.z) ?? 2.19, def.z);
    node.rotation.set(0, def.ry, 0);
    node.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    group.add(node);
    for (const k of ['torso_base', 'neck', 'shoulder_L', 'shoulder_R', 'elbow_L', 'elbow_R']) {
      const o = node.getObjectByName(`${name}__${k}`);
      if (o) J[`${name}.${k}`] = { o, base: o.rotation.clone() };
    }
  }
  const set = (key, x = 0, y = 0, z = 0) => {
    const j = J[key];
    if (j) j.o.rotation.set(j.base.x + x, j.base.y + y, j.base.z + z);
  };
  const w = (t, f, p = 0) => Math.sin(t * f + p);

  return {
    group,
    /** idle at time t (s): breathing, slow looks around, small shifts of weight; never in sync */
    update(t) {
      // Phyce: steady, the axe resting on his shoulder; looks at the camera, now and then over to his friend
      set('phyce.torso_base', 0.012 * w(t, 1.25), 0.02 * w(t, 0.21, 1), 0.006 * w(t, 0.33));
      set('phyce.neck', 0.03 * w(t, 0.4, 2) - 0.02, CREATORS.phyce.look + 0.06 * w(t, 0.17) + 0.04 * w(t, 0.43, 1.3), 0);
      set('phyce.shoulder_L', 0.012 * w(t, 1.25, 0.5));
      // Dragons Poor: a little livelier, shifting his weight, nodding along
      set('avatar.torso_base', 0.014 * w(t, 1.4, 1), 0.03 * w(t, 0.26), 0.012 * w(t, 0.3, 2));
      set('avatar.neck', 0.035 * w(t, 0.55) - 0.03, CREATORS.avatar.look + 0.07 * w(t, 0.19, 2.2) + 0.04 * w(t, 0.47), 0);
      set('avatar.shoulder_L', 0.03 * w(t, 0.5, 1), 0, -0.012 * w(t, 1.4));
      set('avatar.shoulder_R', 0.03 * w(t, 0.5, 2.4), 0, 0.012 * w(t, 1.4));
      set('avatar.elbow_L', -0.04 * (0.5 + 0.5 * w(t, 0.4, 6)));
      set('avatar.elbow_R', -0.04 * (0.5 + 0.5 * w(t, 0.4, 7)));
    },
    dispose() {
      group.removeFromParent();
      // Phyce's file is ours to free; the avatar's geometry belongs to scene.glb (freed with the scene)
      disposeTree(gltf.scene);
      if (nodes.phyce) disposeTree(nodes.phyce);
    },
  };
}
