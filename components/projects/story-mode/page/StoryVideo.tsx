"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Click-to-load YouTube player. The server HTML is a real button over the local poster, so nothing
 * is requested from YouTube until the visitor presses play; then the button is swapped for a
 * youtube-nocookie iframe in the same 16:9 box (no layout shift) and focus moves into it.
 */
export default function StoryVideo({
  youtubeId,
  title,
  poster,
}: {
  youtubeId: string;
  title: string;
  poster: { src: string; width: number; height: number };
}) {
  const [playing, setPlaying] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (playing) frameRef.current?.focus();
  }, [playing]);

  return (
    <div className="smp-video" data-smp-anchor-quad>
      {playing ? (
        <iframe
          ref={frameRef}
          className="smp-video-frame"
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(youtubeId)}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          loading="lazy"
        />
      ) : (
        <button
          type="button"
          className="smp-play"
          aria-label={`Play video: ${title}`}
          onClick={() => setPlaying(true)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="smp-play-poster"
            src={poster.src}
            alt=""
            width={poster.width}
            height={poster.height}
            loading="eager"
            fetchPriority="high"
            decoding="async"
          />
          <span className="smp-play-veil" aria-hidden="true" />
          <svg className="smp-play-sigil" viewBox="0 0 80 80" aria-hidden="true">
            <path className="smp-sigil-outer" d="M40 3 L77 40 L40 77 L3 40 Z" />
            <path className="smp-sigil-inner" d="M40 11 L69 40 L40 69 L11 40 Z" />
            <path className="smp-sigil-play" d="M33 28 L52 40 L33 52 Z" />
          </svg>
        </button>
      )}
    </div>
  );
}
