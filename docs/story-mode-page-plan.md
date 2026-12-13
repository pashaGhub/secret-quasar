# Story Mode page — build plan (`/story-mode`)

A dedicated page for Story Mode. "Read more" in the home section opens it. It hosts the Story Mode
YouTube video, which is not uploaded yet (placeholder id `z_b4tucWzSw`). Read AGENTS.md first: its
WebGL conventions and "Project detail pages" rules apply. Do not run `next dev`, because it rewrites AGENTS.md.

## 1. Decisions (from the user) and scope

1. **URL `/story-mode`**: top-level base, `app/[slug]/page.tsx`, `generateStaticParams` over one
   project list, `dynamicParams = false`, `generateMetadata`. Record this in AGENTS.md.
2. **Content**: title, video, what Story Mode is, how it works (RuneLite + ElevenLabs), credits
   (phyce = plugin author, pashaGhub = Story Mode designer), links to the GitHub repo and phyce.dev,
   back link to `/#story-mode`.
3. **Look: "illuminated manuscript."** Same candlelit amber and Cinzel style as the home section. One
   flowing column like pages of the tome, with drop caps, rune dividers and the video framed as the
   book's "window".
4. **No 3D book scene** on this page. One light ambient WebGL layer (embers, dust, candle glow) is
   allowed. It follows the AGENTS.md conventions and loads no models.

**Out of scope:** setup or install guide, card grids or feature tiles, reuse of
`projects/story-mode/engine/*` or `scene.glb`, an ASB page (the list supports one later, but don't
build it), a custom `not-found.tsx`, `_headers` changes, editing `particles.js`.

## 2. Route and data (files)

| File | Change |
|---|---|
| `projects/index.ts` (new) | The single project list. Type `Project = { slug; sectionId; title; tagline; description; links: { repo?; site? }; poster: { src; width; height }; video?: { youtubeId; title }; hasPage }`. Exports `PROJECTS`, `PAGE_PROJECTS = PROJECTS.filter(p => p.hasPage)`, `getProject(slug)` and `projectHref(p) = "/" + p.slug`. Story Mode entry: slug `story-mode`, sectionId `story-mode`, title "Story Mode", tagline "Experience OSRS like never before", description (from §6), repo `https://github.com/phyce/rl-natural-speech`, site `https://phyce.dev/`, poster `/projects/story-mode/poster.jpg` 1552×1230, video `{ youtubeId: "z_b4tucWzSw", title: "Story Mode in Old School RuneScape" }`, hasPage true. ASB entry: slug `awkward-silence-button`, data from AsbCopy (`SITE_HREF`), hasPage false. Add a comment: **replacing the placeholder video is a one-line change to `youtubeId`.** Reserved slugs `lab`, `projects`, `quasar`, `_next` are rejected by a dev-time `throw`/assert. |
| `app/[slug]/page.tsx` (new) | Server component. `export const dynamicParams = false`; `generateStaticParams()` → `PAGE_PROJECTS.map(p => ({ slug: p.slug }))`; `generateMetadata({ params }: PageProps<"/[slug]">)`; default `async function Page(props: PageProps<"/[slug]">)`: `const { slug } = await props.params`, `getProject(slug)` or `notFound()` (`next/navigation`). Renders `<StoryModePage project={p} />` when `slug === "story-mode"` (map slug → page component, so another project can add its own). |
| `components/projects/story-mode/page/StoryModePage.tsx` (new) | Server component. The whole manuscript markup (§3). Imports `../story-mode-section.css` (font, `.sm-*` tokens, buttons) and `./story-mode-page.css`. |
| `components/projects/story-mode/page/StoryVideo.tsx` (new) | `"use client"`. Click-to-load facade (§4). |
| `components/projects/story-mode/page/StoryAmbient.tsx` (new) | `"use client"`. Mounts the ambient layer with the StoryModeScene.tsx pattern (`useEffect` + `import()`, `cancelled` flag, cleanup calls dispose). No `next/dynamic`. |
| `components/projects/story-mode/page/story-mode-page.css` (new) | Every new rule is prefixed `smp-`. Never redefine an `.sm-*` rule (App Router CSS stays global after client navigation). |
| `projects/story-mode/ambient.js` (new) | `mountStoryAmbient(root, stage, opts)` → dispose (§5). Imports only `three` and `@/lib/scene`. |
| `components/projects/story-mode/StoryModeCopy.tsx` | Remove `READ_MORE_HREF`. "Read more" becomes `<Link href={projectHref(storyMode)}>` (`next/link`) with the same classes and inner SVGs. Drop the `external` branch. TITLE/SUBTITLE are read from `getProject("story-mode")`. |
| `AGENTS.md` | Replace only the "URL base" bullet: *"URL base: top-level `/<slug>` (`app/[slug]/page.tsx`), chosen 2026-12. Assets stay under `/projects/<slug>/`. Slugs must never be `lab`, `projects`, `quasar` or `_next`."* Fix the route bullet to `app/[slug]/page.tsx`. Keep everything else. |
| Assets | None new. The video poster reuses `public/projects/story-mode/poster.jpg` (§4). |

`creators.json` and `creators.ts` stay the source for credits (`CREATORS`, `safeHref`). The page reads them; the editor is untouched.

## 3. Page structure (top to bottom)

Shell: `<main id="main" className="smp-page sm-section">` (`.sm-section` supplies the tokens and
background). The `.sm-section:has(.sm-scene[data-book])` rules stay inert because there is no scene, so the title
is simply lit. Children, in order: `<div class="sm-section-bg" aria-hidden>`, the ambient root (§5), then
`<article class="smp-folio" aria-labelledby="smp-title">`.

**Column ("the folio")**: `max-width: min(42rem, 100% - 2.5rem)`, centred, `container-type:
inline-size` (required for `.sm-title`/`.sm-subtitle` `cqi`). Body text 1.075rem/1.8 at
`rgba(232,220,200,.78)`. Faint vertical gilt rules at both edges of the column (1px, `#c98a4a` at 15%
opacity, fading at the ends), like a page margin. These are not boxes: they have no top or bottom border and no fill.
- **360 px**: padding-inline 1.25rem; marginalia fold inline (see below); drop cap 3 lines; video full column width.
- **768 px**: column 38rem; marginalia still inline.
- **1280 px+**: column 42rem; marginalia move into the left margin (`position:absolute; inset-inline-end: calc(100% + 2rem); width: 9rem`, right-aligned, Cinzel 0.7rem amber small caps). The video "window" may break out to `min(56rem, 100vw - 4rem)`.

Sections in order:

1. **Back link (top)**: `<nav aria-label="Breadcrumb">` with `<Link href="/#story-mode" class="smp-back">`: "← Back to Story Mode" (arrow `aria-hidden`). Rubric style: Cinzel 600, 0.72rem, 0.28em tracking, amber, underline on hover/focus.
2. **Title block**: `<header>` with `<p class="sm-kicker">RuneLite · Natural Speech</p>`, `<h1 id="smp-title" class="sm-title smp-title">` (real text in `.sr-only`; the per-letter `.sm-l` duplicate is `aria-hidden`, as in StoryModeCopy), `<p class="sm-subtitle">` tagline, then the `.sm-divider` SVG. Centred. `.smp-title` caps the size: `font-size: clamp(2.6rem, 14cqi, 5.5rem)`.
3. **Standfirst**: `<p class="smp-standfirst">`. Cinzel 500 (upright), 1.25rem→1.5rem, centred, `#ffd9a0`, warm glow text-shadow. Max 30ch.
4. **The window (video)**: `<figure class="smp-window">` + `<figcaption>`. The frame is drawn with CSS: an
   arched top (`border-radius: 50% 50% 0 0 / 2.2rem 2.2rem 0 0` on an outer ring), a 1px amber hairline
   with an inset dark ring like `.sm-btn`, four small diamond gems at the corners (pseudo-elements and one
   absolutely placed SVG), and a soft amber outer glow. Inside it sits the 16:9 `StoryVideo` (§4). The caption is in rubric small caps, centred: "Watch · Story Mode in Old School RuneScape".
5. **"What Story Mode is"**: `<section aria-labelledby>` with `<h2 class="smp-h2">` (Cinzel 700, `#ffd9a0`, 1.6rem, small rune glyph `◆` in amber before it, `aria-hidden`). The first paragraph gets a **drop cap**: `p.smp-dropcap::first-letter` with `float:left; font: 700 3.6em/0.8 "Story Display"`, the gold→amber gradient via `background-clip:text`, dark drop shadow, `margin: .08em .12em 0 0`. Keep it 3 lines tall at 360 px. One **marginal note**: `<aside class="smp-margin">` "Quests are the way" (real text, not aria-hidden; keep it short).
6. **Rune divider**: a reused `.sm-divider` SVG between major sections only (3 in total: after the standfirst-window block, after "How it works", before the colophon).
7. **"How it works"**: `<section>` + `<h2>`. An `<ol class="smp-passages">` of four passages. Each `<li>` starts with a Roman numeral `I.`–`IV.` in a hanging indent (outdented into the margin at ≥768 px, inline at 360 px), Cinzel amber, and then a run-in heading `<h3 class="smp-runin">` in rubric small caps displayed inline, followed by the text. No borders, no backgrounds, no columns: one paragraph flowing after another.
8. **Closing line**: `<p class="smp-envoi">`, centred, Cinzel, `#ffd9a0`, between two short gilt rules.
9. **Credits (colophon)**: `<section aria-labelledby>` with `<h2>` "Colophon". A single centred paragraph in the style of an old book's colophon, built from `CREATORS`: "Natural Speech was written by **phyce**. Story Mode was designed by **pashaGhub**." Names link via `safeHref(c.url)` (external `<a target="_blank" rel="noopener noreferrer">` + `.sr-only` "(opens in a new tab)"). Role words come from creators.json. Do not render avatars, tiles or `.sm-creators`.
10. **Outbound links**: `<nav aria-label="Story Mode links">` with two `.sm-btn` plates in a single wrapping row (inline-flex, gap 1rem, centred): "Natural Speech on GitHub" (`links.repo`) and "More from phyce" (`links.site`). Both are external and follow the pattern above. They are buttons, not cards.
11. **Closing back link**: `<Link href="/#story-mode" class="sm-btn sm-btn-sm">` "← Back to Secret Quasar" with the `.sm-btn-arrow` flipped (`smp-arrow-back`, `scale:-1 1`).

Use `Reveal.tsx` (`data-reveal`) on the window, each `section` and the colophon: fade in with a 12 px rise, and no reveal under reduced motion. Content must be visible without JS: copy the about-section.css approach, where only `[data-reveal="pending"]` hides.

## 4. Video (`StoryVideo.tsx`)

- Props: `{ youtubeId, title, poster: { src, width, height } }` from the project list.
- Wrapper `.smp-video`: `aspect-ratio: 16 / 9; width: 100%; position: relative; background:#07060a`. Both
  states fill it absolutely, so there is no layout shift.
- **Facade**: a real `<button type="button" class="smp-play" aria-label={`Play video: ${title}`}>` containing
  the local poster `<img alt="" loading="lazy" decoding="async" width height>` with `object-fit: cover;
  object-position: 50% 40%` (poster.jpg is 1552×1230, not 16:9, so it is cropped) and a central play sigil: a
  diamond gem with a triangle (SVG, amber stroke, glows on hover/focus-visible). A visible focus ring uses the amber
  2px outline with an offset.
- **On click**: replace it with
  `<iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title}
  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
  referrerPolicy="strict-origin-when-cross-origin" allowFullScreen loading="lazy" />` (no `frameBorder`;
  use CSS `border:0`). Move focus to the iframe after the swap. No YouTube request happens before the click.
- **No-JS fallback**: the server HTML renders the facade and, below the window, a plain
  `<a class="smp-watch" href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">Watch on YouTube</a>`.
  It is always present and works with or without JS.
- **Placeholder**: `z_b4tucWzSw` is not the Story Mode video. Swap `youtubeId` in `projects/index.ts` when it is
  uploaded. Later, add a 1280×720 still from the real video as `public/projects/story-mode/video-poster.jpg`
  and point `video.poster` at it. Until then, poster.jpg is used. (Done 2026-12-13, see the end of this plan.)
- **IP note**: the poster and the video show OSRS game imagery, which is Jagex IP (the same situation
  docs/story-mode-plan.md notes). It is fine for a non-commercial portfolio. Revisit this if the site goes commercial.

## 5. WebGL accent: "Candlelit motes" (`projects/story-mode/ambient.js`)

- **What is drawn**: one `THREE.Points` draw call with an orthographic camera in screen space. It holds about 70 embers
  (small warm points that rise slowly, sway sideways and flicker with a seed-hashed sine, then fade before
  the top) and about 90 dust motes (tinier, pale, slow Brownian drift). LDR colours (`#ffab5e`, `#ffd9a0`,
  `#e8dcc8`), additive blending, round soft sprites from the fragment shader (no textures), and all motion in the vertex
  shader from `uTime` (no per-frame CPU buffer writes). Ideas are borrowed from `engine/particles.js`, which stays untouched.
  Total: 1 draw call, at most 160 points, no models, no textures.
- **Where it sits**: `<div class="smp-ambient" aria-hidden="true">` is `position: fixed; inset: 0; z-index: 0;
  pointer-events: none` behind the folio (`z-index: 1`). Particle density is weighted toward the side margins
  (an x distribution that avoids the central 40% at ≥1024 px, and full width but sparse on phones). Peak alpha stays ≤ .35 over
  text areas, so motes never reduce body-text contrast below WCAG AA (check it against `#07060a`).
- **Candle glow**: plain CSS (`.smp-glow`, two radial gradients, amber at the top centre and a faint blue lower left)
  that always renders. This is also the no-WebGL2 look. A slow `opacity` breathing keyframe (6 s) is
  disabled under reduced motion.
- **Reaction**: scroll only. `uScroll` (page scroll × 0.15) shifts the field slightly upward for parallax. There is no pointer
  tracking.
- **Mount** (copy the `mount.js` pattern): no WebGL2 → `root.dataset.state='fallback'`, return. Otherwise
  `reducedMotion()`, `data-state='idle'`, `lazyStart(root, boot, '0px')`. `boot`: canvas `aria-hidden`,
  `createRenderer(canvas, { alpha: true, antialias: false, pixelRatio: pixelRatioCap({ desktop: 1.25, mobile: 1 }) })`,
  `data-state` loading→live, `webglcontextlost` → `preventDefault`, stop, fallback (no restart), and
  `renderSlot(root, { start, stop, name: 'story-ambient' })`. Resize with a `ResizeObserver` on the root.
  Dispose is idempotent: cancel lazyStart, release the slot, `disposeRenderer(renderer, scene)`, `stage.replaceChildren()`.
- **Phones** (`isMobile()`): 40 embers + 40 motes, 30 fps cap (skip alternate frames).
- **Reduced motion**: render one static frame (fixed `uTime`) and stop the loop. Re-render on the `reducedMotion`
  onChange and on resize. The canvas fades in only on `[data-state='live']`.
- **Hidden tab or offscreen**: `renderSlot` already stops rendering.

## 6. Final copy

- Kicker: **RuneLite · Natural Speech**
- Title: **Story Mode**. Tagline: **Experience OSRS like never before**
- Standfirst: **Quests were always stories. Story Mode lets you hear them.**
- Meta / list `description`: "Story Mode turns Old School RuneScape quests into voiced stories, using the
  Natural Speech plugin for RuneLite and ElevenLabs voices."

**What Story Mode is**
> For years many of us clicked through quest dialogue to get back to the grind. Story Mode turns that
> around: you train, gather and level up so you can live through the next story. Quests stop being in
> your way. They become the way.
>
> Story Mode is a way to play Old School RuneScape with Natural Speech, a text-to-speech plugin for
> RuneLite. NPCs you have walked past a hundred times speak in voices of their own, and the towns you
> know by heart start to feel alive.

Margin note: *Quests are the way.*

**How it works**
1. **The plugin.** Natural Speech, written by phyce, is on the RuneLite Plugin Hub. It reads the game's
   lines aloud as they appear. For Story Mode that means NPC dialogue, NPC overhead text and your own
   lines in conversation.
2. **The voice.** Natural Speech has two engines: Piper, which runs on your computer, and ElevenLabs.
   Story Mode is built on ElevenLabs. You connect your own ElevenLabs account with an API key, and the
   plugin sends the dialogue text there to be voiced. ElevenLabs has a free tier.
3. **A voice for every character.** Each NPC can have its own voice. Right-click a character to give it a
   random male or female voice, or pick one in the voice explorer. Voices you add, design or clone in
   your ElevenLabs library show up in the plugin too.
4. **Remembered lines.** Generated lines are cached on your computer. When a dialogue comes around
   again, it plays from disk and costs no ElevenLabs credits. You choose how large the cache may grow.

Closing line: **We made Story Mode to help people make memories and tell their own stories.**

**Colophon**: "Natural Speech was written by **phyce**, who also made the RuneLite plugin stats tracker.
Story Mode was designed by **pashaGhub**." Use the handle "phyce" only, never a real name.

Buttons: **Natural Speech on GitHub** · **More from phyce**. Back links: **Back to Story Mode** (top),
**Back to Secret Quasar** (bottom). Video title: **Story Mode in Old School RuneScape**.

Rules: no comparison to human actors and no "replace" wording. Frame it as giving characters a voice. Don't quote free-tier
credit numbers or prices, don't claim "most realistic", and no install steps.

## 7. Accessibility, SEO, performance, verification

**Accessibility**
- One `<h1>`, then `<h2>` per section and `<h3>` run-ins. Landmarks: `main`, two `nav`s with distinct labels, `article`.
- Decorative SVGs, the letter duplicate and the ambient layer are `aria-hidden`. The ambient layer has `pointer-events:none`.
- Keyboard path: back link → play button → (iframe) → Watch on YouTube → credit links → GitHub → phyce.dev
  → back link. Every link and button shows a visible amber `:focus-visible` ring.
- External links get `.sr-only` "(opens in a new tab)". Body text keeps AA contrast on `#07060a`; check `.66` alpha text and use `.78` for body.
- Reduced motion: no reveal translate, no glow breathing, a static ambient frame, and the `.sm-btn-arrow` slide is already handled.

**SEO / metadata** (`generateMetadata`; the merge is shallow, so restate the nested objects)
- `title: "Story Mode · Secret Quasar"`, `description` from the list, `alternates: { canonical: "/story-mode" }`.
- `openGraph: { title, description, url: "/story-mode", siteName: "Secret Quasar", type: "article", images: [{ url: poster.src, width: 1552, height: 1230, alt: "Story Mode: the Wise Old Man reads from a glowing tome" }] }`.
- `twitter: { card: "summary_large_image", title, description, images: [poster.src] }`.
- Optional: a JSON-LD `VideoObject` is skipped until the real video exists.

**Performance budget**
- The page adds 0 KB of images above the fold apart from the poster (lazy, already cached under `/projects/*`), and the Cinzel woff2 (26 KB, shared).
- The ambient chunk is three.js (shared chunk) plus ~4 KB of our code, loaded after hydration. It uses 1 WebGL context and 1 draw call, and should take under 1 ms per frame on desktop.
- YouTube loads nothing until the user clicks. No layout shift (aspect-ratio box, sized img).

**Verification checklist**
- [ ] `npm run lint` is clean. `npm run build` succeeds and `out/story-mode.html` exists with the h1, copy and
      facade in static HTML (no JS needed to read it). `out/lab*` and `out/awkward-silence-button.html` are absent.
- [ ] Home "Read more" is an internal link to `/story-mode`. The page's back links land on `/#story-mode`
      (the section scrolls into view). Home → page → home leaves the home section styling unchanged.
- [ ] Tab through the page: the order matches the list above, every focus ring is visible, Enter on the play button loads the
      iframe from youtube-nocookie with focus moved to it, and no network request goes to YouTube before that click.
- [ ] Reduced motion (DevTools emulation): the ambient layer is static, with no reveal or glow animation.
- [ ] WebGL2 disabled (e.g. Chrome `--disable-webgl2` or a stubbed `hasWebGL2`): CSS glow only, no errors in the console.
- [ ] 360 / 768 / 1280 px: no horizontal scroll, the drop cap aligns, marginalia are inline or in the margin as specified, and there are no boxed tiles anywhere.
- [x] Swapping the video: change `youtubeId` in `projects/index.ts` and check `video.title` against the real upload's title.
- [ ] Clean up build output and test artefacts. Do not commit (the orchestrator handles git).

## Results (build, 2026-12-04)

Built as planned: `projects/index.ts`, `app/[slug]/page.tsx`, `components/projects/story-mode/page/`
(`StoryModePage.tsx`, `StoryVideo.tsx`, `StoryAmbient.tsx`, `story-mode-page.css`) and
`projects/story-mode/ambient.js`; `StoryModeCopy.tsx` reads title/tagline from the list and "Read more" is a
`next/link` to `/story-mode`; AGENTS.md "Project detail pages" records the top-level base. `npm run lint` is
clean; `npm run build` prerenders `/story-mode` (SSG) to `out/story-mode.html` with the h1, all copy, the
facade and the "Watch on YouTube" link in static HTML; no `out/lab*` or `out/awkward-silence-button.html`.
No new image assets (the facade uses `poster.jpg`).

Deviations and details:
- `projects/index.ts` also exports `requireProject(slug)` (throws at build time) so the home copy needs no
  undefined check. The ASB entry uses its own poster (`/projects/awkward-silence-button/poster.jpg`) and
  `hasPage: false`. The route keeps a slug → page-component map; `generateStaticParams` lists only projects
  with `hasPage` and a component.
- Folio body text is set in a book serif stack (Iowan Old Style / Palatino / Georgia) instead of the site sans,
  for the manuscript feel; headings, rubrics and numerals stay Cinzel.
- Window ornaments: a keystone gem with gilt flourishes at the apex of the arch (SVG) and gems on the two lower
  corners (an arch has no upper corners), instead of four corner gems.
- Drop cap: `initial-letter: 3` where supported (Chrome, Safari), a sized float elsewhere (Firefox). It uses the
  title's gold→amber gradient via `background-clip: text`; no drop shadow, because `text-shadow` would paint
  over a clipped background and `filter` is not allowed on `::first-letter`.
- Margin note: a plain `<p class="smp-margin">` (no landmark), "The story is the most important part of the
  journey." (from the script, so it does not repeat the paragraph above it); inline (left gilt rule) under the
  first paragraph below 1280 px, in the left margin at 1280+.
- Top back link sits in a plain `<p>`, not a `<nav aria-label="Breadcrumb">` (one link is not a breadcrumb).
- Folio width 36rem from 768 px (about 66-72 characters a line), not 38 / 42rem; the video window still breaks
  out to `min(56rem, 100vw - 4rem)` at 1280+.
- Standalone links (top back link, "Watch on YouTube", closing "Back to Secret Quasar") are at least 44 px tall.
- `alternates.canonical` and `openGraph.url` are emitted only when `NEXT_PUBLIC_SITE_URL` or `CF_PAGES_URL` is
  set, so a build without a site URL never points the canonical at localhost.
- The envoi sits between the "after How it works" and "before the colophon" rune dividers, which serve as its
  gilt rules (no extra lines).
- Ambient layer: 70 embers + 90 motes (40 + 40 on phones, ~30 fps), deterministic seeds so the reduced-motion
  frame is always the same. Central band kept clear from 768 px: the real width of `.smp-folio` (observed with the same
  ResizeObserver) plus 0.04 of the viewport for the sway; none on phones.
- Outbound `.sm-btn` plates may wrap their label on narrow screens (`.smp-links .sm-btn` allows wrapping) so
  "Natural Speech on GitHub" never overflows at 360 px.

Not verified here (no dev server): the look at 360 / 768 / 1280 px, the drop-cap alignment in each engine,
focus order, the iframe swap, reduced motion and the no-WebGL2 fallback in a browser, and frame rate.

## Hero scene: Draynor at night (2026-12-04)

The user found the page too empty and asked for an environment behind it that the reader travels through while
scrolling, built section by section, starting with the hero. Agreed: Draynor Village from the OSRS cache, the
hero in the Wise Old Man's study (his house in Draynor), the open tome projecting a scrying window that is the
video; night, **but very bright** (full moon, many stars, the village clearly moonlit), warm candle/tome light
inside. Asset facts: `docs/story-mode-draynor-notes.md`. This supersedes §1.4 ("no 3D book scene", "loads no
models") and §5: `ambient.js` / `StoryAmbient.tsx` stay on disk but are no longer used.

**Engine** (`projects/story-mode/page-scene/`, plain JS, entry `mount.js` → dispose):
- `mount.js` — one fixed full-viewport canvas behind the page (`.smp-scene`, `aria-hidden`, no pointer events);
  `lazyStart` + `renderSlot`, WebGL2 check, `webglcontextlost` → `data-state="fallback"` (no restart), DPR cap
  1.5 / 1.25 (phones start at 0.8 of it, no MSAA), adaptive resolution (pixel ratio steps down when frames
  average > 22 ms, back up < 13 ms; the step runs before that frame's render), resize redraws in the
  ResizeObserver callback and only calls `setSize` when the size or pixel ratio really changed (no blank
  frames), the DPR cap is re-read on every layout and on `(resolution: Ndppx)` changes (zoom, other monitor), a
  failed `createRenderer` or a context lost during the GLB load ends in `fallback`, idempotent dispose (`disposeRenderer` → `forceContextLoss`). Reduced
  motion: no loop; one frame per scroll/resize, camera cross-cuts to the nearest stop, no twinkle, frozen motes
  and flames. ACES tone mapping, exposure 1.35. Dev builds only: `.smp-scene.__smpScene` (inspection, `snap()`).
- `world.js` — loads `draynor.glb` + `scene.glb` (GLTFLoader + MeshoptDecoder). The village uses one custom
  flat-shaded shader (keeps the atlas, RGBA vertex colours, alpha test 0.2, double-sided): cool moon key + blue
  hemisphere fill outside; **inside the study box the moon is switched off** (no shadow maps: a directional
  light would shine through the walls), replaced by a dim cool ambient, a faked door moonlight cone and up to 4
  point lights (tome, window spill, two candles) that only light the interior; downward faces inside (the
  1.875 m ceiling) are darkened so the red carpet underside doesn't fill the top of the frame; blue exp² fog
  (`#2f5480`, 0.034). Props: code-built lectern (one merged mesh) at (18.30, 2.5625, −17.50), the `book` from
  scene.glb on it, open, reader side to the camera, pages emissive; a candle stand beside it and candles on the
  chest and the NE table (heights by ray cast); the Wise Old Man at (19.35, −18.05), `ry −2.3` (aisle end of
  the north corridor, three-quarters to the camera, face toward the window), right hand raised, code idle
  (breath, head, hand); he fades out when the camera comes within 1.5 m of his head. Front door leaf opened
  (`rotation.y = 1.75`). The cache's dangling legs in the tree SW of the bank (tile 3086, 3244) are collapsed
  at load (they read as a cut-off character from the road).
- `sky.js` — dome (deep blue zenith → blue horizon, tight moon glow, a visible milky band from low SSE over
  the zenith, ~50° from the moon), 6,500 stars (3,600 on phones; 1.6–4.5 px, power-law brightness, subtle
  twinkle, denser along the band and in the low sky), full moon (disc ≈ 4.5°, crisp limb, tight halo) at azimuth 215°, elevation 20°. All on the far plane, so ceilings and roofs hide them.
- `scry.js` — the scrying window as a **world object** (since the third pass, see below): a rune-lit frame
  around a 16:9 quad hanging over the tome (two gilt rules, a band of glyphs with a slow wave of light, corner
  gems, warm glow strongest at the bottom; sizes in the anchor's base px), a beam from the pages to the window's
  bottom edge and 70 motes rising along it. Additive, depth-tested (walls hide it from outside).
- `anchors.js` — world-anchored DOM (third pass): elements with `data-smp-anchor` are projected onto world quads
  every frame (CSS `matrix3d`), see "Third pass" below.
- `path.js` — keyframes (position + target, Catmull-Rom centripetal) with stops bound to sections via
  `data-smp-stop` (`hero`, `what`, `how`, `envoi`, `credits`). A stop is reached when its section's top is at
  38 % of the viewport; stop progress is eased between stops and followed by a critically damped spring
  (native scroll, no scroll-jacking). **Hero is final; every other keyframe is marked PROVISIONAL in code**:
  over the tome → in front of the door → doorstep looking S (moon right of the text column) → road → road west
  (moon right, river mouth) → market edge (stalls) → market looking NE at the study (credits). Ray-cast check of
  the path: clearance ≥ 0.24 m everywhere (the ceiling over the tome); doorway passed at x 18.5, y ≈ 4.0.

**Hero composition (second pass, superseded by the third pass below).** Camera at the north end of the rug aisle (18.35, 4.18, −19.60), vertical FOV 56°
(widened on portrait screens so the horizontal view is ≥ 64°, max 78°). Its look direction is **solved on every
resize** (`aimAt`) so the open pages land just under the video's resting rect (10 % of the viewport below it,
40–96 px, centred on it): the layout can change and the tome stays under its window. Bookcases frame the window left and
right, the Wise Old Man's head and shoulders show beside the window's lower-left corner, the warm-lit
ceiling sits behind the title. The door (and the
moon) are behind the video in this framing; the moon appears from the doorstep on.

**Layout (second pass; still the in-flow layout of the third pass)** (`StoryModePage.tsx`, `story-mode-page.css`, `StoryScene.tsx`). `.smp-hero` (min-height 100svh,
`data-smp-stop="hero"`): back link, kicker, h1, tagline, standfirst, then the figure with its caption row
("Watch · title" + "Watch on YouTube", no separator between them; phones: title and link on two lines — the link moved up from under the video, whose space now belongs to the
tome) and the player. Desktop: the window is sized `min(54rem, 100vw − 6rem, (100svh − 29rem) × 16/9)` and sits
at the bottom of the hero with 10rem left under it for the tome (window: `(100svh − 30.5rem) × 16/9`); the rune divider in the title block hides on
screens under 62rem tall. Phones: the window follows the title, full column width, 9rem under it for the tome.
The CSS arched frame stays in the markup with the same box size; when the scene is live
(`.smp-scene[data-state=live] ~ .smp-folio`) its fill, border, keystone and corner gems fade out, so the 3D
frame is the only frame (no doubled frame, no layout shift). The title block reads on a soft radial vignette.
Later sections (copy unchanged) sit in `.smp-body`. No panel behind the column (the first version's dark
vellum wash read as a box and hid the village on tablets and phones): every text line carries its own ink
halo (`--smp-ink`, stacked text-shadows 2–28 px of rgba(5,8,20,.5–.95)), and `::before` is only a wide radial
vignette (≤ 0.42 at the centre, fading to 0 across the viewport; phones a flat 0.3 with feathered ends).
The margin note has the halo only (its ink pool is gone). `.smp-page` clips horizontal overflow
(`overflow-x: clip`) so the vignette never scrolls sideways. Legibility was checked by eye over the moonlit
village at 1440, 1024 and 375 wide; the earlier worst-case contrast numbers (computed against the solid wash)
no longer apply.

**Loading.** `.smp-night` renders with the HTML: while loading it is the hero's first frame (warm maroon
ceiling, amber glow from the tome and the bookcases), so the canvas cross-fades in (0.4 s) without a colour
jump and the CSS arch hands over to the 3D frame in 0.4 s; with `data-state="fallback"` it switches to the
moonlit night (blue gradient, moon glow, two tiled layers of CSS stars, warm study glow at the bottom), which is
the no-WebGL2 / context-loss look. New transfer:
`draynor.glb` 847 KB (brotli ≈ 510 KB) + `scene.glb` 320 KB (already used by the home page, so often cached)
+ the scene chunk 30 KB (11.5 KB gzip); three / GLTFLoader / meshopt are shared chunks with the home page.

### Results (2026-12-04)

Checked in the built-in browser at 1440 × 900 and the mobile preset (375 × 812), at scroll 0, mid-way to the
door, and at every stop (`what`, `how`, `envoi`, `credits`), using the dev `snap()` to skip the spring (the
hidden pane throttles rAF). No console errors. `npm run lint` clean, `npm run build` passes (`/story-mode` SSG).
- Hero: the study reads as a place (lit bookcases both sides, the open tome on its lectern under the window,
  the Wise Old Man left, dark ceiling behind the title); the frame sits exactly on the player at scroll 0 and
  while scrolling (it is computed from the rect every frame; at most one frame of lag during fast scrolls).
- Outside: bright moonlit village (stone walls, roofs, trees, market stalls clearly readable), stars, the moon
  right of the text column at the `what` and `how` stops. Text readable everywhere over the wash.
- Weak / open: the moon is not visible in the hero itself (the door is behind the video); the ceiling is still a
  large dark maroon area above the window on 16:10; the tome's pages are bright and slightly blown; the Wise Old
  Man is seen from behind-left, mostly in silhouette; the market edge of the cut (x 0) is hidden only by fog;
  the later stops are provisional by design. Not verified: frame rate on real laptops/phones (headless pane),
  reduced motion and the no-WebGL2 fallback in a real browser setting (reasoned from code), Safari/Firefox.

### Review fixes (2026-12-04, second pass)

After a code review and a visual review (1440 × 900, 1024 × 768, 375 × 812). Re-checked in the built-in
browser at the same sizes, scroll 0 / 200–450 / every stop / max scroll; lint clean, build passes.
- Engine robustness (`mount.js`): no blank frame on resize or pixel-ratio steps; context loss during loading
  and a throwing `createRenderer` end in `fallback`; DPR changes are followed; turning reduced motion off
  re-seats the spring (no long glide); every candle flame flickers, the first two drive lights (no per-frame
  allocations); reversed-edge GLSL `smoothstep`s rewritten as `1 − smoothstep(lo, hi, x)`.
- Hero: camera (18.35, 4.18, −19.60) (lowering it, as suggested, made the ceiling *larger*: with the pages
  pinned under the video a lower camera pitches up); the downward-face darkening inside is 0.5 (was 0.72) and
  the warm interior fill is 0.16 (was 0.10), so the ceiling reads as a warm-lit ceiling, not a void; the tome
  sits clear under the frame and above the fold (10 % gap, hero padding 10rem); paper emissive 0.22. The Wise
  Old Man moved to the aisle end of the north corridor, three-quarters to the camera: his face, goggles and
  beard show beside the window's lower-left corner at 1440 and 1024. Ray-cast search: this room has no spot
  where he is both outside the video's rect and smaller than ~half the screen height.
- Motes: capped at 7 px (5 px on phones), a narrower column, and gone by 20 % of the way to the door
  (`moteAlpha`); no bokeh blobs in the phone doorway any more.
- Way out: keyframe 1 runs over the tome at x 18.2 (clear of the middle-row bookcase), keyframe 2 aims through
  the middle of the door; the Wise Old Man fades as the camera passes him. Remaining: a thin bookcase edge at
  the left edge around scroll 200–250 and the jambs while crossing the 0.8 m doorway (inherent: 0.4 m each side).
- Sky: deep blue zenith, tight moon glow, crisp lunar limb with a small halo, 6,500 brighter stars (many in the
  low sky), a milky band that crosses the sky left of the column at `how`. Moon in the right third, ~20 % from
  the top at the `what` and `how` stops (1440 and 1024) — the first review looked between the stops.
- Text over the scene: per-line ink halos + a light vignette instead of the dark column wash (see Layout).
- End of page: the last stops are spread between the last reachable stop and the real max scroll (credits is
  reached at the bottom); credits camera (11.3, 3.8, −12.1) keeps the bank corner off the right edge; level
  outdoor faces get a darker green-grey tint (the market paving no longer blows out to lavender).
- Smaller: caption row without a dangling dot (title group + link; phones: title only + link, two lines);
  poster `loading="eager"` + `fetchPriority="high"`; warm placeholder + 0.4 s cross-fade.
- Still weak / open: the Wise Old Man is large (it is a 5 × 8 m room) and not in the phone framing; the moon is
  still not in the hero (all study windows are shuttered solid models; the door is behind the video); the
  phone `what` stop has no moon (portrait framing); the placeholder video ID (`projects/index.ts`) must be
  swapped for the real Story Mode video before shipping; `StoryAmbient.tsx` and `projects/story-mode/ambient.js`
  are unused (delete them or leave them out of the commit — needs the user's OK).

### Third pass: the video lives in the house (2026-12-04)

User feedback: sky not needed in the hero; build desktop-first (mobile must only not break); lower camera, less
ceiling, more room; the content should be part of the walk, so scrolling leaves the video behind in the house.
Hero only; the later sections are still plain text over the scene (provisional) and get designed one by one.

**World-anchored video (the truth is inverted).** The window has a fixed place in the study:
`STUDY.window` = centre (18.25, 3.87, −17.35), 1.30 × 0.731 m (y 3.50–4.24, under the 4.44 ceiling), a little
behind the tome. At layout it is turned to face the hero camera head-on (parallel to its image plane), so at the
hero stop it projects to an exact rectangle. `anchors.js` (reusable): an element with
`data-smp-anchor="<name>"` (here `.smp-hero-window`: the figure with caption + player) is `position: fixed`,
top-left at the viewport origin, `transform-origin: 0 0`; its child `data-smp-anchor-quad` (`.smp-video`) is
the quad. Every frame, in the same rAF as the render and from the same `projectionMatrix · matrixWorldInverse`,
the engine writes `matrix3d(...)`: the exact projective map from element px to screen px (rows x, y, w of
viewport · P · V · M, M mapping element px onto the quad's plane; normalised so w = 1 at the origin; 8
significant digits, because the w terms are tiny). The caption above the player lies in the same plane. No
layout reads in the loop (offsets and sizes are read at layout only); the string is written only when it changes.
- Base size: `--smp-anchor-w` = the quad's projected width at the hero stop, so it is drawn 1:1 there (sharp
  text, a sane iframe layout): 632 px at 1440 × 900, 782 at 1920 × 1080, 521 at 1280 × 720.
- Where it lands at the hero stop is CSS: `--smp-anchor-x: 0.665; --smp-anchor-y: 0.4` (viewport fractions of
  the quad's centre); the camera's aim is solved for it on every layout (`aimAt`).
- Visibility (alpha → `opacity`; at 0: `visibility: hidden` + `inert`, so no clicks and out of the tab order):
  the element's corners in clip w ≥ 0.12–0.4 m (near plane / behind the camera), facing cosine 0.45–0.7
  (edge-on / back side), on-screen bounding box ≤ 50–75 % of the viewport (never fills the screen), longest
  projected edge 0.8–1.3 × the viewport width (grazing views: a huge sliver mostly off screen), and the
  camera inside the study box (`STUDY.room`, door plane z −15.1; the cheap wall test). The iframe is never
  unmounted: a playing video keeps playing in the house and is there again when scrolling back. If focus is
  inside the player when it hides (e.g. the iframe after play), it is blurred, so keys never go to a hidden player.
- The 3D frame, beam and motes use the same quad and the same alpha; the window light follows its bottom edge.
- Dev handle: `.smp-scene.__smpScene.anchorError()` = max px distance between the DOM player's corners (its
  computed matrix3d via `DOMMatrix`) and the engine's projected quad.

**Hero as a stage** (`.smp-page[data-smp-stage="on"]`, set by the engine once the scene is live and only for
`(min-width: 900px) and (min-height: 520px) and (hover: hover) and (pointer: fine)`, motion allowed, no lost
context). `.smp-hero` becomes a 210svh scroll range (native scrolling, no scroll-jacking). The title block
(`.smp-hero-title`, `data-smp-fade`: back link, kicker, h1, tagline, divider, standfirst) is sticky, left-aligned
on the left of the screen over the near bookcase with a soft radial vignette (no box), and recedes over the first
3–40 % of a viewport of scrolling (opacity + 48 px rise; inert past 60 %, hidden at the end). The caption
("Watch · title" + "Watch on YouTube") hangs over the player in the window's plane, above the rune band. The
CSS arch, keystone and gems are hidden on the stage (the 3D frame frames it); they stay in the in-flow layout.

**Composition.** Camera (18.62, 3.72, −19.72) — eye 1.16 m above the floor — vertical FOV 42° on landscape
(portrait widens it); its aim is solved per layout (window centre at 66.5 % / 40 % of the viewport: a few
degrees of pitch). The lectern is lower (top 0.77 m, was 0.95) so a window this size fits between the tome and the
1.875 m ceiling. In frame: the middle-row bookcase left (under the title), the window centre-right with the tome
and its beam under it, the rug and lectern below, the west bookcases right; the ceiling is a strip above the
window (mostly under the caption). The door is behind the window. The Wise Old Man moved to the foot of the
stairs (20.35, −16.45), `ry −1.85`: not in the first frame (no spot in this 1.5 m aisle keeps him outside the
player and at a readable size); the walk glances at him.

**The walk** (`path.js`, hero range): hero → (18.87, 3.36, −17.3) ducking under the window's lower-right corner
beside the lectern (the window grows a little, then slides up and out to the right; it is gone at ~700–900 px of
scroll at 1440 × 900) → (18.72, 3.62, −16.6) a glance left at the Wise Old Man by the stairs (upper body,
looking at us) → (18.5, 3.82, −15.75) the door → `what` stop on the doorstep (unchanged, provisional). The Wise
Old Man's near-fade is now 0.6–0.95 m.

**Fallbacks.** No JS: the static HTML is the in-flow hero (title, caption + "Watch on YouTube", facade in its
CSS arch) — checked in `out/story-mode.html`. Phones / touch / narrow (< 900 px) / short (< 520 px) / reduced
motion / no WebGL2 / context loss: no stage attribute, the in-flow layout of the second pass with the CSS arch
(no 3D frame, no beam); the scene is a backdrop with the tome low in the frame (`aimAt(pages, 0, −0.35)`).
Turning reduced motion on, a context loss or a resize under 900 px switch the stage off at once (inline styles
cleared, the iframe stays mounted).

#### Results (third pass)

Checked in the built-in browser (dev server, `snap()` to skip the spring; the pane was hidden at first, later
displayed but narrow, so the last checks are numeric):
- 1440 × 900: scroll 0 / 200 / 300 / 400 / 500 / 600 / 700 / 800 / 900 / 1000 / 1050 / 1200 / 1250 / 1400 / 1500 /
  1800 / 2000 / 2300 / 2400, then back to 0. 1920 × 1080: 0 / 250 / 500 / 700 / 800 / 900. 1280 × 720: 0 / 200 /
  400 / 550 / 650. Alignment: max error between the DOM player's corners (computed matrix3d) and the engine's
  quad **0.13 px** over all visible positions (0.0002 px at the hero stop; 0.59 px before the w terms got 8
  significant digits); the player's `getBoundingClientRect` matches the quad's bounding box within 0.54 px. Same
  rAF, same matrices: no lag by construction (the spring moves the camera, the DOM follows the camera).
- Clicked play at 1440 × 900: the youtube-nocookie iframe loads in place with focus on it; scrolled to 500 (in
  perspective, glued), 900 and 1600 (hidden + inert, iframe still mounted) and back to 0 (visible again, the
  frame of the video still showing). Whether the audio kept playing could not be confirmed in the headless pane.
- 375 × 812 (mobile preset): no stage, no horizontal overflow (scrollWidth 375), player in flow (315 × 177) in
  its CSS arch over the study backdrop.
- `npm run lint` clean; `npm run build` passes (`/story-mode` SSG).
- Weak / open: the first frame is dominated left by the near middle-row bookcase (it carries the title); the tome
  is large and bright under the window; passing the lectern the camera comes within ~0.3 m of the tome and the
  bookcase side (big soft shapes for a moment); the window grows to ~75 % of the width before it slides out (it
  never covers the whole screen); the door and the moon are hidden behind the window in the hero; the Wise Old Man
  is only met on the walk; the later stops are still provisional. Not verified: reduced motion and no-WebGL2 in a
  real browser (reasoned from code), Safari/Firefox rendering of the projective matrix3d over an iframe, frame
  rate on real hardware, the 1920 / 1280 walk screenshots past 900 px (numbers only).

#### Review fixes (third pass, 2026-12-04)

- **Sticky title was not sticky.** `.sm-section` sets `overflow: hidden`; the page only overrode `overflow-x: clip`,
  so the computed pair was hidden/hidden and `<main>` became a scroll container: the sticky title stuck to `<main>`
  and scrolled away 1:1. `.smp-page` now sets `overflow: clip` on both axes (no scroll container, still no
  sideways scroll). Checked: title top stays at 8 px and only rises by the 48 px fade translate while its opacity
  drops (1440 × 900: 0 / 100 / 200 / 300 / 600; 1920 × 1080 and 1280 × 720 likewise).
- **Dead stretch shortened.** Stage hero 300svh → 210svh; the path keyframes are spaced by the `what` stop, so
  the walk compresses with it. 1440 × 900: player gone at ~430 px, the first body text enters at the bottom at
  ~1000 px (the Wise Old Man glance and the door in between, ~0.6 viewport). 1920 × 1080: gone ~530, text ~1190.
  1280 × 720: gone ~350, text ~800.
- **Grazing views fade earlier.** The aisle (x 17.5–19.0) is fully under the window (x 17.6–18.9), so the camera
  cannot pass beside it; instead the anchor fades on the longest projected edge (0.8–1.3 × viewport width) and a
  stricter facing range (0.45–0.7). 1440 × 900: alpha 1 up to 340, 0.77 at 380, 0.41 at 400, 0 at 440, while the
  sliver is at most ~1.2 × the viewport wide (was 0.92 alpha at ~3 × wide).
- **Focus left in a hidden player.** On hide, a focused element inside the anchor is blurred: after play + scroll
  to 600 `document.activeElement` is BODY (was the IFRAME); the iframe stays mounted and shows again at 0.
- Alignment after the changes: 0.0002 px (1440), 0.0006 px (1920), 0.002 px (1280) at the hero stop. 375 × 812:
  no stage, scrollWidth 375, in-flow player 315 × 177.


### Fourth pass: the storyteller's corridor (2026-12-05)

User feedback: the first layout (the Wise Old Man large in the left foreground beside the tome) was liked more;
re-arrange the scene so he is in the first frame again; the video can be smaller. Kept from the third pass: the
world-anchored player left behind in the house, a low camera with little ceiling, minimal title text, desktop-first.

**Why another part of the room.** The rug aisle (x 17.5–19, the third pass) is too narrow: anywhere he fits there
he is either inside the player's rect or a giant cropped silhouette. Ray casts showed the north corridor (between
the middle-row bookcases, north face z −17.875, and the north wall's, z −19.5) is 1.6 m wide and ~5 m deep with a
calm end (the west bookcases and the globe). Facts and coordinates: docs/story-mode-draynor-notes.md
"Hero (as built, fourth pass)".

**Composition.** Camera at the corridor's east end, eye 1.19 m, looking west. The lectern and tome stand in the
corridor (reader side east, `STUDY.lecternFace`), the window hangs over them: 1.20 m wide, ≈ 35 % of the viewport
width (505 px at 1440 × 900, 676 at 1920 × 1080, 449 at 1280 × 720, 360 at 1024 × 768; base size = those px, so it is
drawn 1:1). The Wise Old Man stands at the east end of the middle row, left foreground: waist-up to the knees,
three-quarters to the camera, his face, goggles, beard and hat lit warm by a candle on the NE table beside the camera
(out of frame), head turned toward the window, left forearm raised beside his shoulder (a storyteller's gesture;
kept clear of the player's rect, which is drawn over the canvas). Bookcases recede on both sides, the tome and its
beam under the window. The camera now keeps a constant horizontal FOV (68.5°), so this framing holds from 4:3 to
16:9 (it used to widen on 16:9 and shrink him and the window). Title: centred over the window (`--smp-title-x` =
`--smp-anchor-x` = 0.66) on the strip of ceiling above it, under a soft local vignette; the back link moved to the
top-left corner; h1 sized `min(4.6vw, 7.4svh)`; on screens ≤ 820 px tall the window sits a little lower (anchor-y
0.535) so its caption clears the title.

**The walk** (`path.js`): a step toward the window while turning left to him (the window slides off to the right
before he could cross in front of it) → past him between the bookcase end and the east wall, facing the writing desk
on the south wall → west along the south half (stairs left, bookcases right, the rug ahead, the door glimpsed open
with the moonlit road) → the aisle's foot, turning left → the door → the `what` stop (unchanged). He no longer fades
on the path (closest pass 1.16 m to his head; the near fade is 0.3–0.55 m, only where he would meet the near
plane).

#### Results (fourth pass)

Checked in the built-in browser (dev server, `snap()`; screenshots of every step) at 1440 × 900, 1920 × 1080,
1280 × 720, plus 1024 × 768 and the mobile preset:
- First frame: Wise Old Man left (head fully in frame: hat top at 184 px of 900, 184 of 1080, 150 of 720; left edge of
  his figure at 167 / 223 / 139 px), window centre-right, tome and beam under it; title centred over the window with
  ≥ 32 px between its divider and the caption (720 tall), 58 px (900), 76 px (1080). Gap between his raised hand and
  the player's rect: 34 px (1440), 47 (1920), 29 (1280), 22 (1024). Anchor error at the hero stop 0.0003–0.003 px;
  while walking ≤ 0.26 px.
- Walk at 1440 × 900 every 60 px from 0 to 1500 and back to 0, at 1280 × 720 and 1920 × 1080 every 40 px through the
  window's exit: the Wise Old Man never overlaps the player's rect (checked per vertex in screen space at every step);
  the window is off screen at ~420–480 px of scroll (1440), ~380 (1280), ~540 (1920); the hero → `what` path keeps
  ≥ 0.36 m from every wall (the doorway jambs) and ≥ 0.42 m elsewhere (ray casts; the hero camera has an object 7 cm
  behind its right shoulder, out of view).
- 375 × 812: no stage, scrollWidth 375, player in flow (315 × 177) over the corridor backdrop with the tome under it.
- `npm run lint` clean; `npm run build` passes (`/story-mode` SSG).
- Weak / open: while turning past him the end panel of the middle-row bookcase fills the right third of the frame for
  ~100 px of scroll, and the south-half stretch is dark (stairs as a big dark mass on the left); a bright slice of the
  painting on the north wall sits at the right edge of the first frame; the player hides the corridor's far end (the
  depth reads through the receding bookcases); his raised hand is close to the window at 1024 × 768 (22 px); the
  pose is the model's joints only (no fingers). Not verified: reduced motion and no-WebGL2 in a real browser,
  Safari/Firefox, frame rate on real hardware.

**Review fixes (fresh-eyes pass, 2026-12-05).**
- The window's anchor (and the title's centre) moved from 62 % to **66 %** across: the hero camera turns ~3° further
  south, which drops the bright painting slice off the right edge of the first frame at every desktop aspect and
  balances the frame (bookcase | Wise Old Man | window | bookcase). The hand-to-player gap is unchanged (it moves with
  the turn): 32 px at 1440 × 900, 45 at 1920 × 1080, 28 at 1280 × 720, 21 at 1024 × 768; hat top at 190 / 192 / 155 /
  228 px; title divider to caption 56 / 74 / 31 / 82 px.
- The study's south wall was lit as the street (cool blue moon + sky) along the whole walk past him: its inner face lies
  exactly on the wall line (z −15.0), just outside the interior mask (z ≤ −15.04). The village shader now also counts
  surfaces within 6 cm past the mask's faces as inside while the camera is inside the study (world.js); from outside
  the wall stays moonlit.
- Re-checked per 20 px of scroll at 1440 × 900, 1280 × 720 and 1920 × 1080: he never overlaps the player (closest
  27 / 24 / 43 px), the player covers at most 15–17 % of the viewport, the window is gone at ~470 / 400 / 560 px of
  scroll; anchor error 0.0003–0.003 px at the stop, ≤ 0.31 px while walking. Played once: the iframe stays glued
  through the walk and hides (inert) after the window leaves. Mobile preset: no stage, no sideways scroll.

### Adjustments (2026-12-05, user feedback on the fourth pass)

1. **Two stripes down the middle of the page.** They were the folio's faint double gilt margin rules from the first
   (manuscript) design: `.smp-folio::before/::after`, absolute, full height, at the text column's edges (~25 % / 73 %
   of a 1440 px viewport), visible over the hero and down the whole page. Removed (both rules and the narrow-screen
   variant); `--smp-gutter` stays (the marginal notes are placed with it). Checked: no pseudo-element with a border /
   border-image remains on the page, and no element taller than 300 px carries a side border.
2. **Flickering textures.** Cause proven by rendering the same view twice with the camera moved 0.05 mm (edges do not
   move at that scale) and marking the pixels that change: whole patches of the desk's green inlay, its gold drawer
   handles and the wall maps flipped. Geometry check of the library GLB: those are **coplanar overlapping faces**,
   distance 0.0 m: decals lying exactly on the surface (desk top / inlay, drawer fronts / handles, the south wall /
   the large map at x ≈ 20.5) and **back-to-back faces** (the small treasure map at x ≈ 19.5: its face and the
   wall's face share the plane with opposite normals; with the double-sided material both draw from both sides).
   The game never depth-tests these (priority order + back-face culling). Not the cause: near/far (24-bit depth at
   near 0.04 gives ~0.01–0.04 mm resolution at 2–3 m), the 1/1024 m quantisation (OSRS models sit on a 1/128 grid,
   exact), the interior-mask boundary (after the export fix the same test shows no flipping areas on the south wall
   or anywhere else, with the mask unchanged), adaptive resolution (fixed in the tests, and it only resizes the
   whole frame). Back-face culling would fix the back-to-back pairs but removes the room's ceiling and the shelves'
   undersides (they exist only as back faces), so the fix is at export: `web-export.mjs --decal-offset 0.002`
   pushes every face that overlaps a coplanar face 2 mm off it along its own normal (back-to-back faces apart,
   decals one step above what they lie on, after that face's own push). 11,937 of 85,311 faces moved. Also the
   Wise Old Man's crown (thin double-faced points: back-to-back faces in `scene.glb`) flickered in the first frame;
   `separateCoplanar()` in world.js pushes those faces 0.5 mm apart at load. Changed pixels per 0.05 mm move (1440
   × 900), before → after: desk view 3,125 → ~380 (edge pixels), wall-maps view 2,086 → 56, hero 850 → ~350–450,
   the frame turning to him 1,296 → ~450; 41 steps along the whole path (inside and outside) checked: what remains
   are thin edges, no flipping areas. Review pass: one more fighting pair in the first ~3 % of the walk (lower
   right, the tome): the clasp's metal plates (`book__clasp__mesh_2`) lie on its leather strap (`…mesh_1`), same
   facing, separate meshes; the clasp metal now gets its own material with `polygonOffset` (−1, −2). Re-checked 61
   steps × 2 offsets over the whole path: no flipping areas left.
3. **Door handles floating.** The split box for `wom_door` covered the leaf's thickness (Y 3251.0–3251.12) but the
   two ring handles stick out to Y 3250.93 / 3251.19, so 54 handle triangles stayed in `ground` at the closed
   position. Box widened to Y 3250.92–3251.2 (checked against the source: it takes exactly those 54 triangles, nothing
   else); `wom_door` is now 264 triangles and the handles swing with the leaf. Checked from inside (doorway clear,
   the inner handle on the open leaf) and from outside (outer face of the open leaf with its handle, nothing in the
   opening).
4. **Wise Old Man in profile, stroking his beard.** `STUDY.wise.ry` 2.0 → 3.35: body ~68°, head ~82° from facing the
   camera, turned toward the window. The far (left) hand strokes the beard (the near arm would hide his face and
   beard from the hero camera; tried first): an IK solved once at load (`beardStroke`, deterministic coordinate
   descent from a known solution) for 6 points from under the mouth down to the beard's tip, targets in the neck's
   frame so the hand follows the head; the hand stays 1.4–4 mm off the beard surface, no hand or forearm edge passes
   through the head (ray checks per key). Loop 6.5 s: down the beard in 3.9 s, back up in 2.6 s (smoothstep ends: no
   jump at the loop point), the chin lifts and the head tilts a little with it, breathing on the torso, a slow small
   gaze drift; reduced motion: time stands still → the static pose (hand under the mouth). First frame: hat top at 199
   / 164 / 206 px (1440 × 900 / 1280 × 720 / 1920 × 1080), his left edge at 256 / 222 / 339 px; gap between his
   figure's right-most point and the player's rect 65 / 59 / 92 px (46 at 1024 × 768), and over the walk (every 20 px
   of scroll while the player shows) never inside the player's rect (min gap 67 / 58 / 90 px). On the walk past him
   he reads as a man watching the window with his hand at his beard. Robe 5.4 cm clear of the bookcase.

Remaining / not verified: the stroke is joint rotation only (OSRS-style rigid parts, no fingers); his face is lit
from the candle in front of him, the near arm is in shade; the 2 mm decal offset could in theory still fight at
40 m+ distance (no such views on the path); draynor.glb grew by 106 KB raw / 47 KB brotli; frame rate on real
hardware and other browsers still not checked.

### 'What' stop: the street outside, with residents (2026-12-05)

The user chose the street right outside the Wise Old Man's house: moon and stars in view for the first time, two
or three Draynor residents standing in the street, the text beside them like a caption, a slow drift along the
street while it scrolls, then a turn west to the market. Facts and numbers: docs/story-mode-draynor-notes.md
"'what' stop (as built)".

- **Residents** (`public/projects/story-mode/residents.glb`, 115 KB / 21 KB brotli, made by the video-studio
  pipeline `scripts/osrs/web-npc.mjs`): Ned, Aggie and Martin the Master Gardener (Miss Schism could not stand: her
  game model sits on a stool). `projects/story-mode/page-scene/residents.js` loads it after the study (lazily; it
  is only seen outside), stands them on the market paving at the street's mouth (ray-cast feet), Ned and Aggie
  talking, Martin a step apart by the stall. The game's idle loop with per-character offsets plus a 26 s
  "conversation" of gestures (nod, laugh, shrug, think) crossfaded from the clock; reduced motion = a still pose.
- **Overhead chat** (desktop stage only): a yellow game-style line above whoever is "speaking" (four neutral lines
  of our own, ~4.5 s each, fading in and out; in the canvas, so aria-hidden). Kept: it is small and slow; easy to
  drop (`SCRIPT.lines`) if the user finds it cluttered.
- **Light**: a cool moon key and a north-east fill (three DirectionalLights, created with the light rig so programs
  never recompile) that are 0 while the camera is in the study and rise as it passes the doorway (they would light
  the Wise Old Man through the walls); plus the shared hemisphere.
- **Camera**: through the door the sky opens with the moon in the middle; the stop is a step to the left on the
  grass strip looking WSW (moon top-left over the trees, residents right of centre, the free sky and trees left for
  the text). `ease` on a stop (path.js) lets the camera leave it with speed instead of resting (Hermite slope 0.5),
  two drift keys walk it ~1 m west along the street while the text scrolls, a turn key swings it west to the
  market. The house walk keeps its keys and timing (still 6 key intervals from hero to 'what'). 'how', 'envoi' and
  'credits' stay provisional, moved to keep ≥ 1.5 m from the residents ('how' now looks west over the market).
- **Text**: the passage is cut to the heading, the statement "The story is the most important part of the journey."
  (now a display-face lead, no longer a margin note) and one paragraph of two sentences. On the stage it is a
  caption column on the left (9 vw from the edge, `min(28rem, 33vw)`), ink-halo text over a soft local shade; 62 svh
  of room before it and 58 svh after (the drift and the turn). The standfirst "Quests were always stories. Story
  Mode lets you hear them." is kept: on the stage it gets its own beat as the camera steps out of the door and is
  off screen when the 'what' heading arrives. In flow (phones, reduced motion, no WebGL) it is a normal passage.

Checked: lint + build pass. Placement and clearances offline (software renders of the GLB geometry with the posed
residents from the site's three, every 0.1 s of the 26 s loop: no environment triangle inside any character's swept
box, characters >= 0.49 m apart, feet ~2 cm into the paving as in the game; camera path >= 1.57 m from the residents,
doorway passage x 18.50-18.67). In the browser (dev, screenshots): 1440 x 900 at the 'what' arrival (moon top-left,
column left at 9-40 %, residents right of centre, lit and readable), mid-drift (chat line "Good for the cabbages,
too." over Martin), the turn (residents large on the left as 'How it works' rises: the chat is now limited to the
'what' range so it no longer sits over that text); 1920 x 1080 the same composition; 390 px: no stage, a plain
passage, no sideways scroll; console without errors. Not checked: frame rate on real hardware; the chat cut-off was
changed after the turn screenshot (logic only, not re-shot).

**Review fixes (2026-12-05).**
- *The turn put the residents behind 'How it works'* (a centred column rising exactly as the camera turned). The
  turn now looks past them to the north-west (turn key az 292°, 'how' az 310°: the stall, the fence, Aggie's house),
  the second drift key already starts it (az 252°), and the room after the 'what' text grew 58 → 95 svh, so the
  residents leave the frame on the left before the 'how' column reaches them. Checked by projecting their boxes
  against the column every ~70 px of scroll (1440 x 900 and 1920 x 1080): no overlap left (one conservative
  bounding-box corner of Martin's boots touching the heading's top edge for one sample, not visible).
- *Residents low in the frame, empty sky above*: the stop's eye came down 3.95 → 3.82 (1.26 m over the grass, the
  walk's own eye height; the door key is 3.82 too) and the look target 4.37 → 4.2. Feet at 88 % of the height at
  1440 x 900 (was ~94 %) and 92 % at 1920 x 1080 (was ~96 %, nearly the edge); the moon keeps its place (centre y
  111 / 900, 87 / 1080). A lower target alone would have pushed the moon off the top at 16:9.
- *Standfirst and 'what' heading on screen together* (scroll ~1720–2070 at 1440): not changed. They are ~560 px
  apart, the standfirst is off screen when the stop is reached, and more room before 'what' would move the door
  exit later relative to the standfirst, so the standfirst would pass over the house interior instead of the sky.
- *Pale flat wall face beside the door* (the bank's north-west corner, x ~18.1–18.5, z −11): not from this work. It
  is an untextured face of `ground` with the game's own beige vertex colour (~0.3, 0.29, 0.2), which the village
  shader's blue moon/sky light turns pale blue-white. Left as is; compare with the game in the asset step.
- Code: the residents are compiled with `renderer.compileAsync(group, camera, scene)` before they are added (no
  frame hitch if they arrive during the hero), leftover GLB nodes free their geometry, the chat line sits 0.08 m
  lower (0.12 m over the head). The residents still load right after the study on every device (118 KB; the in-flow
  backdrop reaches the street too).

### 'Desk' stop: the line in ink on a parchment (2026-12-05)

New direction from the user: the sections are redone so the text is part of the place, not an overlay; characters
stay as they are. Second stop = "the table that is under the stairs on the south wall": the writing desk east of
the stair top (the only table on that wall; measured in docs/story-mode-draynor-notes.md, "'Desk' stop"). The
standfirst "Quests were always stories. Story Mode lets you hear them." moved off the overlay column onto a
parchment lying on the desk's green inlay, with an inkpot and quill and a candle beside it.

- **Text = real page text** (`.smp-desk-line` in `StoryModePage.tsx`, between the hero and `.smp-body`), pinned to
  the parchment with the video's anchor mechanism: anchors.js now takes a reading direction (`right`) for a quad
  lying on a surface (normal = up; its top edge is the far edge) and a per-anchor `facing` range ([0.22, 0.42]: the
  page is seen from above at ~45°). Base width = the page's projected width at the stop (~600 px at 1440 x 900), so
  the ink is drawn ~1:1 there. Font: the page's book italic (Palatino Linotype / Book Antiqua stack) with Cinzel
  initials in red ink; no new font files. Ink #2a170a on the parchment, no halo, no panel.
- **Writing**: each word is wiped in left to right by a CSS transition (`--d` delay, `--t` time from its length,
  chunks "Quests were / always stories." — beat — "Story Mode / lets you / hear them."); the scene sets
  `data-smp-ink="on"` when the camera is within 0.12 of the stop and the page is visible, and clears it only when
  the camera is back near the hero. The second sentence warms (ink #4a220b, faint amber text-shadow) as it lands
  (~5.9 s after arrival). Reduced motion / no stage: the line is simply there (in flow: the old standfirst style).
- **Scroll**: stop elements may carry `data-smp-hold` (viewport heights of rest at the stop; path.js scroll map).
  On the stage the hero is 150 svh (was 210), the desk section 140 svh with hold 0.45; the 'what' passage keeps its
  62 / 95 svh. The rune divider that followed the old standfirst is hidden on the stage.
- **Camera**: one new stop key and one in-between key after it (the gaze lifts over the orrery to the stair top
  before turning west, so leaving is not a whip pan); the hero, the walk keys round the Wise Old Man and every key
  from the south half on are unchanged.
- **Props** (world.js `buildDeskProps`): parchment = a 16 x 2 plane with curled short edges and a canvas texture
  (deterministic fibres, stains, deckled alpha edge, brighter toward the candle), unlit (`toneMapped: false`) so the
  ink's contrast never changes; lifted 4 mm over the inlay. Inkpot, quill (standing in it, leaning away from the
  reader) and a candle on a brass dish at the back corner (its flame flickers with the others; no light slot: the
  chest candle in front of the desk already lights the desktop).

Results: see the notes file for the measurements and keys. Checked in the browser at 1440 x 900 (hero first frame
unchanged: same camera position/quaternion, same screenshot; approach with the blank page; mid-writing; written;
leaving: the text stays glued to the page and slides off the bottom-left with it; the 'what' stop with the
residents unchanged), 1920 x 1080 at the desk, 390 px (no stage, the line in flow). Ray casts from every sampled
camera position along the path to 15 points on the page: nothing in front of it while the DOM text is visible.
Lint and build pass. Not checked: frame rate on real hardware; the reduced-motion desktop case only by reading the
CSS (the stage turns off, as for the other stops).

Review fixes (same day): the parchment no longer reads like a pasted-in card: still unlit (fixed ink contrast) but
dimmed to 0.78 of its texture and breathing ±0.035 with the desk candle, a little darker toward the near edge. The
line is bigger and centred on the sheet (font 0.064 x width, was 0.06; top padding 0.10, was 0.03; it now spans
~85% of the sheet, two lines, no wrap). The stop camera moved 5-7 cm east (p x 24.08, t x 24.12): candle and quill
in, the orrery mostly out. The desk anchor is `passive` (anchors.js): hidden by opacity / pointer-events only, so
screen readers keep the line at every scroll position (it was inert away from the desk). The second sentence's
warm glow is a touch stronger (0.5 em at 0.75). The reduced-motion CSS for the stage is kept as a guard (commented).

### 'Map' stop: glowing ink on the game's treasure map (2026-12-05)

The user's words: text "With Story Mode quests stop being in your way and become the way itself.", place "map on the
wall beside the doors". A first build hung a newly drawn map of Draynor there with the sentence along a curved route;
rejected ("do not create a new map, reuse original assets in this scene") and removed (its texture, sheet, pins,
light constants and `map-route.js`). Approved design, "option 2": the sentence glows on the game's own small treasure
map by the door in the scrying window's amber magic, in two lines placed round its drawings (compass star, skull,
dashed route), and the map's own dashed route lights up dash by dash as the second line lands.

- **Text**: real page text, once on the page (the 'what' paragraph no longer repeats the sentence), pinned to the
  sheet's free right half (anchor `map-page`); the desk's ink wipe and pace, glowing amber instead of brown ink,
  each word hot and pale at first, settling to an ember glow. Off the stage it is a second standfirst line.
- **Route**: 3D (`map-glow.js`), exactly on the game's five dashes, so it can never slide off the drawing.
- **Camera**: walk west along the south half past the stair foot, stop in front of the map (door casing and the
  moonlit doorway at the right edge), rest while it writes, a sideways step west turning to the door, out to 'what'.
- Measurements, keys, timings and checks: docs/story-mode-draynor-notes.md "'Map' stop".

Results: checked at 1440 x 900 (hero and desk unchanged; approach with the blank map and the doorway; mid-writing;
both lines written with the route glowing; the step to the door; the 'what' stop with its residents unchanged),
1920 x 1080 at the map, 390 px (no stage: the in-flow line). Capitals ≈ 20 px at 1440 x 900 (x-height ≈ 14 px,
Cinzel "W" ≈ 32 px), ≈ 27 px at 1920 x 1080; contrast of the lettering against the lit sheet ≈ 6:1. Lint and build
pass. Not checked: frame rate on real hardware; how the `screen` blend looks on every GPU / browser.

Review fixes (2026-12-05): the lettering's light on the sheet down to a third (x 0.25: at x 0.9 the sheet turned
orange-tan and the text lost contrast); the route's glow calmer (hold 0.38, core x 0.6) and its halos ending at each
dash so they no longer pile up where dashes meet; the map stop 7 cm closer (0.88 m from the wall: capitals 22 px
nominal, 19-21.6 px on screen at 1440 x 900, the doorway still at the right edge); the walk past the stair foot
mid-aisle and the gaze before it turned a little right; the dev camera override restores the FOV when cleared.

### 'What' stop, second version: the residents scene (2026-12-05)

The user's direction: "NPCs you've known for a hundred years suddenly become characters with their own
personalities", said by Aggie and on screen as sparkling magic text like the home section's ("NPCs suddenly become
characters with their own personalities!"); some residents on the bench; all three in one shot; short voice clips
heard even from far, with a mute that persists; no name labels. Late adjustments: "characters should stand closer to
save space for other sections on the market"; "how it works is out of scope of this scene".

- **Staging**: one compact group at the street bench right outside the study. Ned sits on the bench (new seated clips
  from the game's garden-bench sit loop, re-exported into `residents.glb`), Aggie stands at its west end and does
  the magic (raises her hand, sparks stream from it, she cackles), Martin stands behind its east end (shrugs, nods).
  Market square, stalls and the road to it stay free.
- **Heading**: the old "What Story Mode is" h2, lead and paragraph are gone. The section's one h2 is the sentence,
  pinned in the sky over the group (anchor `what-spell`, facing the stop's camera, world-anchored), in the home
  title's gold gradient; the words ignite in reading order with 3D sparks (`spell.js`), then a slow sheen. No plate.
- **Conversation**: three new lines (`lines.js`), one at a time as yellow overhead chat, each with its speaker's
  gesture, looping with pauses; the lines are also real text (a list, visually hidden on the stage).
- **Sound**: `public/projects/story-mode/voices/<aggie|ned|martin>.mp3` (or .m4a / .ogg), not recorded yet; the
  page lists only files that exist (no requests, no 404s); lines last as long as their clips; volume by the
  camera's progress and distance, stereo pan by screen position; unlock on the first click / key press; toggle in
  the bottom-right corner (persists in localStorage `smp-sound`), shown from the map stop on and only when clips
  exist; in flow only after pressing it.
- **Camera**: the 'what' stop moved to the grass strip right outside the door (0.5 m from the wall, low eye, the
  moon whole at 16:9 too), two drift keys, the old turn. The section is taller (230 svh) so 'How it works' only
  rises after the turn has taken the residents out of frame.
- **Fallback**: the heading in flow, then the three lines as quotes with the speakers' names.
- Numbers, keys and checks: docs/story-mode-draynor-notes.md "'what' stop: the residents scene".

Results: checked at 1440 x 900 (map stop unchanged; the door exit with the group and the moon; arrival with Aggie's
hand up and the spark stream; the lit sentence with a chat line; mid-drift; the turn; the market after the turn with
'How it works' still below the fold), 1920 x 1080 at the stop, 375 px mobile (in-flow fallback). Sound tested with
three temporary tone files (removed afterwards): line timing follows the clips, nothing plays before a gesture, the
unlock click on the toggle keeps sound on, mute persists across a reload. Lint and build pass. Not checked: frame
rate and real audio output on hardware; the real voice clips.

Review fixes (2026-12-05): the stop and its drift turned ≈ 10° left toward the study (the market stalls now take the
right ≈ 20 % of the arrival frame instead of 40 %; turning further would fill the left with the study's wall), the
spell moved with it; the first conversation cycle waits for Aggie's spell and opens with her theme line as her
conjuring cackle ends (no double laugh); overhead lines fade when their speaker leaves the frame; a denser calm
shimmer (glints twinkle more often, 120 motes instead of 46); a quicker hand raise; a readable sound hint (0.8 rem);
the AudioContext is suspended when the page is left. Rechecked at 1440 x 900; lint and build pass.

Real video and a third creator (2026-12-13): the video is now `rWru5VSaTCw`, its `title` the upload's own ("OSRS,
but every NPC talks | Story Mode (Natural Speech + ElevenLabs)"). `video.poster` is the upload's YouTube thumbnail
(maxresdefault, 1280 × 720), saved as `public/projects/story-mode/video-poster.jpg` so nothing is fetched from
YouTube before play; it is shown unfiltered (no dimming, no vignette). LouisGameDev (Contributor / developer, links
to Twitch) joins the credits: in `creators.json` for the home band and in `CREDITS` for the page. He has no character
in the scene, so on the stage he gets a centred row under the pair, the name in the same lettering, then
"role · links" on one line. The sign keeps its quad's height (`min-height: 0`) and taller lettering grows upward,
so its foot stays on the frame's foot. Checked at 1440 x 900, 812 x 375 and 375 x 812; lint and build pass.
