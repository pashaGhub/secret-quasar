import fs from "node:fs";
import path from "node:path";
import { Fragment } from "react";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import type { Project } from "@/projects";
import { CREATORS, safeHref, type Creator } from "@/projects/story-mode/creators";
import StoryVideo from "./StoryVideo";
import StoryScene from "./StoryScene";
import StorySound from "./StorySound";
import { BOARD, LINES, SPELL, VOICE_DIR, VOICE_EXTS } from "@/projects/story-mode/page-scene/lines";
import "../story-mode-section.css";
import "./story-mode-page.css";

/**
 * /story-mode: the project page, laid out as pages of an illuminated manuscript. One flowing
 * column (the "folio"): rubric back link, the lit title, the video framed as the book's arched window,
 * a standfirst (on the desktop stage: ink on a parchment on the study's desk), then passages with
 * a drop cap, Roman-numbered run-ins and a colophon.
 * Behind it, a fixed WebGL environment (StoryScene): Draynor Village under a full moon. The first
 * screen is the hero, the Wise Old Man's study, where the open tome projects the window the video
 * plays in. Sections marked data-smp-stop move the camera along its path as they scroll in. On
 * desktop, with the scene live, the hero turns into a walk (data-smp-stage on <main>): the title
 * stays put and recedes, and the player is pinned to the window in the room (data-smp-anchor), so
 * the walk out of the door leaves it behind in the house. Without JS / WebGL2, on phones and with
 * reduced motion, everything stays a plain in-flow page.
 * Server component; the only client islands are the video facade, the reveals and the scene layer.
 */

/** Where a block of the 'How it works' text sits on the notice board (stage only: fractions of the board's
 * field and the sheet's roll); ignored by the in-flow layout. */
function boardBox(box: number[], roll: number) {
  const pct = (v: number) => `${(v * 100).toFixed(2)}%`;
  return {
    "--x": pct(box[0]),
    "--y": pct(box[1]),
    "--w": pct(box[2]),
    "--h": pct(box[3]),
    "--r": `${roll}deg`,
  } as React.CSSProperties;
}

/**
 * The line written on the parchment at the desk stop, word by word. Each sentence is a list of chunks (a few
 * words written in one go); every word gets its delay (--d) and writing time (--t) for the CSS ink wipe, and
 * the last sentence the moment it lands (--g, for its faint glow). Real text: selectable and indexed; the
 * spans only time it.
 */
const DESK_LINE = [
  ["Quests were", "always stories."],
  ["Story Mode", "lets you", "hear them."],
];

/** The ink's timing (s after the camera arrives, from `start`), worked out once: words, chunk breaths, a beat
 * between sentences (the user's pace for the desk line; the map's sentence uses the same). */
function inkTiming(lines: string[][], start: number) {
  let t = start;
  return lines.map((chunks, si) => {
    if (si > 0) t += 0.5;     // a short pause between the two lines
    const words = chunks.flatMap((c, ci) => {
      if (ci > 0) t += 0.04;  // each line is written in one go
      return c.split(" ").map((w) => {
        const dur = 0.09 + 0.033 * w.length;
        const d = t;
        t += dur + 0.045;
        return { w, d, dur, ci };
      });
    });
    return { words, glow: t };
  });
}
const DESK_INK = inkTiming(DESK_LINE, 0.2);

/**
 * The sentence on the treasure map by the front door (the third stop): two lines, each lettered in two rows (the
 * chunks) in the free right half of the game's map, in glowing amber. Same pace as the desk line; the map's
 * dashed route lights as the second line lands (`MAP_ROUTE_AT`, s after the ink starts: the scene reads it from
 * data-smp-route).
 */
const MAP_LINE = [
  ["With Story Mode quests", "stop being in your way"],
  ["and become", "the way itself."],
];
const MAP_INK = inkTiming(MAP_LINE, 0.2);
const MAP_ROUTE_AT = MAP_INK[MAP_INK.length - 1].glow;

/** The map's sentence: one in-flow line (a second standfirst) off the stage; on the stage each line is a block
 * of two rows on the map, written word by word like the desk line, glowing like the scrying window's runes. */
function MapLine() {
  return (
    <p className="smp-standfirst smp-map-line">
      {MAP_INK.map(({ words }, si) => (
        <span key={si} className={`smp-map-s smp-map-s${si + 1}`}>
          {MAP_LINE[si].map((_, ci) => (
            <span key={ci} className="smp-map-row">
              {words
                .map((word, wi) => ({ ...word, wi }))
                .filter((word) => word.ci === ci)
                .map(({ w, d, dur, wi }) => (
                  <Fragment key={wi}>
                    {wi > 0 && " "}
                    <span
                      className="smp-ink-w"
                      style={{ "--d": `${d.toFixed(2)}s`, "--t": `${dur.toFixed(2)}s` } as React.CSSProperties}
                    >
                      {si === 0 && wi === 0 ? (
                        <>
                          <span className="smp-ink-cap">{w[0]}</span>
                          {w.slice(1)}
                        </>
                      ) : (
                        w
                      )}
                    </span>
                  </Fragment>
                ))}
            </span>
          ))}
          {si < MAP_INK.length - 1 && " "}
        </span>
      ))}
    </p>
  );
}

function InkLine() {
  return (
    <>
      {DESK_INK.map(({ words, glow }, si) => (
        <span
          key={si}
          className={`smp-ink-s smp-ink-s${si + 1}`}
          style={{ "--g": `${glow.toFixed(2)}s` } as React.CSSProperties}
        >
          {words.map(({ w, d, dur }, wi) => (
            <span key={wi}>
              {wi > 0 && " "}
              <span
                className="smp-ink-w"
                style={{ "--d": `${d.toFixed(2)}s`, "--t": `${dur.toFixed(2)}s` } as React.CSSProperties}
              >
                {wi === 0 ? (
                  <>
                    <span className="smp-ink-cap">{w[0]}</span>
                    {w.slice(1)}
                  </>
                ) : (
                  w
                )}
              </span>
            </span>
          ))}
          {si < DESK_INK.length - 1 && " "}
        </span>
      ))}
    </>
  );
}

/**
 * The 'what' heading. On the desktop stage the scene draws it as solid letters standing on the road (title3d.js,
 * from the same SPELL.rows) and this text is visually hidden; in flow it is the visible heading.
 */
function SpellLine() {
  const total = SPELL.rows.reduce((n, r) => n + r.length, 0);
  return (
    <h2 id="smp-what" className="smp-spell-line" aria-label={SPELL.rows.join(" ")}>
      {SPELL.rows.map((row, ri) => {
        const before = SPELL.rows.slice(0, ri).reduce((n, r) => n + r.length, 0);
        let at = 0;
        return (
          <Fragment key={ri}>
            {ri > 0 && " "}
            <span className="smp-spell-row" aria-hidden="true">
              {row.split(" ").map((word, wi) => {
                const start = at;
                at += word.length + 1;
                return (
                  <Fragment key={wi}>
                    {wi > 0 && " "}
                    <span className="smp-spell-w">
                      {[...word].map((ch, ci) => (
                        <span
                          key={ci}
                          className="smp-spell-c"
                          style={
                            {
                              "--d": `${(SPELL.at + ((before + start + ci) / total) * SPELL.len).toFixed(2)}s`,
                            } as React.CSSProperties
                          }
                        >
                          {ch}
                        </span>
                      ))}
                    </span>
                  </Fragment>
                );
              })}
            </span>
          </Fragment>
        );
      })}
    </h2>
  );
}

/**
 * The residents' voice clips that exist (read when the page is built / rendered): who → URLs, preferred type first.
 * The scene's sound only asks for these, so a clip not dropped in yet makes no request (no 404) and simply means no
 * sound for that line. Names: public/projects/story-mode/voices/<who>.mp3 (or .m4a / .ogg), who = aggie | ned | martin.
 */
function voiceManifest(): Record<string, string[]> {
  let files: string[] = [];
  try {
    files = fs.readdirSync(path.join(process.cwd(), "public", ...VOICE_DIR.split("/").filter(Boolean)));
  } catch {
    return {};
  }
  const out: Record<string, string[]> = {};
  for (const { who } of LINES) {
    const urls = VOICE_EXTS.filter((ext) => files.includes(`${who}${ext}`)).map((ext) => `${VOICE_DIR}/${who}${ext}`);
    if (urls.length) out[who] = urls;
  }
  return out;
}

function NewTab() {
  return <span className="sr-only"> (opens in a new tab)</span>;
}

function RuneDivider() {
  return (
    <svg className="sm-divider smp-rule" viewBox="0 0 240 18" aria-hidden="true">
      <path className="sm-divider-line" pathLength={1} d="M108 9 H4" />
      <path className="sm-divider-line" pathLength={1} d="M132 9 H236" />
      <path className="sm-divider-gem" d="M120 2 L127 9 L120 16 L113 9 Z" />
      <circle className="sm-divider-gem" cx="120" cy="9" r="1.6" />
    </svg>
  );
}

function Gem({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M6 0.8 L11.2 6 L6 11.2 L0.8 6 Z" />
    </svg>
  );
}

function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg className={`sm-btn-arrow ${className}`} viewBox="0 0 20 12" aria-hidden="true">
      <path d="M1 6 H17 M12 1.5 L17.5 6 L12 10.5" />
    </svg>
  );
}

/** A creator's name, linked to their page when the list has a safe link. */
function CreatorName({ creator }: { creator: Creator }) {
  const href = safeHref(creator.url);
  if (!href) return <strong className="smp-name">{creator.name}</strong>;
  const external = /^https?:\/\//i.test(href);
  return (
    <a
      className="smp-name"
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {creator.name}
      {external && <NewTab />}
    </a>
  );
}

/** The colophon sentence, built from creators.json (phyce = plugin author, pashaGhub = designer). */
function Colophon() {
  const author = CREATORS.find((c) => /plugin author/i.test(c.role));
  const designer = CREATORS.find((c) => /designer/i.test(c.role));
  const others = CREATORS.filter((c) => c !== author && c !== designer);
  return (
    <p className="smp-colophon">
      {author && (
        <>
          Natural Speech was written by <CreatorName creator={author} />, who also made the RuneLite
          plugin stats tracker.{" "}
        </>
      )}
      {designer && (
        <>
          Story Mode was designed by <CreatorName creator={designer} />.
        </>
      )}
      {others.length > 0 && (
        <>
          {" "}
          With thanks to{" "}
          {others.map((c, i) => (
            <span key={c.name}>
              {i > 0 && (i === others.length - 1 ? " and " : ", ")}
              <CreatorName creator={c} />
              {c.role && <span className="smp-role"> ({c.role.toLowerCase()})</span>}
            </span>
          ))}
          .
        </>
      )}
    </p>
  );
}

export default function StoryModePage({ project }: { project: Project }) {
  const back = `/#${project.sectionId}`;
  const { title, tagline, video, links, poster } = project;

  return (
    <main id="main" className="smp-page sm-section">
      <div className="sm-section-bg" aria-hidden="true" />
      <StoryScene />
      <StorySound />

      <article className="smp-folio" aria-labelledby="smp-title">
        <div className="smp-hero" data-smp-stop="hero">
          {/* the title block; on the desktop stage it stays on screen while the walk begins, then recedes */}
          <div className="smp-hero-title" data-smp-fade="hero">
            <p className="smp-crumb">
              <Link href={back} className="smp-back">
                <span aria-hidden="true">←</span> Back to Story Mode
              </Link>
            </p>

            <header className="smp-head">
              <h1 id="smp-title" className="sm-title smp-title">
                <span className="sr-only">{title}</span>
                <span aria-hidden="true">
                  {[...title].map((ch, i) =>
                    ch === " " ? (
                      <span key={i} className="sm-sp" />
                    ) : (
                      <span key={i} className="sm-l" style={{ "--i": i } as React.CSSProperties}>
                        {ch}
                      </span>
                    ),
                  )}
                </span>
              </h1>
              <p className="sm-subtitle">{tagline}</p>
              <RuneDivider />
            </header>
          </div>

          {video && (
            /* in flow by default; on the desktop stage it is pinned to the scrying window in the study
               (data-smp-anchor: the scene projects it onto that quad every frame) */
            <div className="smp-hero-window" data-smp-anchor="hero-window">
              <figure className="smp-window">
                <figcaption className="smp-caption">
                  <span className="sr-only">
                    <span>Watch</span>
                    <span aria-hidden="true" className="smp-caption-dot">
                      ·
                    </span>
                    <span>{video.title}</span>
                  </span>
                  <a
                    className="smp-watch"
                    href={`https://www.youtube.com/watch?v=${encodeURIComponent(video.youtubeId)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Watch on YouTube
                    <NewTab />
                  </a>
                </figcaption>
                <div className="smp-window-frame">
                  <svg className="smp-keystone" viewBox="0 0 120 24" aria-hidden="true">
                    <path className="smp-keystone-line" d="M4 18 Q34 18 50 12" />
                    <path className="smp-keystone-line" d="M116 18 Q86 18 70 12" />
                    <path className="smp-keystone-gem" d="M60 2 L68 10 L60 18 L52 10 Z" />
                    <circle className="smp-keystone-dot" cx="60" cy="10" r="1.8" />
                  </svg>
                  <span className="smp-corner smp-corner-bl" aria-hidden="true" />
                  <span className="smp-corner smp-corner-br" aria-hidden="true" />
                  <StoryVideo youtubeId={video.youtubeId} title={video.title} poster={poster} />
                </div>
              </figure>
            </div>
          )}
        </div>

        {/* the second stop: the writing desk under the stair top. On the desktop stage the line is written
            in ink on a parchment lying on the desk (data-smp-anchor: pinned to the page in the room), and
            the section is the scroll room for the walk there and the rest while it writes (data-smp-hold,
            viewport heights); in flow it is the standfirst */}
        <div className="smp-desk" data-smp-stop="desk" data-smp-hold="0.45">
          <div className="smp-desk-page" data-smp-anchor="desk-page">
            <p className="smp-standfirst smp-desk-line">
              <InkLine />
            </p>
          </div>
        </div>

        {/* the third stop: the treasure map on the wall by the front door (the game's own). On the desktop
            stage the sentence writes itself on the map in glowing amber (data-smp-anchor: pinned to the sheet
            in the room) and the map's dashed route lights up as it lands (3D, the scene); the section is the
            scroll room for the walk there, the rest while it writes (data-smp-hold) and the walk to the door.
            In flow it is a second standfirst line */}
        <div className="smp-map" data-smp-stop="map" data-smp-hold="0.5">
          <div className="smp-map-page" data-smp-anchor="map-page" data-smp-route={MAP_ROUTE_AT.toFixed(2)}>
            <MapLine />
          </div>
        </div>

        <div className="smp-body">
          <RuneDivider />

          {/* the residents (the scene's 'what' stop: the street outside the study, Ned on the bench, Aggie and
              Martin beside him). On the desktop stage the heading is Aggie's spell: sparkling lettering hanging in the
              night air over them (data-smp-anchor: pinned to a quad in the scene; it ignites as the camera arrives),
              and the section is the scroll room for the arrival, a rest (data-smp-hold) and the drift on. The
              residents' overhead lines are drawn in the canvas (aria-hidden): the list carries them once as text
              (visually hidden on the stage). In flow: the heading, then the three lines as quotes */}
          <section
            className="smp-passage smp-what"
            aria-labelledby="smp-what"
            data-smp-stop="what"
            data-smp-hold="0.4"
            data-smp-voices={JSON.stringify(voiceManifest())}
          >
            <div className="smp-spell" data-smp-anchor="what-spell">
              <SpellLine />
            </div>
            <ul className="smp-voices" role="list">
              {LINES.map((l) => (
                <li key={l.who}>
                  <span className="smp-voice-who">{l.name}:</span> <q className="smp-voice-line">{l.text}</q>
                </li>
              ))}
            </ul>
          </section>

          {/* 'How it works' (the scene's 'how' stop: the game's notice board on the study's west wall). In flow: a
              heading and three numbered passages. On the desktop stage the same heading and passages are the
              writing on the board's title strip and its three pinned notes (data-smp-anchor: pinned to the board's
              field; each block sits on its sheet, placed by the fractions in lines.js BOARD that the scene hangs
              the sheets by), there whenever the board is in view; the section is the scroll room for the rest there */}
          <section className="smp-passage smp-how" aria-labelledby="smp-how" data-smp-stop="how" data-smp-hold="0.75">
            <div className="smp-board" data-smp-anchor="how-board">
              <h2 id="smp-how" className="smp-h2 smp-board-title" style={boardBox(BOARD.titleBox, BOARD.titleRoll)}>
                <span className="smp-h2-rune" aria-hidden="true">
                  ◆
                </span>
                {BOARD.title}
              </h2>
              <ol className="smp-passages" role="list">
                {BOARD.notes.map((s) => (
                  <li key={s.key} className="smp-note" style={boardBox(s.box, s.roll)}>
                    <span className="smp-numeral" aria-hidden="true">
                      {s.n}
                    </span>
                    <h3 className="smp-runin">
                      {s.title}
                      <span className="smp-runin-dot">.</span>
                    </h3> <p className="smp-runin-text">{s.text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <RuneDivider />

          <p className="smp-envoi" data-smp-stop="envoi">
            We made Story Mode to help people make memories and tell their own stories.
          </p>

          <RuneDivider />

          <Reveal className="smp-reveal">
            <section className="smp-passage smp-colophon-block" aria-labelledby="smp-colophon" data-smp-stop="credits">
              <h2 id="smp-colophon" className="smp-h2 smp-h2-center">
                Colophon
              </h2>
              <Colophon />

              <nav aria-label="Story Mode links" className="smp-links">
                {links.repo && (
                  <a className="sm-btn sm-btn-lg" href={links.repo} target="_blank" rel="noopener noreferrer">
                    <Gem className="sm-btn-gem" />
                    Natural Speech on GitHub
                    <NewTab />
                    <Arrow />
                  </a>
                )}
                {links.site && (
                  <a className="sm-btn sm-btn-lg" href={links.site} target="_blank" rel="noopener noreferrer">
                    <Gem className="sm-btn-gem" />
                    More from phyce
                    <NewTab />
                    <Arrow />
                  </a>
                )}
              </nav>

              <p className="smp-home">
                <Link href={back} className="sm-btn sm-btn-sm">
                  <Arrow className="smp-arrow-back" />
                  Back to Secret Quasar
                </Link>
              </p>
            </section>
          </Reveal>
        </div>
      </article>
    </main>
  );
}
