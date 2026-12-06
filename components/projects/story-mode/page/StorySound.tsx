"use client";

import { useEffect, useRef } from "react";

/**
 * The page's sound toggle (the residents' voices at the 'what' stop): a small speaker button fixed in the
 * bottom-right corner. Its state persists (localStorage, default on) and it shows the true state: off, on, or on
 * but waiting for the first click / key press (browsers only let audio start after a gesture). The controller is
 * plain JS (voices.js), loaded inside the effect; it shows the button only where there is something to hear (on
 * the desktop stage from the map stop onward, in flow near the residents' section) and only when voice clips
 * exist. Without JS the button never shows.
 */
export default function StorySound() {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const button = ref.current;
    if (!button) return;
    let cancelled = false;
    let unbind: (() => void) | undefined;
    import("@/projects/story-mode/page-scene/voices")
      .then(({ getVoices }) => {
        if (!cancelled) unbind = getVoices().bindToggle(button);
      })
      .catch((err) => console.warn("[story-voices] failed to start", err));
    return () => {
      cancelled = true;
      unbind?.();
    };
  }, []);

  return (
    <div className="smp-sound" data-smp-sound="" data-state="off">
      <span className="smp-sound-hint" aria-hidden="true">
        Click anywhere for sound
        <i className="smp-sound-spark" />
        <i className="smp-sound-spark" />
        <i className="smp-sound-spark" />
        <i className="smp-sound-spark" />
        <i className="smp-sound-spark" />
      </span>
      <button ref={ref} type="button" className="smp-sound-btn" aria-pressed="false" tabIndex={-1}>
        <span className="sr-only">Sound</span>
        <svg className="smp-sound-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path className="smp-sound-cone" d="M4 9.5 H7.5 L12 5.5 V18.5 L7.5 14.5 H4 Z" />
          <path className="smp-sound-wave" d="M15.2 9.2 Q17 12 15.2 14.8" />
          <path className="smp-sound-wave smp-sound-wave2" d="M17.8 7 Q21 12 17.8 17" />
          <path className="smp-sound-mute" d="M15.5 9.5 L20.5 14.5 M20.5 9.5 L15.5 14.5" />
        </svg>
      </button>
    </div>
  );
}
