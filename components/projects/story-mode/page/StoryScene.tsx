"use client";

import { useEffect, useRef } from "react";

/**
 * The page's environment layer: Draynor Village under a bright full moon (WebGL), fixed behind the
 * whole page. A CSS night (sky gradient, stars, moon glow) renders at once and stays as the
 * placeholder and as the no-WebGL2 / context-loss look; the canvas fades in over it once its first
 * frame is drawn. The engine is a separate chunk imported inside the effect; the cleanup calls its
 * dispose (Strict Mode safe).
 */
export default function StoryScene() {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current, stage = stageRef.current;
    const page = root?.parentElement;
    if (!root || !stage || !page) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import("@/projects/story-mode/page-scene/mount")
      .then(({ mountStoryScene }) => {
        if (!cancelled) dispose = mountStoryScene(root, stage, { page });
      })
      .catch((err) => {
        console.error("[story-scene] failed to start", err);
        root.dataset.state = "fallback";
      });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, []);

  return (
    <div ref={rootRef} className="smp-scene" aria-hidden="true">
      <div className="smp-night" />
      <div ref={stageRef} className="smp-scene-stage" />
    </div>
  );
}
