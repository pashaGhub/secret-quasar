// The /story-mode page's environment: one fixed, full-viewport WebGL canvas behind the page showing
// Draynor Village under a very bright full moon. The hero is the Wise Old Man's study: the open tome
// on a lectern projects a scrying window that hangs in the room (scry.js), and the DOM video player
// is projected onto that window every frame (anchors.js), so it stays in the house as the camera
// walks out of the door. Scrolling moves the camera along one path through the village (path.js);
// stops are DOM sections with data-smp-stop.
//
//   root   the fixed, aria-hidden layer. Gets data-state = idle | loading | live | fallback
//   stage  an empty child the canvas is created in
//   opts.page  the page element: [data-smp-stop] sections, [data-smp-anchor] / [data-smp-fade] elements.
//              Gets data-smp-stage="on" while the stage layout runs (desktop, live scene, motion OK):
//              the hero becomes a walk, the player is world-anchored. Otherwise the page is plain
//              in-flow content over the scene (phones, touch, reduced motion, no WebGL2, no JS).
//
// No WebGL2, a failed load or a lost context → data-state="fallback" (the CSS night stays; no restart).
// Reduced motion → no camera travel (cross-cuts between the stops' framings), no twinkle or drifting
// motes, no stage; frames are drawn only when something changes (scroll / resize).
import * as THREE from 'three';
import {
  createRenderer, disposeRenderer, hasWebGL2, isMobile, lazyStart, pixelRatioCap, reducedMotion, renderSlot,
} from '@/lib/scene';
import { createSky } from './sky.js';
import { createEdge } from './edge.js';
import { createLightRig, loadWorld, FOG, STUDY, PARCHMENT_LIGHT, PARCHMENT_FLICKER } from './world.js';
import { createMapGlow } from './map-glow.js';
import { createScry } from './scry.js';
import { loadResidents, buildSchedule } from './residents.js';
import { createSpell } from './spell.js';
import { createBoard, BOARD_TEXT, BOARD_ROOM } from './board.js';
import { loadCreators, CREDITS_QUAD, POSTER_DIST } from './creators.js';
import { getVoices } from './voices.js';
import { createAnchors } from './anchors.js';
import { createPath, createScrollMap, spring, aimAt, KEYS, STOP_NAMES } from './path.js';

const TOME_LIGHT = new THREE.Color('#ffa457').multiplyScalar(2.1);
const WINDOW_LIGHT = new THREE.Color('#ffd6a0').multiplyScalar(1.4);
const CANDLE_LIGHT = new THREE.Color('#ff9b4a').multiplyScalar(1.5);
/** the map's glowing lettering lighting its sheet: the scrying window's amber, short range (subtle) */
const MAP_LIGHT = new THREE.Color('#ff9e4d').multiplyScalar(0.25);
const MAP_LIGHT_RANGE = 0.7;
/** the stage layout (in-scene text) runs on every screen with room for it: desktops, and phones either way up
 * (upright ones get the tall-screen layouts, `portrait`); only very small viewports keep the in-flow page */
const STAGE_MQ = '(min-width: 320px) and (min-height: 320px)';
/** the camera keeps this horizontal FOV (46° vertical at 16:10, ~41.5° at 16:9), so the hero framing — the
 * Wise Old Man left, the window centre-right — holds across desktop aspects; vertical 40–78° */
const HERO_HFOV = 68.5;
/** The 'what' heading (anchors 'what-spell'): the sentence stands on the road like one more character, left of
 * Martin in the frame, an upright quad whose foot is on the road, turned to the 'what' camera. 5:3 = the CSS
 * box's aspect */
/** the heading stands at an angle across the road, not square to the camera (rad, about the vertical) */
const TITLE_TURN = 0.6;
const SPELL_QUAD = { center: new THREE.Vector3(17.4, 3.27, -12.5), width: 2.7, height: 1.62 };
/** it stands upright and faces the 'what' camera (horizontally), before its turn */
const WHAT_P = KEYS.find((k) => k.stop === 'what')?.p ?? new THREE.Vector3(11.7, 3.3, -14.2);
const uprightTo = (c) => new THREE.Vector3(WHAT_P.x - c.x, 0, WHAT_P.z - c.z).normalize();
/** the street outside the study (the camera must be in it for the spell to show: never through the walls) */
const OUTDOORS = new THREE.Box3(new THREE.Vector3(6, 2, -15.0), new THREE.Vector3(34, 12, -2));
/** the credits text beside the creators: upright, turned to the 'credits' camera; shown on the market only */
const CREDITS_P = KEYS.find((k) => k.stop === 'credits')?.p ?? new THREE.Vector3(11.71, 2.75, -16.59);
const MARKET = new THREE.Box3(new THREE.Vector3(2, 2, -20.5), new THREE.Vector3(14.6, 6, -8));
/** voices: the distance (m) at which a speaker is at full volume; nearer is not louder */
const VOICE_REF = 5.6;

/**
 * @param {HTMLElement} root
 * @param {HTMLElement} stage
 * @param {{ page: HTMLElement }} opts
 * @returns {() => void} dispose (idempotent)
 */
export function mountStoryScene(root, stage, { page }) {
  const disposers = [];
  let disposed = false;
  const abort = new AbortController();
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    abort.abort();
    disposers.reverse().forEach((fn) => { try { fn(); } catch (e) { console.warn('[story-scene] dispose', e); } });
    stage.replaceChildren();
  };

  const setStage = (on) => {
    if (on) page.dataset.smpStage = 'on';
    else delete page.dataset.smpStage;
  };
  disposers.push(() => setStage(false));

  if (!hasWebGL2()) {
    root.dataset.state = 'fallback';
    return dispose;
  }
  root.dataset.state = 'idle';
  let onMotion = () => {};
  const motion = reducedMotion((r) => onMotion(r));
  disposers.push(() => motion.dispose());

  const boot = () => {
    if (disposed) return;
    const mobile = isMobile();
    let prCap = pixelRatioCap({ desktop: 1.5, mobile: 1.25 });
    let prScale = mobile ? 0.8 : 1;
    const canvas = document.createElement('canvas');
    canvas.className = 'smp-scene-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    stage.append(canvas);
    root.dataset.state = 'loading';

    let renderer;
    try {
      // can still fail after hasWebGL2() (blocklisted GPU, context limit reached)
      renderer = createRenderer(canvas, { antialias: !mobile, pixelRatio: prCap * prScale });
    } catch (err) {
      console.warn('[story-scene] no renderer', err);
      canvas.remove();
      root.dataset.state = 'fallback';
      return;
    }
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    renderer.setClearColor(FOG, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(56, 1, 0.04, 600);
    camera.rotation.order = 'YXZ';
    scene.add(camera);
    disposers.push(() => disposeRenderer(renderer, scene));

    // the moon casts shadows on desktop: one 2048 px map over the whole cut, redrawn a few times a second (the
    // village never moves; the characters only idle), not every frame
    const shadows = !mobile;
    if (shadows) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
    }
    let shadowTick = 0;
    const rig = createLightRig(scene, { shadows });
    const sky = createSky(scene, { stars: mobile ? 3600 : 6500, calm: motion.value });
    // mist, wisps and far lights beyond the edges of the cut
    const edge = createEdge(scene, { light: mobile });
    disposers.push(() => edge.dispose());
    const path = createPath();
    const stopEls = () => STOP_NAMES.map((n) => page.querySelector(`[data-smp-stop="${n}"]`));
    const scroll = createScrollMap(stopEls);
    const spr = spring(3.0);
    const anchors = createAnchors(page, [
      { name: 'hero-window', center: STUDY.window.center, width: STUDY.window.width, height: STUDY.window.height, room: STUDY.room },
      // the line on the parchment at the desk stop: lying on the desk (normal up), read from the desk's front;
      // seen from above at ~40°, it fades in above ~20° and is gone below ~12° (as the camera walks on west)
      {
        name: 'desk-page', center: STUDY.desk.parchment.center, width: STUDY.desk.parchment.width,
        height: STUDY.desk.parchment.height, normal: new THREE.Vector3(0, 1, 0), right: STUDY.desk.parchment.right,
        facing: [0.22, 0.42], room: STUDY.room,
        passive: true,     // plain text: hidden by opacity only, so screen readers keep it on every scroll position
      },
      // the sentence on the treasure map by the door: the free right half of the game's sheet on the south wall,
      // facing north into the room (its reading direction is the default, up × normal ≈ west: screen right for a
      // camera looking south). Only from in front of it: seen obliquely, the sheet's curled outer panel and
      // the door casing would come between it and the camera (the DOM is drawn over the canvas)
      {
        name: 'map-page', center: STUDY.map.text.center, width: STUDY.map.text.width, height: STUDY.map.text.height,
        normal: STUDY.map.text.normal, room: STUDY.room, passive: true,
        facing: [0.72, 0.9], large: true,
      },
      // Aggie's spell in the sky at the 'what' stop: the section's heading, turned at layout to face the stop's
      // camera; it stays put in the world as the camera drifts and turns away. Outdoors only
      {
        name: 'what-spell', center: SPELL_QUAD.center.clone(), width: SPELL_QUAD.width, height: SPELL_QUAD.height,
        normal: uprightTo(SPELL_QUAD.center).applyAxisAngle(new THREE.Vector3(0, 1, 0), TITLE_TURN), room: OUTDOORS, passive: true,
        facing: [0.4, 0.65],
      },
      // 'How it works': the notes on the game's notice board (board.js), the study's west wall. The words are on
      // the notes whenever the board is seen from the street (BOARD_ROOM), not written on arrival
      {
        name: 'how-board', center: BOARD_TEXT.center, width: BOARD_TEXT.width, height: BOARD_TEXT.height,
        normal: BOARD_TEXT.normal, room: BOARD_ROOM, passive: true, facing: [0.35, 0.6], large: true,
      },
      // the creators' poster lettering at the foot of the last frame: title, names, roles, links (interactive)
      {
        name: 'credits-sign', center: CREDITS_QUAD.center.clone(), width: CREDITS_QUAD.width, height: CREDITS_QUAD.height,
        normal: new THREE.Vector3().subVectors(CREDITS_P, CREDITS_QUAD.center).normalize(),
        room: MARKET, facing: [0.75, 0.93], large: true,
      },
    ]);
    const heroWindow = anchors.get('hero-window');
    const deskPage = anchors.get('desk-page');
    const mapPage = anchors.get('map-page');
    const deskKey = KEYS.find((k) => k.stop === 'desk');
    const mapKey = KEYS.find((k) => k.stop === 'map');
    const whatSpell = anchors.get('what-spell');
    const whatKey = KEYS.find((k) => k.stop === 'what');
    const howBoard = anchors.get('how-board');
    const howKey = KEYS.find((k) => k.stop === 'how');
    const creditsSign = anchors.get('credits-sign');
    const creditsKey = KEYS.find((k) => k.stop === 'credits');
    const WI = STOP_NAMES.indexOf('what'), MI = STOP_NAMES.indexOf('map'), CI = STOP_NAMES.indexOf('credits');
    // the ink: a stop's text writes itself once the camera has (nearly) arrived there (CSS transitions, started
    // by data-smp-ink="on"); it is wiped again only when the camera goes back most of the way to the stop before
    // (`t0`: the wall clock when it started, s, as the CSS transitions run: the map's route lights as its second
    // line lands)
    const inks = [
      { item: deskPage, i: STOP_NAMES.indexOf('desk'), on: false, el: null, t0: 0 },
      { item: mapPage, i: STOP_NAMES.indexOf('map'), on: false, el: null, t0: 0 },
      // the spell also ignites when the page is opened (or jumped to) during the drift after the stop
      { item: whatSpell, i: STOP_NAMES.indexOf('what'), on: false, el: null, t0: 0, late: 0.45 },
    ].filter((k) => k.item && k.i > 0);
    const mapInk = inks.find((k) => k.item === mapPage);
    const whatInk = inks.find((k) => k.item === whatSpell);
    /** when the map's route starts to light, s after its ink starts (the markup's timing: data-smp-route) */
    let routeAt = 0;
    const setInk = (ink, on) => {
      if (on && !ink.on) ink.t0 = performance.now() / 1000;
      ink.on = on;
      const el = ink.item.el;
      if (!el) return;
      if (on) el.dataset.smpInk = 'on';
      else delete el.dataset.smpInk;
    };
    disposers.push(() => inks.forEach((k) => setInk(k, false)));
    let fadeEls = [];
    const clearFades = () => fadeEls.forEach((el) => {
      el.style.removeProperty('opacity');
      el.style.removeProperty('translate');
      el.style.removeProperty('visibility');
      el.inert = false;
    });
    disposers.push(() => { anchors.clear(); clearFades(); });
    // every stop has a tall-screen layout too (portrait: aspect < 0.8): its own camera pose near the stop and,
    // where the desktop one cannot fit, its own place and size for the text's quad
    const stageMq = matchMedia(STAGE_MQ);
    const HI = STOP_NAMES.indexOf('how');
    /** portrait stage: the camera reads the board one note at a time (how far the 'how' rest has been scrolled) */
    let portrait = false, howTop = 0, howHold = 1;
    const BOARD_RIGHT = new THREE.Vector3(0, 0, 1);
    const _pp = new THREE.Vector3(), _pt = new THREE.Vector3();
    /** camera for the board on a tall screen: `k` = -1 / 0 / 1 for the left / middle / right note (fractional between) */
    const boardPose = (k, outP, outT) => {
      // one note (0.23 m) and a little margin fill the frame's width
      const hHalf = Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect);
      const d = 0.158 / Math.tan(hHalf);
      const off = k * 0.2516;
      outT.copy(BOARD_TEXT.center).addScaledVector(BOARD_RIGHT, off);
      outT.y -= 0.03;
      outP.copy(outT).addScaledVector(BOARD_TEXT.normal, d);
    };
    /** half the horizontal field of view (rad) */
    const hHalf = () => Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * camera.aspect);
    /** tall screen, the map: square to the sentence's quad, near enough that it fills ~70 % of the width */
    const mapPose = (outP, outT) => {
      const m = STUDY.map.text;
      outT.copy(m.center);
      outP.copy(m.center).addScaledVector(m.normal, (m.width / 0.7 / 2) / Math.tan(hHalf()));
    };
    /** tall screen, the residents: straight at the three, far enough back for their overhead lines to fit */
    const WHAT_T_PORTRAIT = new THREE.Vector3(15.4, 3.95, -10.7);
    const whatPose = (outP, outT) => {
      outT.copy(WHAT_T_PORTRAIT);
      outP.set(-0.794, 0, -0.608).multiplyScalar(2.25 / Math.tan(hHalf())).add(outT).setY(3.35);
    };
    /** the residents' heading on a tall screen: hanging over them, square to that camera */
    const SPELL_PORTRAIT = { center: new THREE.Vector3(15.4, 5.65, -10.75), width: 3.3, height: 1.98 };
    const SPELL_NORMAL = uprightTo(SPELL_QUAD.center).applyAxisAngle(new THREE.Vector3(0, 1, 0), TITLE_TURN);
    /** blend the path's camera toward a stop's tall-screen pose near that stop */
    const blendPose = (prog, i, pose) => {
      const w = 1 - THREE.MathUtils.smoothstep(Math.abs(prog - i), 0.04, 0.45);
      if (w <= 0) return;
      pose(_pp, _pt);
      P.lerp(_pp, w);
      T.lerp(_pt, w);
    };
    let staged = false;
    // the residents' voices (voices.js): the scene drives them on the stage; off it the toggle's own in-flow mode
    const voices = getVoices();
    disposers.push(voices.acquire());
    disposers.push(() => { voices.setMode('flow'); voices.setShown(false); });

    let world = null;
    let scry = null;
    let mapGlow = null;
    let residents = null;
    let creators = null;
    let spell = null;
    // the residents' conversation: its clock (s into `sched`, < 0 = not running) and this cycle's schedule
    let ct = -1, sched = null, lastLine = -1, schedVer = -1;
    const voiceDur = (who) => voices.duration(who);
    const _ndc = new THREE.Vector3(), _toHead = new THREE.Vector3(), _right = new THREE.Vector3();
    let running = false, raf = 0, last = 0, lost = false, time = 0, firstFrame = false, lastFade = -1, overridden = false;
    const P = new THREE.Vector3(), T = new THREE.Vector3(), heroT = new THREE.Vector3();
    let vw = 1, vh = 1, sizedW = 0, sizedH = 0, sizedPR = 0;

    // --- size, FOV, the stage switch and the hero aim (layout time only: every DOM read is here)
    const layout = () => {
      vw = Math.max(1, root.clientWidth);
      vh = Math.max(1, root.clientHeight);
      prCap = pixelRatioCap({ desktop: 1.5, mobile: 1.25 });     // devicePixelRatio can change (zoom, other monitor)
      const pr = prCap * prScale;
      // setSize clears the canvas: only when something really changed
      if (vw !== sizedW || vh !== sizedH || pr !== sizedPR) {
        sizedW = vw; sizedH = vh; sizedPR = pr;
        renderer.setPixelRatio(pr);
        renderer.setSize(vw, vh, false);
      }
      const aspect = vw / vh;
      // a constant horizontal FOV (HERO_HFOV); tall / portrait screens are capped at 78° vertical
      const vFromH = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(HERO_HFOV / 2)) / aspect));
      camera.fov = THREE.MathUtils.clamp(vFromH, 40, 78);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();

      // the stage runs only with a live scene, motion allowed and a desktop-sized, mouse-driven viewport
      const nextStage = !!world && firstFrame && !lost && !motion.value && stageMq.matches;
      if (nextStage !== staged) {
        staged = nextStage;
        setStage(staged);
        if (!staged) {
          anchors.clear(); clearFades(); lastFade = -1; inks.forEach((k) => setInk(k, false));
          if (creditsSign?.el) creditsSign.el.style.aspectRatio = '';
        }
        voices.setMode(staged ? 'stage' : 'flow');
        if (!staged) { voices.setShown(false); ct = -1; }
      }
      portrait = staged && aspect < 0.8;
      if (portrait) page.dataset.smpPortrait = 'on';
      else delete page.dataset.smpPortrait;
      // on a tall screen the rest at the board is long enough to read the three notes one after another
      const howEl = page.querySelector('[data-smp-stop="how"]');
      if (howEl) {
        howHold = portrait ? 2.4 : 0.75;
        howEl.dataset.smpHold = String(howHold);
      }
      anchors.bind();
      for (const k of inks) {
        if (k.item.el === k.el) continue;
        if (k.el) delete k.el.dataset.smpInk;
        k.el = k.item.el;
        if (k.on) setInk(k, true);
      }
      fadeEls = [...page.querySelectorAll('[data-smp-fade]')];
      scroll.measure();
      if (howEl) howTop = Math.max(0, howEl.getBoundingClientRect().top + scrollY - vh * 0.38);
      if (!world) return;

      if (staged && deskPage?.el && deskKey) {
        // the page's base width: its projected width at the desk stop (~1:1 there: sharp ink)
        camera.position.copy(deskKey.p);
        camera.lookAt(deskKey.t);
        anchors.size('desk-page', camera, vw, vh, { min: 280, max: 1400 });
      }
      if (staged && mapPage?.el && mapKey) {
        // the text's base width: its projected width at the map stop (~1:1 there)
        camera.position.copy(mapKey.p);
        camera.lookAt(mapKey.t);
        if (portrait) {
          mapPose(_pp, _pt);
          camera.position.copy(_pp);
          camera.lookAt(_pt);
        }
        anchors.size('map-page', camera, vw, vh, { min: 240, max: 1400 });
        routeAt = parseFloat(mapPage.el.dataset.smpRoute ?? '') || 0;
      }
      if (staged && whatSpell?.el && whatKey) {
        // the sentence is drawn ~1:1 at the 'what' camera; the sparks follow its rows' layout
        camera.position.copy(whatKey.p);
        camera.lookAt(whatKey.t);
        // desktop: on the road beside the residents, at an angle; tall screens: over their heads, square on
        const q = portrait ? SPELL_PORTRAIT : SPELL_QUAD;
        whatSpell.def.center.copy(q.center);
        whatSpell.def.width = q.width;
        whatSpell.def.height = q.height;
        if (portrait) {
          whatPose(_pp, _pt);
          camera.position.copy(_pp);
          camera.lookAt(_pt);
          whatSpell.normal.set(_pp.x - q.center.x, 0, _pp.z - q.center.z).normalize();
        } else whatSpell.normal.copy(SPELL_NORMAL);
        spell?.setQuad(q.center, q.width, q.height);
        const W = anchors.size('what-spell', camera, vw, vh, { min: 220, max: 900 });
        if (W) {
          // the sparks follow the rows as the page laid them out (the box is not transformed in layout terms)
          spell?.setFrame(whatSpell.right, whatSpell.up, whatSpell.normal);
          const box = whatSpell.el, bw = box.offsetWidth, bh = box.offsetHeight;
          const rows = [...box.querySelectorAll('.smp-spell-row')].map((r) => ({
            box: [r.offsetLeft / bw, r.offsetTop / bh, (r.offsetLeft + r.offsetWidth) / bw, (r.offsetTop + r.offsetHeight) / bh],
            chars: r.textContent.length,
          }));
          if (rows.length && bw && bh) spell?.setRows(rows);
        }
      }
      if (staged && howBoard?.el && howKey) {
        // the notes' text is drawn ~1:1 at the board stop
        camera.position.copy(howKey.p);
        camera.lookAt(howKey.t);
        if (portrait) {
          boardPose(0, _pp, _pt);
          camera.position.copy(_pp);
          camera.lookAt(_pt);
        }
        anchors.size('how-board', camera, vw, vh, { min: 320, max: 2400 });
      }
      if (staged && creditsSign?.el && creditsKey) {
        camera.position.copy(creditsKey.p);
        camera.lookAt(creditsKey.t);
        camera.updateMatrixWorld();
        // the poster lettering sits on the foot of the frame at every aspect (the vertical FOV changes with it):
        // its quad is placed POSTER_DIST in front of the stop's camera, its lower edge a small margin over the
        // frame's lower edge, square to the camera
        // tall screens: as wide as the frame allows and taller (the title wraps, the billing stacks its links)
        const cw = portrait ? 0.92 * 2 * POSTER_DIST * Math.tan(hHalf()) : CREDITS_QUAD.width;
        const ch = portrait ? 1.05 : CREDITS_QUAD.height;
        creditsSign.def.width = cw;
        creditsSign.def.height = ch;
        creditsSign.el.style.aspectRatio = portrait ? `${cw.toFixed(3)} / ${ch}` : '';
        const half = Math.atan(ch / 2 / POSTER_DIST);
        const down = THREE.MathUtils.degToRad(camera.fov) / 2 - half - THREE.MathUtils.degToRad(portrait ? 3.2 : 1.3);
        const fwd = camera.getWorldDirection(new THREE.Vector3());
        const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
        creditsSign.def.center.copy(creditsKey.p)
          .addScaledVector(fwd, POSTER_DIST * Math.cos(down)).addScaledVector(up, -POSTER_DIST * Math.sin(down));
        creditsSign.normal.subVectors(creditsKey.p, creditsSign.def.center).normalize();
        anchors.size('credits-sign', camera, vw, vh, { min: 600, max: 2200 });
      }
      camera.position.copy(path.pos.points[0]);
      if (staged && heroWindow?.el) {
        // where the window's centre lands at the hero stop: CSS decides (viewport fractions)
        const cs = getComputedStyle(heroWindow.el);
        const fx = parseFloat(cs.getPropertyValue('--smp-anchor-x')) || 0.6;
        const fy = parseFloat(cs.getPropertyValue('--smp-anchor-y')) || 0.45;
        aimAt(camera, STUDY.window.center, fx * 2 - 1, 1 - fy * 2, heroT);
        anchors.orient('hero-window', camera);          // head-on at the hero stop: no skew, drawn 1:1
        anchors.size('hero-window', camera, vw, vh);
      } else {
        // in-flow page (phones, reduced motion): the scene is a backdrop; the tome low in the frame
        aimAt(camera, world.pagesPoint, 0, -0.35, heroT);
      }
      path.setHeroTarget(heroT);
    };

    // --- per-frame
    const frame = (dt) => {
      if (!world || lost) return;
      const calm = motion.value;
      if (!calm) time += dt;
      const target = scroll.progress(scrollY);
      const prog = calm ? Math.round(target) : spr.step(target, dt);
      path.sample(path.uAt(prog), P, T);
      if (portrait) {
        // near the board the camera leaves the desktop path for the portrait pose: note by note with the scroll
        // (rests on each, glides between), from the left note on arrival to the right note on leaving
        const w = 1 - THREE.MathUtils.smoothstep(Math.abs(prog - HI), 0.04, 0.45);
        if (w > 0) {
          const f = THREE.MathUtils.clamp((scrollY - howTop) / (howHold * vh), 0, 1);
          const k = -1 + THREE.MathUtils.smoothstep(f, 0.2, 0.42) + THREE.MathUtils.smoothstep(f, 0.58, 0.8);
          boardPose(k, _pp, _pt);
          P.lerp(_pp, w);
          T.lerp(_pt, w);
        }
        blendPose(prog, MI, mapPose);
        blendPose(prog, WI, whatPose);
      }
      const ov = root.__smpScene?.override;
      if (ov) {
        overridden = true;
        P.copy(ov.p); T.copy(ov.t);
        if (ov.fov && camera.fov !== ov.fov) { camera.fov = ov.fov; camera.updateProjectionMatrix(); }
      } else if (overridden) { overridden = false; layout(); }   // the dev override cleared: back to the layout's FOV
      camera.position.copy(P);
      camera.lookAt(T);
      camera.updateMatrixWorld();

      // world-anchored DOM (the player), from the same camera matrices as this frame's render
      anchors.update(camera, vw, vh, staged ? 1 : 0);
      // the desk line and the map's route write themselves as the camera arrives (and are wiped only well back
      // toward the stop before)
      if (staged) {
        for (const k of inks) {
          if (!k.item.el) continue;
          if (!k.on && k.item.alpha > 0.6 && prog > k.i - 0.12 && prog < k.i + (k.late ?? 0.12)) setInk(k, true);
          else if (k.on && prog < k.i - 0.75) setInk(k, false);
        }
      }
      // the scrying window: a world object; shown with the player (stage only)
      const a = staged ? heroWindow.alpha : 0;
      scry.update(time, heroWindow, world.pagesPoint, a, renderer.getPixelRatio(), vw, vh, a);
      // the treasure map: its route glows as the second line lands, and the lettering casts a little warm light
      // on the sheet (from its first word, rising over the writing; 3D, so it stays on the map as the camera
      // walks on, until the ink is wiped)
      const inkT = staged && mapInk?.on ? performance.now() / 1000 - mapInk.t0 : -1;
      mapGlow.update(inkT - routeAt, 1, time);     // set with `world` in the load callback (guarded above)
      const lamp = inkT > 0 ? THREE.MathUtils.smoothstep(inkT, 0, routeAt + 1) * (0.75 + 0.25 * THREE.MathUtils.smoothstep(inkT - routeAt, 0, mapGlow.duration)) : 0;
      // the title block recedes as the walk begins (raw scroll: it answers at once)
      if (staged) {
        const k = THREE.MathUtils.smoothstep(scrollY / vh, 0.03, 0.4);
        if (k !== lastFade) {
          lastFade = k;
          for (const el of fadeEls) {
            el.style.opacity = (1 - k).toFixed(3);
            el.style.translate = `0 ${(-k * 48).toFixed(1)}px`;
            el.style.visibility = k > 0.995 ? 'hidden' : '';
            el.inert = k > 0.6;
          }
        }
      }

      const inHouseNow = P.x > STUDY.min.x && P.x < STUDY.max.x && P.z < -14.7;
      // lights: tome (flickers), window spill, candles
      const fl = calm ? 1 : 0.9 + 0.06 * Math.sin(time * 7.3) + 0.04 * Math.sin(time * 13.1 + 1.3);
      const s = rig.slots;
      s[0].pos.copy(STUDY.lectern).addScaledVector(STUDY.lecternFace, 0.25);
      s[0].pos.y += 1.05;
      s[0].color.copy(TOME_LIGHT).multiplyScalar(fl);
      s[0].range = 4.2;
      // slot 1: the window's spill, or (the window is far behind by then) the map's lettering
      if (lamp > a) {
        s[1].pos.copy(STUDY.map.light);
        s[1].color.copy(MAP_LIGHT).multiplyScalar(lamp);
        s[1].range = MAP_LIGHT_RANGE;
      } else {
        s[1].pos.copy(scry.lightPos);
        s[1].color.copy(WINDOW_LIGHT).multiplyScalar(a);
        s[1].range = 3.2;
      }
      // every flame flickers; the first two candles (the lit ones, see world.js) also drive a light slot
      const cs = world.candles;
      for (let i = 0; i < cs.length; i++) {
        const c = cs[i];
        const f = calm ? 1 : 0.88 + 0.08 * Math.sin(time * (8 + i * 2.3) + i) + 0.04 * Math.sin(time * 17.0 + i * 3);
        c.flame.scale.set(0.09 * (0.95 + 0.1 * f), 0.16 * f, 1);
        // the parchment breathes with the desk candle (f ≈ 0.76–1.0 around 0.88)
        if (c.flame === world.desk.candle.flame) world.desk.parchment.material.color.setScalar(PARCHMENT_LIGHT + PARCHMENT_FLICKER * (f - 0.88) / 0.12);
        if (i < 2) {
          s[2 + i].pos.copy(c.light);
          s[2 + i].color.copy(CANDLE_LIGHT).multiplyScalar(f);
          s[2 + i].range = 3.4;
        }
      }
      const u = world.mats.village.userData.u;
      if (shadows) {
        const sm = rig.key.shadow.map;
        u.uShadowMap.value = sm ? sm.texture : null;
        u.uShadowOn.value = sm ? 1 : 0;
        // the characters' idles: their shadows follow at ~10 Hz while the camera is outdoors
        if (!calm && !inHouseNow && ++shadowTick % 6 === 0) renderer.shadowMap.needsUpdate = true;
      }
      for (let i = 0; i < s.length; i++) u.uLR.value[i] = s[i].range;
      rig.sync();
      world.tomeGlow.material.opacity = 0.5 * fl;
      world.wise?.near(P);
      world.wise?.update(time);
      // the street's light for three-lit objects: off in the study (it would reach the Wise Old Man through
      // the walls), up as the camera steps through the door
      const inHouse = P.x > STUDY.min.x && P.x < STUDY.max.x && P.z < -14.7;
      rig.setStreet(inHouse ? THREE.MathUtils.smoothstep(P.z, -15.2, -14.7) : 1);
      // overhead chat: desktop stage, from the grass strip outside the door to the turn (gone before 'How it
      // works' rises over the residents)
      const ss = THREE.MathUtils.smoothstep;
      const chat = staged ? ss(prog, WI - 0.35, WI - 0.2) * (1 - ss(prog, WI + 0.45, WI + 0.6)) : 0;
      // earshot (0..1): faint as the camera steps out of the door, full at the 'what' stop, fading as it walks on
      // toward the market (the path comes nearer to the bench there, so plain distance would get louder)
      const earshot = staged && !calm
        ? (0.3 * ss(prog, WI - 0.45, WI - 0.3) + 0.7 * ss(prog, WI - 0.3, WI - 0.03)) * (1 - ss(prog, WI + 0.3, WI + 0.7))
        : 0;
      if (staged) {
        const near = prog > MI - 0.15;
        // the sound toggle leaves before the creators' poster (nothing speaks there; its corner carries the billing)
        voices.setShown(near && prog < CI - 0.45);
        // load the clips (only those that exist) well before the door, so the lines are timed by them
        if (near) voices.prepare();
      }
      const spellT = staged && whatInk?.on ? performance.now() / 1000 - whatInk.t0 : -1;
      // the conversation runs while the residents are in earshot (from its start each time the camera comes
      // back); off the stage it only paces their gestures. The sentence in the sky is not theirs: it
      // appears by itself, whatever they are saying
      if (residents) {
        if (!staged) {
          sched ??= buildSchedule(voiceDur);
          ct = calm ? -1 : time % sched.period;
        } else if (earshot > 0) {
          if (ct < 0) { ct = 0; sched = buildSchedule(voiceDur); schedVer = voices.version; lastLine = -1; }
          else ct += dt;
          if (ct >= sched.period) {
            ct -= sched.period;
            sched = buildSchedule(voiceDur); schedVer = voices.version; lastLine = -1;
          }
          // clips decoded after this cycle was planned: re-plan it while nobody speaks yet
          else if (schedVer !== voices.version && ct < sched.lines[0].start - 0.1) {
            sched = buildSchedule(voiceDur); schedVer = voices.version;
          }
        } else if (ct >= 0) { ct = -1; lastLine = -1; voices.stop(); }
      }
      residents?.update(time, P, chat, sched, ct, camera);
      creators?.update(time);
      // the voice of the line being spoken: started with it, its volume and pan following the camera
      if (residents && staged && ct >= 0 && sched) {
        const l = sched.lines.find((x) => ct >= x.start && ct < x.start + x.len);
        const head = l ? residents.head(l.who) : null;
        if (l && head) {
          const d = P.distanceTo(head);
          const gain = earshot * Math.min(1, VOICE_REF / Math.max(d, 0.5));
          _ndc.copy(head).project(camera);
          let pan = _ndc.x;
          if (_ndc.z > 1) {     // behind the camera: only which side
            _right.setFromMatrixColumn(camera.matrixWorld, 0);
            pan = Math.sign(_toHead.copy(head).sub(P).dot(_right));
          }
          pan = THREE.MathUtils.clamp(pan * 0.5, -0.6, 0.6);
          if (l.i !== lastLine) {
            lastLine = l.i;
            if (ct - l.start < 0.4) voices.play(l.who, gain, pan);
          } else if (voices.playing(l.who)) voices.mix(gain, pan);
        }
      }
      // the few sparks round the heading in the sky
      spell?.update(spellT, time, staged ? whatSpell.alpha : 0,
        (vh * renderer.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)));
      sky.update(time, camera, renderer.getPixelRatio());
      edge.update(time);

      renderer.render(scene, camera);
      if (!firstFrame && !lost) {
        firstFrame = true;
        root.dataset.state = 'live';
        // the stage needs a drawn scene: switch it on now (re-lays out and redraws at once)
        layout();
        frame(0);
      }
    };

    // --- adaptive resolution: drop the pixel ratio when frames are slow, raise it again when fast
    let acc = 0, accN = 0;
    const adapt = (ms) => {
      acc += ms; accN++;
      if (accN < 45) return;
      const avg = acc / accN;
      acc = 0; accN = 0;
      const next = avg > 22 ? prScale * 0.85 : avg < 13 && prScale < 1 ? prScale * 1.08 : prScale;
      const clamped = THREE.MathUtils.clamp(next, 0.5, 1);
      if (Math.abs(clamped - prScale) > 0.01) { prScale = clamped; layout(); }
    };

    const loop = (now) => {
      raf = requestAnimationFrame(loop);
      const ms = last ? now - last : 16;
      last = now;
      if (ms < 250) adapt(ms);          // a resize clears the canvas: do it before this frame's render
      frame(Math.min(0.1, ms / 1000));
    };
    // reduced motion: one frame per change (scroll, resize), no loop
    let pending = 0;
    const requestFrame = () => {
      if (pending || !running || lost) return;
      pending = requestAnimationFrame(() => { pending = 0; frame(0); });
    };
    const start = () => {
      if (running || lost) return;
      running = true;
      if (motion.value) { requestFrame(); return; }
      last = 0;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(pending);
      pending = 0;
    };
    disposers.push(stop);
    onMotion = (calm) => {
      sky.setCalm(calm);
      layout();                          // reduced motion turns the stage off (and back on)
      // the spring was not stepped in calm mode: start it where the page is, no long glide
      if (!calm) spr.set(scroll.progress(scrollY));
      if (!running) return;
      stop();
      start();
    };

    const onScroll = () => { if (motion.value) requestFrame(); };
    addEventListener('scroll', onScroll, { passive: true });
    disposers.push(() => removeEventListener('scroll', onScroll));

    // ResizeObserver runs after this frame's rAF callbacks: redraw at once, or the cleared canvas is painted
    const ro = new ResizeObserver(() => { layout(); if (world && !lost) frame(0); });
    const onStageMq = () => { layout(); if (world && !lost) frame(0); };
    stageMq.addEventListener('change', onStageMq);
    disposers.push(() => stageMq.removeEventListener('change', onStageMq));
    ro.observe(root);
    ro.observe(page);
    disposers.push(() => ro.disconnect());

    // devicePixelRatio changes (browser zoom, another monitor) without a CSS resize
    let dprMq = null;
    const onDpr = () => { armDpr(); layout(); if (world && !lost) frame(0); };
    const armDpr = () => {
      dprMq?.removeEventListener('change', onDpr);
      dprMq = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
      dprMq.addEventListener('change', onDpr);
    };
    armDpr();
    disposers.push(() => dprMq?.removeEventListener('change', onDpr));

    const onLost = (e) => {
      e.preventDefault();
      lost = true;
      stop();
      root.dataset.state = 'fallback';     // no restart after a lost context
      layout();                            // stage off: the page goes back to its in-flow layout
    };
    canvas.addEventListener('webglcontextlost', onLost);
    disposers.push(() => canvas.removeEventListener('webglcontextlost', onLost));

    layout();
    loadWorld(scene, rig, { signal: abort.signal })
      .then((w) => {
        if (disposed || !w) return;
        if (lost) return;                // context lost while loading: stay on the fallback (dispose frees it)
        world = w;
        scry = createScry(scene, w.glow, { calm: motion.value });
        mapGlow = createMapGlow(scene, STUDY.map.dashes, STUDY.map.star);
        spell = createSpell(scene, SPELL_QUAD);
        disposers.push(() => spell?.dispose());
        const board = createBoard(scene);
        disposers.push(() => board.dispose());
        layout();
        spr.set(scroll.progress(scrollY));
        // compile while the CSS night still shows, then take the render slot
        renderer.compile(scene, camera);
        // dev-only handle for inspection from the console
        if (process.env.NODE_ENV !== 'production') root.__smpScene = {
          THREE, scene, camera, renderer, world, path, anchors, mapGlow, spell, voices,
          get convo() { return { ct, sched, lastLine }; },
          snap() { spr.set(scroll.progress(scrollY)); frame(0); },   // skip the spring (headless checks)
          /** max distance (px) between the DOM player's corners (its computed matrix3d) and the engine's projected quad */
          anchorError(name = 'hero-window') {
            const it = anchors.get(name);
            if (!it?.el || !it.shown) return null;
            const m = new DOMMatrix(getComputedStyle(it.el).transform);
            const H = it.W * (it.def.height / it.def.width);
            let err = 0;
            [[0, 0], [it.W, 0], [it.W, H], [0, H]].forEach(([u, v], k) => {
              const p = m.transformPoint(new DOMPoint(u + it.offX, v + it.offY, 0, 1));
              err = Math.max(err, Math.hypot(p.x / p.w - it.corners[k].x, p.y / p.w - it.corners[k].y));
            });
            return err;
          },
        };
        const slot = renderSlot(root, { name: 'story-scene', start, stop });
        disposers.push(() => slot.release());
        if (!slot.active) frame(0);
        // the street's residents: only needed once the camera is outside, so they load after the study
        loadResidents(w.raycastDown, { signal: abort.signal })
          .then((r) => {
            if (!r) return;
            if (disposed) { r.dispose(); return; }
            disposers.push(() => { residents = null; r.dispose(); });
            if (lost) return;
            // compile with the scene's lights before adding them, off the frame loop (parallel shader compile
            // where available): no hitch when they arrive during the hero or the walk
            return renderer.compileAsync(r.group, camera, scene).then(() => {
              if (disposed || lost) return;
              scene.add(r.group);
              residents = r;
              if (shadows) renderer.shadowMap.needsUpdate = true;
              if (root.__smpScene) root.__smpScene.residents = r;
              if (motion.value) requestFrame();
            });
          })
          .catch((err) => { if (!disposed) console.warn('[story-scene] residents', err); })
          // the creators on the market (the last stop): after the residents, the same way
          .then(() => (disposed || lost ? null : loadCreators(w.avatar, w.raycastDown, { signal: abort.signal })))
          .then((c) => {
            if (!c) return;
            if (disposed) { c.dispose(); return; }
            disposers.push(() => { creators = null; c.dispose(); });
            if (lost) return;
            c.update(0);
            return renderer.compileAsync(c.group, camera, scene).then(() => {
              if (disposed || lost) return;
              scene.add(c.group);
              creators = c;
              if (shadows) renderer.shadowMap.needsUpdate = true;
              if (root.__smpScene) root.__smpScene.creators = c;
              if (motion.value) requestFrame();
            });
          })
          .catch((err) => { if (!disposed) console.warn('[story-scene] creators', err); });
      })
      .catch((err) => {
        if (disposed) return;
        console.error('[story-scene] failed to load', err);
        stop();
        root.dataset.state = 'fallback';
      });
  };
  disposers.push(lazyStart(root, boot, '0px'));
  return dispose;
}
