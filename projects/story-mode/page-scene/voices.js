// The residents' voices (Web Audio) and the page's sound toggle. One controller per page (a module singleton:
// the toggle island and the scene both reach it through getVoices()). No three.js here: the toggle loads it on
// its own, also where the scene never runs (no WebGL2).
//
// Clips: the page lists the voice files that exist (data-smp-voices on the 'what' section, written at build time:
// StoryModePage voiceManifest), so a missing clip never makes a request (no 404 in the console) and simply means
// no sound for that line. They are fetched and decoded (OfflineAudioContext: no AudioContext before a gesture, so
// no autoplay warning) the first time someone asks for them (prepare()).
//
// Rules:
// - The browser lets audio start only after a user gesture: the AudioContext is created / resumed on the first
//   pointerdown or keydown anywhere on the page (scrolling alone does not count). Until then everything is silent
//   and the toggle shows "on, waiting for a click".
// - The toggle's state persists (localStorage `smp-sound`: 'on' | 'off'; default on).
// - mode 'stage' (the desktop stage: the scene drives the conversation, play() / mix() per frame): plays when the
//   toggle is on. mode 'flow' (no stage: phones, touch, small viewports, reduced motion, no WebGL2): plays ONLY
//   after the user pressed the toggle on in this visit; then the three clips loop as a conversation while the
//   'what' section is on screen.
// - Never while the tab is hidden; one clip at a time (a new one stops the one before).
import { LINES } from './lines.js';

const KEY = 'smp-sound';
/** pauses of the in-flow (no stage) conversation, s */
const FLOW_GAP = 1.5, FLOW_REST = 6;

let inst = null;
/** the page's voice controller (created on first use) */
export function getVoices() {
  inst ??= createVoices();
  return inst;
}

function readPref() {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}
function writePref(on) {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode: the session keeps it */ }
}

function createVoices() {
  let pref = readPref();       // the stored toggle (true = sound on)
  let pressed = false;         // the user turned sound on in this visit (needed in flow mode)
  let mode = 'flow';
  let stageShown = false;      // the scene's say on the toggle's visibility (stage mode)
  let flowShown = false;       // the 'what' section is near (flow mode)
  /** @type {AudioContext | null} */
  let ctx = null;
  let master = null;
  /** @type {Record<string, AudioBuffer>} */
  const buffers = {};
  let manifest = null;         // who -> url (the first playable file), read from the page
  let loading = null;
  let version = 0;             // +1 when the clips have been decoded (their lengths are known from then on)
  let cur = null;             // { who, src, gain, pan }
  const buttons = new Set();
  let users = 0;

  const readManifest = () => {
    if (manifest) return manifest;
    const el = document.querySelector('[data-smp-voices]');
    /** @type {Record<string, string[]>} */
    let all = {};
    try { all = JSON.parse(el?.getAttribute('data-smp-voices') || '{}'); } catch { all = {}; }
    const probe = document.createElement('audio');
    const mime = { '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg' };
    manifest = {};
    for (const [who, urls] of Object.entries(all)) {
      const url = (urls || []).find((u) => probe.canPlayType(mime[u.slice(u.lastIndexOf('.'))] ?? '') !== '');
      if (url) manifest[who] = url;
    }
    return manifest;
  };
  const hasClips = () => Object.keys(readManifest()).length > 0;

  /** fetch + decode the clips that exist (once); resolves when done (missing / broken clips are skipped) */
  const prepare = () => {
    if (loading) return loading;
    const m = readManifest();
    const Offline = globalThis.OfflineAudioContext;
    if (!Offline) { loading = Promise.resolve(); return loading; }
    const decoder = new Offline(1, 1, 44100);
    loading = Promise.all(Object.entries(m).map(async ([who, url]) => {
      try {
        const res = await fetch(url);
        if (!res.ok) return;
        const data = await res.arrayBuffer();
        buffers[who] = await decoder.decodeAudioData(data);
      } catch (err) {
        console.warn('[story-voices] could not load', url, err);
      }
    })).then(() => { version++; render(); });
    return loading;
  };

  const running = () => !!ctx && ctx.state === 'running';
  const on = () => pref && (mode === 'stage' || pressed);
  const allowed = () => on() && running() && !document.hidden;

  // --- unlock on the first gesture
  const unlock = () => {
    if (!ctx) {
      const AC = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!AC) return;
      try {
        ctx = new AC();
      } catch { ctx = null; return; }
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
      ctx.addEventListener('statechange', render);
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {}).finally(render);
    render();
  };
  /** the gesture that just happened found sound waiting for it (on, but locked): a click on the toggle then means
   * "yes, sound", not "mute" */
  let wokeOnGesture = 0;
  const onGesture = (e) => {
    wokeOnGesture = on() && !running() && buttons.has(/** @type {any} */ (e.target?.closest?.('button'))) ? performance.now() : 0;
    unlock();
    if (running()) detachGestures();
  };
  let gesturesOn = false;
  const attachGestures = () => {
    if (gesturesOn || running()) return;
    gesturesOn = true;
    document.addEventListener('pointerdown', onGesture, { capture: true, passive: true });
    document.addEventListener('keydown', onGesture, { capture: true, passive: true });
  };
  const detachGestures = () => {
    if (!gesturesOn) return;
    gesturesOn = false;
    document.removeEventListener('pointerdown', onGesture, { capture: true });
    document.removeEventListener('keydown', onGesture, { capture: true });
  };

  const onVisibility = () => {
    if (document.hidden) {
      stop(0);
      ctx?.suspend().catch(() => {});
    } else if (ctx) {
      ctx.resume().catch(() => {}).finally(render);
    }
    render();
  };

  // --- playback
  function stop(fade = 0.08) {
    if (!cur) return;
    const c = cur;
    cur = null;
    try {
      const t = ctx.currentTime;
      c.gain.gain.cancelScheduledValues(t);
      c.gain.gain.setValueAtTime(c.gain.gain.value, t);
      c.gain.gain.linearRampToValueAtTime(0, t + fade);
      c.src.stop(t + fade + 0.01);
    } catch { /* already stopped */ }
  }
  /** start `who`'s clip (stopping any other); false when it cannot play (muted, locked, hidden, no clip) */
  function play(who, gain = 1, pan = 0) {
    const buf = buffers[who];
    if (!buf || !allowed()) return false;
    stop(0.05);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = Math.max(0, gain);
    let p = null;
    if (ctx.createStereoPanner) {
      p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      src.connect(p).connect(g);
    } else src.connect(g);
    g.connect(master);
    const c = { who, src, gain: g, pan: p };
    src.onended = () => { if (cur === c) cur = null; };
    src.start();
    cur = c;
    return true;
  }
  /** follow the listener: the playing clip's gain (0..1) and stereo pan (-1..1), smoothed */
  function mix(gain, pan = 0) {
    if (!cur || !ctx) return;
    const t = ctx.currentTime;
    cur.gain.gain.setTargetAtTime(Math.max(0, gain), t, 0.08);
    cur.pan?.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), t, 0.08);
  }

  // --- the in-flow conversation (no stage): the clips in order while the 'what' section is on screen
  let flowTimer = 0, flowIdx = 0, flowVisible = false, io = null;
  const flowStep = () => {
    clearTimeout(flowTimer);
    flowTimer = 0;
    if (mode !== 'flow' || !flowVisible || !allowed()) { stop(); return; }
    const l = LINES[flowIdx % LINES.length];
    const last = flowIdx % LINES.length === LINES.length - 1;
    flowIdx++;
    const ok = play(l.who, 1, 0);
    const len = ok ? buffers[l.who].duration : 0;
    flowTimer = setTimeout(flowStep, (len + (last ? FLOW_REST : FLOW_GAP)) * 1000);
  };
  const flowKick = () => {
    if (mode === 'flow' && flowVisible && allowed() && !flowTimer && !cur) {
      prepare().then(() => { if (!flowTimer && !cur) flowStep(); });
    }
  };

  // --- the toggle
  function render() {
    const show = hasClips() && (mode === 'stage' ? stageShown : flowShown);
    const state = !on() ? 'off' : running() ? 'on' : 'waiting';
    for (const b of buttons) {
      b.setAttribute('aria-pressed', on() ? 'true' : 'false');
      const box = b.closest('[data-smp-sound]') ?? b;
      box.dataset.state = state;
      if (show) box.dataset.shown = '';
      else delete box.dataset.shown;
      // out of the tab order while it is faded out
      b.tabIndex = show ? 0 : -1;
    }
    if (!on() || document.hidden) stop();
    if (state === 'on') flowKick();
  }
  const onClick = () => {
    const woke = wokeOnGesture && performance.now() - wokeOnGesture < 1500;
    wokeOnGesture = 0;
    if (woke) {
      // the press that unlocked the sound: keep it on (the toggle said "on, waiting for a click")
      unlock();
      render();
      return;
    }
    if (on()) {
      pref = false;
      pressed = false;
      stop();
    } else {
      pref = true;
      pressed = true;
      unlock();          // the click is a gesture: sound can start at once
    }
    writePref(pref);
    render();
  };
  const onStorage = (e) => {
    if (e.key !== KEY) return;
    pref = readPref();
    render();
  };

  const acquire = () => {
    if (users++ === 0) {
      // back on the page after a client-side navigation: the context was suspended on leaving (the visit's
      // gesture usually still allows resuming; if not, the next click does it)
      if (ctx && ctx.state === 'suspended' && !document.hidden) ctx.resume().catch(() => {}).finally(render);
      attachGestures();
      // sound is on by default: where the browser already allows it (the visitor has clicked or pressed a key on
      // this page before the toggle loaded, e.g. came here through a link on the site) start without waiting for
      // another click. A fresh page load with no click yet stays locked by the browser until the first one
      if (!ctx && pref && navigator.userActivation?.hasBeenActive) {
        unlock();
        if (running()) detachGestures();
      }
      document.addEventListener('visibilitychange', onVisibility);
      addEventListener('storage', onStorage);
    }
  };
  const release = () => {
    if (--users > 0) return;
    users = 0;
    detachGestures();
    document.removeEventListener('visibilitychange', onVisibility);
    removeEventListener('storage', onStorage);
    clearTimeout(flowTimer);
    flowTimer = 0;
    stop(0);
    io?.disconnect();
    io = null;
    // the page is gone (client-side navigation): no audio thread running in the background
    ctx?.suspend().catch(() => {});
  };

  return {
    prepare,
    play,
    mix,
    stop,
    /** the decoded clip's length (s), or null (no clip / not loaded yet) */
    duration: (who) => buffers[who]?.duration ?? null,
    /** changes when decoded clips arrive (the scene re-plans its conversation) */
    get version() { return version; },
    playing: (who) => !!cur && (!who || cur.who === who),
    get allowed() { return allowed(); },
    /** 'stage' (the scene drives the voices) or 'flow' (the in-flow page; plays only after the toggle) */
    setMode(m) {
      if (m === mode) return;
      mode = m;
      stop();
      clearTimeout(flowTimer);
      flowTimer = 0;
      render();
    },
    /** stage mode: show the toggle (the scene decides: from the map stop onward) */
    setShown(v) {
      if (v === stageShown) return;
      stageShown = v;
      render();
    },
    /** keep a reference while a page part uses the controller (gesture / visibility listeners) */
    acquire() {
      acquire();
      let done = false;
      return () => { if (!done) { done = true; release(); } };
    },
    /**
     * Bind a toggle button (aria-pressed, data-state / data-shown on its [data-smp-sound] wrapper) and watch the
     * 'what' section for the in-flow mode. Returns the unbind.
     * @param {HTMLButtonElement} button
     */
    bindToggle(button) {
      const rel = this.acquire();
      buttons.add(button);
      button.addEventListener('click', onClick);
      const section = document.querySelector('[data-smp-stop="what"]');
      if (section && !io && 'IntersectionObserver' in globalThis) {
        io = new IntersectionObserver((entries) => {
          for (const e of entries) {
            if (e.target === section) {
              flowShown = e.isIntersecting;
              flowVisible = e.isIntersecting;
            }
          }
          if (!flowVisible && mode === 'flow') { clearTimeout(flowTimer); flowTimer = 0; stop(); flowIdx = 0; }
          render();
        }, { rootMargin: '25% 0px' });
        io.observe(section);
      }
      render();
      return () => {
        buttons.delete(button);
        button.removeEventListener('click', onClick);
        rel();
      };
    },
  };
}
