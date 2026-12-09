# Story Mode page: Draynor scene facts (hero = the Wise Old Man's study)

Written 2026-12-04, from the game geometry (top-down / side / perspective rasterisations of the cut, made by node
scripts; nothing guessed from the wiki). Asset: `public/projects/story-mode/draynor.glb`.

## File

| | |
|---|---|
| Source | `C:\Blender\library\environment\draynor_village\draynor_village.glb` (tiles 3070,3236 .. 3104,3266, 35 x 31, game cache rev 242), re-exported 2026-12-04 with `--levels` |
| Web file | `draynor.glb`: **953 KB** on disk (975,368 bytes; gzip 613 KB, brotli 557 KB), **87,724 triangles, 3 draw calls**, one material, one 720 x 576 PNG atlas (241 KB of the file); re-exported 2026-12-05 with the door handles in `wom_door` and `--decal-offset 0.002` (coplanar faces pushed 2 mm apart: no z-fighting) |
| Encoding | KHR_mesh_quantization + EXT_meshopt_compression (both *required*): `loader.setMeshoptDecoder(MeshoptDecoder)` from `three/addons/libs/meshopt_decoder.module.js`, as for `scene.glb` |
| Checked | parsed back with three 0.169 GLTFLoader + MeshoptDecoder in node; decoded geometry rasterised and compared with the source |

Nodes (hide/animate these, never the `__mesh` children, which carry the dequantisation):
- `draynor` (root; `userData`: `origin_tile`, tile formula, groups)
  - `ground` -> `ground__mesh`: game plane 0 (terrain, ground floors, furniture), 67,195 triangles
  - `upper` -> `upper__mesh`: planes 1-3 (upper floors, roofs; the plane-1 floor slab is also the ceiling of the room below), 20,319 triangles
  - `wom_door` -> `wom_door__mesh`: the Wise Old Man's front door leaf with its two ring handles (54 triangles,
    X 3088.79-3088.82, Y 3250.93-3251.19, y 3.66-3.86: they stick out past the leaf's faces), 264 triangles; the
    node sits on the hinge

Material (from GLTFLoader): MeshStandardMaterial, `map` = atlas, `vertexColors` (RGBA, alpha used), `flatShading`
(no normals, faceted OSRS look), `alphaTest` 0.2, double-sided, metalness 0, roughness 1. Textured faces have white
vertex colour, untextured faces sample a white atlas cell. Vertex colours are the exporter's values (they already contain
OSRS's baked shading): keep lighting soft-ish, as with `scene.glb`. Atlas has 8 px wrapped borders, so mipmaps are fine.

## Coordinates

- 1 unit = 1 tile = 1 m. y up. x = east, **-z = north**. Origin = SW corner of tile (3070, 3236) at height 0.
- Float world-tile point (X, Y) (integer = a tile's SW corner) -> GLB `(X - 3070, h, -(Y - 3236))`.
  Tile centre (X, Y) -> `(X - 3069.5, h, -(Y - 3235.5))`.
- Heights are absolute (y), not above ground: the study floor is y 2.5625, the road 2.44-2.47, the market 2.19.
  Use a downward ray cast on `ground` for anything standing outside.
- Compass for lights: azimuth 0 = north = -z, 90 = east = +x.

## The Wise Old Man's house (verified)

Two-storey stone house, gable roof with the ridge running east-west (top ~8.2), chimney on the south slope.
Positions in float world tiles; GLB in brackets.

| What | Where |
|---|---|
| Ground-floor room (one room) | X 3087.0-3095.0, Y 3251.0-3256.0 (x 17..25, z -20..-15), inner tiles 3087..3094 x 3251..3255 |
| Floor / ceiling | y 2.5625 / **y 4.4375 (1.875 m clear)**; the ceiling is the underside of the upstairs carpet (dark red) |
| Front door | south wall, tile (3088, 3251), faces south onto the grass strip and the road. Opening X 3088.094-3088.898 (0.8 m), sill y 2.617, lintel underside y 4.352 (1.735 m opening) |
| Door leaf (`wom_door`) | closed in the game. Hinge on the west post at (3088.11, 3251.06) [GLB 18.11, 2.617, -15.06]. `rotation.y = +1.75` (100 deg) opens it **inward** (leaf ends along the west jamb, clear of an aisle camera at x 18.5); negative angles swing it outward |
| Windows | all are **shuttered solid models, no see-through openings**. Ground floor: north wall at X 3091 and 3093, west wall at Y 3253, east wall at Y 3252. Upstairs: north X 3089 + 3092, south X 3089-3090 + 3092, west Y 3253, east Y 3253. The open door is the only way to see outside |
| Bookcases | west wall X 3087.1-3087.5 at Y 3252-3254; north wall Y ~3255.5-3256 at X 3089-3091; east wall X 3094 at Y 3253-3254; a freestanding **middle row** X 3089.0-3093.0, Y 3253.0-3254.0 (splits the room into a south and a north half) |
| Staircase | along the south wall, Y 3251, rising from X 3090 (bottom) eastwards to X ~3093 (top, newel post at ~3092.9); stairwell hole in the ceiling above X 3090-3092, Y 3251 |
| Other furniture | globe NW corner (3087, 3255); rug X 3087.6-3089.2, Y 3251.3-3254.6; table with papers NE (3092-3093.6, 3254-3255.6); chest (3094, 3252), top y 3.0; papers on the floor (3091, 3252), (3092, 3252); pot (3094, 3255) |
| Free floor | **aisle** X 3087.5-3089.0 x Y 3251.1-3255.5 (on the rug, between the west bookcases and the middle row); **north corridor** X 3088-3092 x Y 3254.0-3255.5; small pockets at (3089, 3252) and (3093, 3252-3253) |
| Upstairs (plane 1) | one room over the whole footprint, telescope by the south wall; not needed for the hero |

Debug renders (scratch, may be gone): `C:\Users\pawel\AppData\Local\Temp\claude\s\913064557147\scratchpad\`
`top_floor.png` (floor plan), `wom_l1.png` (upstairs), `s_section.png` / `n_section.png` (room sections),
`p2.png` (aisle view, door open), `pA4.png` (hero with placeholder lectern / window / Wise Old Man),
`out3.png` (house from the market), `moon2.png` (moon from the road).

Other places in the cut: the bank (big grey roof) X 3088-3097, Y 3240-3247, its north wall faces the road; Aggie's
house X 3083-3088, Y 3256-3261 (north-west of the study, across a 1-tile alley); a house X 3096-3101, Y 3257-3262;
market square X 3075-3087, Y 3244-3256 with four stalls (3079-3081 x 3252.4-3253.8, 3083-3084.7 x 3249.5-3251.8,
3075.5-3077 x 3247.8-3249.8, 3079-3080.8 x 3245.4-3246.8) and benches (3084-3086 at Y 3245.5 and 3253.5); the road
runs east-west at Y ~3247-3249 south of the study and widens into the market; water (river mouth) in the SW corner.

## Roof / upper floors

Solved by the game's own structure: the room has a real ceiling (the plane-1 floor slab, in `upper`), so **an
interior camera below y ~4.35 never sees or clips the upper floor or roof**, and nothing has to be hidden for the hero
or for the walk out through the door (the doorway is lower than the ceiling). `upper` is a separate node for the
cases where hiding it helps (a camera rising through a ceiling, a cut-away, saving draw time): hiding it removes the
ceiling too, so only hide it when the camera is above ~4.45 or outside looking down. Inside, the stairwell hole
shows the upstairs room, as in the game.

## Hero (as built, fourth pass 2026-12-05; Wise Old Man re-posed in the adjustments round)

The storyteller layout: the **north corridor seen from its east end, looking west**. Measured by ray casts on
`ground` (finer than the table above): the middle-row bookcases span x 19.1–22.92 and z −17.15…−17.875 (so the
corridor between their north face and the north-wall bookcases, z −19.5, is 1.6 m wide and ~5 m deep); the east
wall's bookcases face x ≈ 24.55; floor papers (5–7 cm) at x 23.12–23.4, z −17.95…−18.15; a writing desk with an
orrery on the south wall at x ≈ 23–24.8.

| | GLB | note |
|---|---|---|
| Camera (hero stop) | (24.25, 3.75, −19.25) | eye 1.19 m; constant horizontal FOV 68.5° (vertical 46.5° at 16:10, 42.2° at 16:9, 54.8° at 4:3); aim solved so the window centre lands at 66 % / 50 % of the viewport (66 %, not 62 %: keeps the north-wall painting out of the right edge) (53.5 % on screens ≤ 820 px tall) |
| Lectern + tome | (21.88, 2.5625, −18.9), reader side east (`STUDY.lecternFace` (1, 0, 0), `rotation.y −π/2`) | top 0.77 m, as before |
| Scrying window | centre (21.76, 3.88, −18.9), 1.20 × 0.675 m (y 3.54–4.22) | turned to face the hero camera; ≈ 35 % of the viewport width at every desktop aspect |
| Wise Old Man | (22.8, 2.5625, −18.27), `rotation.y 3.35` (2026-12-05; was 2.0) | at the east end of the middle row, in near-profile turned toward the window (body ~68°, head ~82° from facing the camera; `neck (0.05, 0.25, 0.04)`), watching the video; his far (left) hand strokes his beard: IK in world.js (`BEARD`, `beardStroke`) solves shoulder_L / elbow_L for 6 points from under the mouth to the beard's tip, hand ~1.5–4 mm off the beard surface, no edge of the hand or forearm through the head; 6.5 s loop (down 3.9 s, up 2.6 s, smoothstep ends), chin lifts a little as the hand goes down, breathing; right arm hangs relaxed; robe 5.4 cm clear of the bookcase's north face (per vertex) |
| Candles | NE table (23.4, −19.25) beside the camera, out of frame (lights his face), chest (24.45, −16.45), iron stand in the aisle (17.72, −17.15) | the first two drive light slots |

Walk: hero → (23.85, 3.74, −19.0) a step toward the window while turning left to him (the window slides off to the
right *before* he could pass in front of it: the DOM player is drawn over the canvas) → (24.05, 3.72, −17.5) past
him (≥ 1.1 m from his head, so he never fades; near fade now 0.3–0.55 m) between the bookcase end and the east wall,
facing the desk → (22.7, 3.72, −16.5) west along the south half (stairs left, bookcases right, the rug and the aisle
ahead) → (19.05, 3.76, −16.45) the aisle's foot, turning to the door → (18.5, 3.82, −15.75) the door → `what`.
See docs/story-mode-page-plan.md "Fourth pass".

## 'Desk' stop (as built, 2026-12-05)

The second stop: "the table under the stairs on the south wall". The staircase rises west → east along the south
wall from x 20.1 (floor) to x 22.3 (top step 1.69 m, solid blocks: there is no space under it; the stairwell hole
above x 20.2-21.0); the only table on that wall is the writing desk just east of the stair top, which reads as
"under the stairs" from the room. Measured by down/up ray casts on the GLB (2 cm steps):

| What | GLB |
|---|---|
| Desk top (wood) | **y 3.3438** (0.781 m over the floor), x 23.2-24.8, z -16.01 (front edge) … -15.35; open floor x 22.3-23.2 between it and the stair top |
| Hutch / back board | z -15.05 … -15.3, top y 3.81 (1.25 m); end posts at x 23.2 and 24.8 (≈1.0 m) |
| Green leather inlay | 2 mm proud of the wood (y 3.3457), x 23.73-24.39, z -15.93 … -15.43 (0.66 x 0.50 m) |
| Orrery | west end of the desk, x 23.37-23.73, z -15.45 … -15.85, top y 3.754 (1.19 m) |
| Drawers | pedestal under the west half; the chest (top 0.53 m, candle on it) stands in front of the east end, x 24.2-24.8, z -16.1 … -16.55 |
| Clearance | ceiling 1.875 m over the desk (y 4.4375) |

Props (world.js `STUDY.desk`, `buildDeskProps`):

| Prop | GLB | note |
|---|---|---|
| Parchment | centre (24.065, 3.3497, -15.69), **0.56 x 0.38 m**, yaw -0.06 rad | on the inlay, 4 mm above it (no z-fighting), 4 cm east of the orrery; short edges curl up 6 mm; read from the north: text runs west (`right` = (-1, 0, 0) turned by the yaw), top edge = far (south) edge |
| Inkpot + quill | (24.48, 3.3438, -15.66) | quill leans south (up the frame), clear of the page |
| Candle on a brass dish | (24.65, 3.3438, -15.45) | back-east corner; flame only (no light slot) |

DOM anchor `desk-page`: the parchment's quad, normal up, facing range [0.22, 0.42], `passive` (plain text: hidden
by opacity 0 + pointer-events none only, never inert / visibility hidden, so screen readers keep it at every scroll
position); base width at the stop 605 px at 1440 x 900; font 0.064 x that, padding (top, right, left) 0.10 / 0.03 /
0.07 x width, second sentence indented 0.4 em. At 1440 x 900 the two lines span 85% of the sheet's width (element
px 42-558 of 605) and sit on the sheet's optical centre in perspective (screen y 510-660 on a sheet spanning
400-773); screen x 507-1029, word boxes ≈ 52-57 px tall.
Parchment light (review fix): still unlit (`toneMapped: false`, fixed ink contrast) but multiplied by
`PARCHMENT_LIGHT` 0.78 (linear) ± `PARCHMENT_FLICKER` 0.035 with the desk candle's flame (mount.js), and the
texture darkens a little toward the near (north) edge.

Camera keys (path.js), in order: hero → (23.85, 3.74, -19.0) → (24.05, 3.72, -17.5) →

| Key | p | t | note |
|---|---|---|---|
| **desk** (stop, rest `data-smp-hold="0.45"`) | 24.08, 4.12, -16.32 | 24.12, 3.38, -15.58 | eye 1.56 m, ~45° down, 1.0 m from the page; 0.32 m under the ceiling; page centre, candle and quill upper left, only a slice of the orrery at the right edge, hutch drawers on top (moved 5-7 cm east in review: was p x 24.03, t x 24.05) |
| desk-out | 23.55, 3.95, -16.4 | 21.9, 3.55, -15.75 | the gaze lifts over the orrery to the stair top; the page slides off the bottom-left (DOM fades by depth) |

→ then unchanged: (22.7, 3.72, -16.5) the south half → (19.05, 3.76, -16.45) → door → 'what'. Stop order: hero,
desk, what, how, envoi, credits. (Keys after desk-out, stop order and scrolls since changed: see "'Map' stop".) Scrolls at 1440 x 900 (measured on the camera): desk arrival 1016 (rest until 1421; the line is fully written
~6 s after arrival), page text gone by 1725, in front of the open door 2450, through the doorway (z -15.1) ≈ 2540,
'what' arrival 2862 (= its stop top 3204 - 0.38 vh).
Checked by ray casts from the camera to 15 points on the page every 25 px of scroll (500-1800, after the east
shift): no geometry in front of the page while its DOM text is visible; the Wise Old Man stays well clear (no fade).

## 'Map' stop (as built, 2026-12-05)

The third stop: "the map on the wall beside the doors", the game's OWN treasure map (a newly drawn map was rejected:
reuse the scene's assets). Measured from the GLB's triangles in the browser (positions with the node transforms;
the sheet and its drawings are untextured, vertex colours only):

| What | GLB |
|---|---|
| Sheet | dark brown (vertex colour ≈ 0.27-0.36), **x 19.234-19.836, y 3.750-4.242** (0.60 x 0.49 m), between the door casing (x ≤ 19.125, 12.5 cm proud) and the stair foot. Five vertical panels: middle flat x 19.461-19.609 at z -15.004; the two beside it slant to z -15.031 at x 19.31 / 19.75; the outer two curl out to z -15.117 at the edges |
| Compass star | centre (19.672, 4.109), x 19.609-19.727, y 4.047-4.172 (top left on screen: screen left = east) |
| Skull and crossbones | x 19.633-19.766, y 3.781-3.937 (bottom left; lighter brown 0.44) |
| Dashed route | five dashes (2 triangles each, dark 0.15, z -15.008 / -15.016, each tilted up to 8 mm across its 1.7 cm width), zig-zagging down x 19.531-19.625, y 3.766-4.063; corners in `STUDY.map.dashes` |
| Cracks | a long thin one x 19.40-19.52 over the full height, a small one x 19.336-19.44, y 3.83-3.95 (right half) |

Free areas: the top band right of the compass (y > 4.07 reaches west to x 19.60, above the route's top) and the right
half beside the route (x 19.33-19.52). The curled outer panels are avoided (they stand up to 11 cm in front of the
text plane and would cover DOM text from oblique views).

- **Text** (DOM, anchor `map-page`, `passive`): quad centre (19.47, 4.0025, -15.0115), 0.28 x 0.465 m (x 19.33-19.61,
  y 3.77-4.235), normal (0.117, 0, -0.993) = a plane fitted to the two panels it lies on (≤ ~8 mm off the folded
  sheet). Base width at the stop 329 px at 1440 x 900 (was 303 before the review's closer stop). Book italic (Palatino) 500 at 0.098 x
  width (32.2 px at 1440 x 900; capitals 22 px nominal, 19-21.6 px on screen after the upward look's foreshortening), line-height 1.16, Cinzel initial "W" (1.22 em). Line 1 "With Story
  Mode quests / stop being in your way" at left 3.5 % / top 1.5 % of the quad (starts just west of the compass, x
  19.60, y 4.23-4.16); line 2 "and become / the way itself." at left 34 % / top 44 % (just west of the route, x 19.515,
  y 4.03-3.97, over the long crack). Colour #ffc77e with a three-step amber text-shadow (0.04 / 0.22 / 0.7 em),
  `mix-blend-mode: screen` over the canvas (adds light like the scrying window's additive frame); each word comes in
  hot (#fff4dc, stronger glow) and settles over 1.4 s (`smp-ember`), after the desk's clip-path ink wipe.
- **Route glow** (3D, `map-glow.js`, 1 draw call, additive, depth-tested, no depth write): per dash a flat quad
  round the game's corners plus a 1.4 cm halo margin, 1.5 mm in front of the dash's most proud corner (a quad on the
  corners themselves dipped behind the tilted dash and let dark slivers through); the shader takes the signed
  distance to the game's own quadrilateral in the dash's frame, so the core covers exactly the game's drawing at any
  camera position. Colours from scry.js (gold 1/0.8/0.5, pale 1/0.93/0.78, glow 1/0.62/0.3); an ember gradient
  (pale in the middle, deeper gold at the edges). Each dash fills from its top end down in 0.2 s, dashes 0.24 s
  apart from the top, a flare (0.8) decaying over 0.7 s to a soft hold (0.38, breathing ±6 % at ~0.2 Hz); core x 0.6.
  The halo stops 3 mm past each dash's ends, so neighbouring dashes' halos do not add up into bright knots (review).
- **Light**: light slot 1 (the window's spill, unused this far from the hero) moves to (19.47, 4.0, -15.28), colour
  #ff9e4d x 0.25 (review: x 0.9 turned the whole sheet orange-tan and cost the text contrast), range 0.7 m, rising
  with the lettering (smoothstep over the writing) and +25 % with the route: the sheet stays dark brown, a faint warmth
  round the text. No new lamp or furniture.
- **Timing** (s after the ink starts, wall clock, as the CSS runs): line 1 0.2-2.68, pause 0.5, line 2 3.18-4.62
  (the desk's pace: 0.09 s + 0.033 s per letter, 0.045 s between words, 0.04 s between rows); the route 4.62-5.78
  (`data-smp-route` on the anchor carries 4.62 from the markup's timing). The ink (and with it the glow) is wiped
  only when the camera goes back past progress 1.25 (between desk and map), as at the desk.

Camera keys (path.js), from the desk on:

| Key | p | t | note |
|---|---|---|---|
| desk-out (unchanged) | 23.55, 3.95, -16.4 | 21.9, 3.55, -15.75 | |
| south half | 22.7, 3.72, -16.5 | 18.6, 3.8, -15.85 | (t was 18.2, 3.66, -16.35) the gaze down the aisle, drifting left toward the map |
| past the stair foot | 20.5, 3.79, -16.58 | 19.25, 3.92, -15.1 | mid-aisle (0.62 m to the stair side, 0.57 m to the bookcase at the narrowest); the map and the open door ahead-left |
| **map** (stop, `data-smp-hold="0.5"`) | 19.645, 3.82, -15.88 | 19.36, 4.02, -15.0 | eye 1.26 m, 0.88 m from the wall; the sheet ~8° off square-on, ~60 % of the width, vertically centred; door casing and the moonlit doorway (bench, fence, stars) at the right edge |
| step to the door | 19.1, 3.82, -15.88 | 18.75, 3.92, -13.0 | a sideways step west while the gaze turns right to the doorway |
| door (unchanged) | 18.5, 3.82, -15.75 | 18.5, 3.92, -11.5 | |

The old "aisle's foot" key (19.05, 3.76, -16.45) is gone (it would have made the camera back away from the map).
Stop order: hero, desk, map, what, how, envoi, credits. Section heights on the stage: desk 175 svh (was 140: the
rest, then four path segments to the map), map 105 svh (rest 0.5, then the step to the door and out), 'what' passage
margins 62 / 95 svh unchanged. Scrolls at 1440 x 900 (after the review fixes, measured on the camera): desk arrival
1000 (rest to 1440), map arrival 2580 (rest to 3060), map text at 42 % by 3500 and gone by ~3550, through the door
(z > -15.1) at 3820, 'what' arrival 4110. Everything is written ~5.8 s after the ink starts (it starts just before
the camera settles at the map).
Checks (review re-check): closest geometry from the desk to the doorway: 0.33 m to the ceiling just after the desk
(unchanged keys), ≥ 0.46 m from 1760 on (the aisle past the stair 0.57-0.62 m each side), 0.41 m to the door leaf at
3760, 0.28 m in the doorway (as before); ray casts from the camera to 15 points on the text quad every 25 px
of scroll (1450-3800) while it faces the camera (cos ≥ 0.72): nothing in front of it. `anchorError('map-page')`
≤ 0.05 px. Facing range [0.72, 0.9].

## 'what' stop: third version (2026-12-05, current; supersedes the staging and spell notes below)

User feedback on the second version: the sentence too big and too loud on wide screens, Aggie should not cast it,
camera to look south-east from low down, text in mixed case appearing by itself.

- **Camera**: out of the door it walks west along the grass strip in front of the study, sinking and keeping its eye
  on the bench, and stops north-west of the bench at (11.7, 2.92, -14.2) looking south-east and up at
  (15.0, 3.8, -10.6): eye 0.73 m over the paving (2.19). Three keys from the door to the stop, two drift keys, then a
  turn right the long way round (south, west) so the look target never passes through the camera. 'how' moved to
  (11.5, 3.75, -13.6) looking NW; still provisional, like 'envoi' and 'credits'.
- **Residents**: Ned unchanged on the bench (he faces the camera now). Aggie (13.7, -9.5) ry 2.92, behind the
  bench's west end (frame right). Martin (16.35, -10.95) ry -1.85, off its east end (frame left).
- **Sentence**: independent of Aggie (her conjuring, the spark stream from her hand and the wait of the first
  conversation cycle are removed; the conversation starts when the residents come into earshot). Quad 2.4 x 0.8 m
  at (14.6, 4.9, -10.2), shown only when seen nearly head-on (facing 0.62-0.86). Text "NPCs Suddenly Become
  Characters With Their Own Personalities!" in the page's serif stack, italic, mixed case (Cinzel has no lowercase),
  pale gold with a soft glow. It appears letter by letter in one overlapping sweep (each letter 1.6 s from a bright
  blur, 3.2 s for the whole sentence). Sparks: 46 small glints and 28 motes.
- **Scroll room**: 100 svh before the passage (was 62) for the longer walk.
- **Sound**: default on. Browsers keep a page silent until the first click or key press; the controller now also
  starts at once when the page already had one (navigator.userActivation), e.g. after arriving through a site link.
- The pale block at the house corner behind Martin (x 18.0, z -10.9) is the game's own stonework, not a missing
  texture.

### Fourth pass (2026-12-05, current; overrides the third version where they differ)

- **Aggie sits** on the bench beside Ned (x 14.52, Ned moved to x 15.45), arms crossed: `aggie_sit_idle` = the bench
  sit with the upper body of the game's `rd_knight_crossed_arms` (anim 2256), `aggie_sit_laugh` for her line
  (video-studio recipe `story-mode-residents.json`; `aggie_sk` re-exported with `sit_bench` and `arms_crossed`).
  residents.glb 186 KB, 3 draw calls.
- **Camera** a little higher: 'what' at (11.7, 3.3, -14.2) looking at (15.0, 3.62, -10.6), eye 1.1 m over the paving.
- **Title stands on the road** like a character: upright quad 2.0 x 1.2 m, foot on the road (ground 2.44) at
  (17.57, -11.83), behind Martin on his right (frame left of him), facing the 'what' camera horizontally. Four rows.
- **Sound sign**: "Click Anywhere for Sound" also stands in the scene (anchor `what-sound`, 1.14 x 0.38 m on the
  paving right of the bench at (13.2, -10.2)), only while the toggle's state is `waiting`; the corner hint is
  larger and breathes.

### Title in WebGL (2026-12-05, replaced on 2026-12-06)

The 'what' heading on the stage is no longer DOM text: `title3d.js` draws it as an object in the scene, in the same
upright quad (2.0 x 1.2 m at (17.57, 3.06, -11.83)). The rows are drawn once into a 2048 px canvas (the serif stack,
italic; red = reading order, green = a dark rim) and shown on 14 stacked cut-out planes over 4.5 cm (front = lit
face, the rest = sides), depth-written, plus an additive halo behind. Residents and scenery occlude it. Each letter
gathers out of a dust of points in reading order (SPELL.at / len, 1.5 s per letter). The DOM heading stays in the
markup, `visibility: hidden` on the stage (it still triggers the start and is the heading in flow). The sparks
(spell.js) take their rows from the title.

## 'what' stop: the residents scene (as built, 2026-12-05, second version)

One shot, one compact group at the street bench right outside the study (the user: "characters should stand closer
to save space for other sections on the market"): the market square, its stalls and the road to it are free for
later sections. Replaces the first version below (residents spread toward the market, text column over the sky).

**Bench** (measured in `draynor.glb`): x 14.07-15.94, z -10.83 … -10.20, paving y 2.1875; seat plank tops y 2.633
(0.446 m up, front edge z -10.70); front rail z -10.83 … -10.775 (top 0.39 m); backrest on the south side, slats from
z -10.30 / -10.20 at the seat to ≈ -10.13 at the top (y 3.11, leans back ~11°); faces north. The ground east of
x 16.05 rises toward the road (2.20 → 2.44 by x 17): nobody stands there. Note: a ray cast from above lands on the
planks (2.633): Ned's ground ray starts at y 2.5 (`fromY`).

| Resident | GLB (x, z), ground | `rotation.y` | pose / clips |
|---|---|---|---|
| `ned` | 15.0, -10.66, origin on the paving 2.1875 (no lift) | π + 0.35 (north, turned toward Aggie; the most the bench allows) | seated on the front of the seat: `ned_sit_idle` loop, `sit_nod` with his line, `sit_scratch` / `sit_think` in the rest. Checked triangle-against-triangle in the asset step: butt 3.7 mm above the planks, soles 1.4 mm into the paving, back 17 cm in front of the backrest |
| `aggie` | 13.70, -11.15, ray + 0.045 | 1.6 (east, toward Ned and the camera) | 1.36 m from Ned, just past the bench's west end (closest vertex over all clips 4.8 cm from the bench end's x where they overlap in z); conjures (her `think` clip: a quick 0.55 s raise to its peak, held 2.6 s, right hand up), then `laugh` at 3.75 s; `laugh` again after her line except in the cycle that follows the conjuring |
| `martin` | 15.80, -9.68, ray + 0.045 | π + 0.2 (north, toward the pair and the street) | 1.10 m from Ned, just behind the backrest's east end (closest vertex over all clips 7 cm behind the backrest's top); `shrug` with his line, `nod` in the rest |

Overhead chat bases: head height + 0.14 m (Ned 1.36, Aggie 1.75, Martin 1.65 above their ground).

**Aggie's spell** (the section heading, anchor `what-spell`): a 4.2 x 1.4 m quad centred (13.84, 5.3, -11.55)
(review fix: moved with the stop's turn to the left), turned at layout to face the 'what' camera head-on, ≈ 6 m from
it. At 1440 x 900 the heading box spans x ≈ 632-1365, y ≈ 114-308 (font 54 px, capitals ≈ 38 px), right of the moon
(centre x ≈ 560, y ≈ 130) and above the chat lines (tops at y ≈ 390). Three rows ("NPCs suddenly become / characters with their / own personalities!"), the home
section's title gradient (#fff3cc → #ffd27a → #ff9a3c → #b84f18), dark drop shadow and warm glow; each word ignites
(hot, bright, glow flaring) in reading order from 1.0 s after the camera arrives over 2.3 s (`SPELL` in lines.js),
settles in 1.5 s, then a sheen runs through it every 9 s. Lit while the camera is within -0.12 … +0.45 of the stop
(so a reload mid-drift still shows it); wiped only back near the map.
Sparks (`spell.js`, one THREE.Points, additive, depth-tested, no depth write, all motion in the vertex shader):
80 sparks streaming from Aggie's raised right hand (`aggie_g27`) to the letter igniting when they land (0.7-3.0 s),
170 four-point glints on the rows' inked extents (and 15 % in the air round them) that flare as the sweep passes and
then keep a calm shimmer (baseline 0.3, a twinkle every 1.8-4.6 s each: about twice as many lit at once as the first
build), 120 warm motes (golden dust) rising slowly round and a little wider than the sentence. Projected quad vs the DOM box: within 13 px.

**Conversation** (`lines.js`, `buildSchedule` in residents.js): Aggie "A hundred years they walked straight past me.
Now they stop and listen." (laugh as it ends), Ned "Forty years at sea, and at last somebody asks." (sit_nod 0.15 s in),
Martin "Mind the marigolds. They have feelings too, you know." (shrug 0.35 s in). 1.4 s lead, 1.5 s gaps, 6 s rest
with idle gestures, then again. The FIRST cycle waits for the spell: before it the three only idle; it starts as
Aggie's conjuring cackle ends (spell start + 3.75 s + her laugh clip), with a 0.4 s lead and no second laugh after
her line, so the theme line is the first thing said. Once the spell has been cast (coming back from the market, or
scrolling back and forth) the conversation starts at once, faint from the doorstep. Each line lasts its voice clip's length, or 0.6 s + 0.058 s per character without one
(4.7 / 3.3 / 3.7 s); the overhead text stays 0.5 s longer. On the stage it runs from the door exit (see above) and stops when the camera
has turned away; chat text shows from progress what-0.35 to what+0.6 AND only while its speaker's head is inside the
frame (fades from |screen x| 0.72 to 0.92, gone behind the camera): no line in the sky with nobody under it. The page carries the three lines once as real text (a list, visually hidden on the stage).

**Voices** (`voices.js`): files `public/projects/story-mode/voices/aggie.mp3`, `ned.mp3`, `martin.mp3` (`.m4a` /
`.ogg` also accepted; the first type the browser can play wins). The page lists the files that exist when it is
built (`data-smp-voices`), so a missing clip makes no request at all. Clips are fetched and decoded (OfflineAudioContext)
from the map stop on. Volume = earshot(progress) x min(1, 5.6 m / distance to the speaker's head); earshot: 0.07 in the
doorway, 0.26-0.47 on the doorstep, 0.93 at the stop, 0.96 early in the drift, 0.5 mid-turn, 0 once turned away;
stereo pan = screen x of the speaker's head x 0.5 (±0.6 max). One clip at a time; nothing while the tab is hidden.
Unlock: the AudioContext is created on the first pointerdown / keydown anywhere (scroll does not count). Toggle:
bottom-right corner, 44 px round button, localStorage `smp-sound` ('on' | 'off', default on), shown on the stage
from just before the map stop onward (never on the hero) and in flow while the section is near, ONLY when at least
one clip exists. States: on / off / waiting ("Click anywhere for sound" hint, 0.8 rem small caps); the click that unlocks sound on the
toggle itself keeps it on. In flow (no stage) sound plays only after the user presses the toggle in this visit. Leaving the page
(client-side navigation) suspends the AudioContext; coming back resumes it.

**Camera keys** (path.js):

| Key | p | t | note |
|---|---|---|---|
| door (unchanged) | 18.50, 3.82, -15.75 | 18.5, 3.92, -11.5 | the path passes the doorway at x 18.55-18.64 |
| **what** (stop, `ease: 0.5`, hold 0.55) | 18.72, 3.70, -14.50 | 15.25, 4.00, -10.82 | 0.5 m from the study's wall, eye 1.14 m over the grass (1.51 m over the paving), az 223.4° (review fix: 10° left of the first build, so the market stalls take the right ≈ 20 % instead of 40 %; the study's eave at the left edge), 3.4° up; moon whole near the top (16:10 y ≈ 13 %, 16:9 ≈ 9 %), boots inside the bottom edge (16:9 ≈ 95 %) |
| drift | 18.50, 3.72, -14.20 | 14.90, 3.98, -10.70 | az 225.8° |
| drift | 18.00, 3.76, -13.85 | 13.98, 3.93, -11.11 | az 235.7°, the turn begins |
| turn, how, envoi, credits | unchanged | | the residents and the spell leave the frame at ≈ 0.6 of the way from 'what' to 'how' |

Section heights on the stage: 'what' 62 svh margin + 230 svh (was 175): at 1440 x 900 arrival 4110, rest to 4605,
'how' stop 6248; the 'How it works' heading reaches the viewport's bottom edge at ≈ 5690 (0.66 of the way), after
the residents are out of frame.

## 'what' stop (first version, 2026-12-05, superseded)

The street outside the study, at the mouth of the market. Ground by ray cast (the paving is y 2.188 there).
Clear ground measured from the GLB: grass strip z -15..-13.5 (y 2.56), road z -13.5..-11.2 (2.44-2.5) between the
study's south wall (z -15) and the bank's north edge (z ~-11.2, west eave x ~17.6); the market paving (2.19) west
of x ~15.5; the bench x 14.0-15.9, z -10.2..-10.8; the stall x 13-14.7, z -13.5..-15.8; trees at (16.0, -7.9) and
(13.9, -6.7). The moon (az 215°) is hidden by the bank from the street east of x ~19.2 (at z -13.6), so the stop
sits at x 18.8.

| Resident (`residents.glb` node) | GLB (x, z) | `rotation.y` | note |
|---|---|---|---|
| `aggie` (Aggie) | 13.25, -11.18 | 3.04 | nearest the street, faces Ned, three-quarters to the camera; idle offset 1.7 s |
| `ned` (Ned) | 12.70, -12.14 | 0.80 | talking with her, between her and the street; idle offset 0 |
| `martin` (Martin the Master Gardener) | 12.07, -13.13 | 0.75 | a step apart by the stall, turned to the pair; idle offset 3.3 s |

Feet: ray cast + 0.045 m (the models' boots reach ~5 cm below their origin). Over the whole loop the swept boxes
contain no environment triangle above the feet and the characters stay ≥ 0.49 m apart. Gestures (s into the 26 s
loop): Ned nod 0.5, Aggie laugh 6.2, Martin shrug 11.6, Ned think 16.6, Aggie think 20.4, Martin nod 22.6 (0.35 s
crossfades). Chat lines (desktop stage only): Ned 0.2 s, Aggie 5.6 s, Martin 11.0 s, Ned 16.4 s, ~4.5 s each, 0.13 m
text 0.12 m above the head, hidden nearer than ~3 m and beyond ~15 m.

Light for three-lit objects outside: `DirectionalLight` moon key (MOON_DIR, #b9d0ff, 3.4) + fill from
(0.75, 0.45, -0.5) (#a8bfff, 2.1), both 0 while the camera is inside the study (x 17.04-24.96, z < -14.7, smoothstep
-15.2..-14.7), plus the shared hemisphere (1.5).

Camera keys (path.js; `t` = look target, az/el = look direction):

| Key | p | az / el | note |
|---|---|---|---|
| door (unchanged) | 18.50, 3.82, -15.75 | 180 / 1 | the path passes the doorway at x 18.50-18.67 |
| **what** (stop, `ease: 0.5`) | 18.80, 3.82, -14.05 | 238 / 3.6 | t (13.72, 4.2, -10.88); eye 1.26 m on the grass strip (the walk's eye height); moon top-left (centre ~19 % / 12 % at 1440 x 900, y 87 / 1080 at 1920 x 1080), residents at ~51-90 % of the width, feet at 88 % (16:10) / 92 % (16:9) of the height, text column on the left |
| drift | 18.35, 3.82, -13.85 | 240 / 3 | t (13.16, 4.13, -10.86) |
| drift | 17.85, 3.81, -13.65 | 252 / 2.6 | t (12.71, 4.06, -11.98); the turn begins |
| turn | 17.20, 3.80, -13.45 | 292 / 2 | t (11.64, 4.02, -15.7); past the residents (they leave the frame on the left) toward the market |
| how (provisional) | 16.80, 3.80, -13.30 | 310 / 1.4 | t (12.2, 3.94, -17.16); the stall, fence and Aggie's house; residents out of frame |
| envoi (provisional) | 15.80, 3.80, -12.50 | t (10.6, 3.6, -15.2) | stalls to the north-west |
| credits (provisional) | 14.80, 3.80, -11.40 | t (18.5, 4.3, -16.2) | looking NE at the study's open door |

The path stays ≥ 1.57 m from the residents. Later stops placed near (12-13.5, -11..-13.5) would walk into them.
On the stage the 'what' passage has 62 svh before it and 95 svh after it: the drift, then the turn, which is done
(residents out of frame left) before the centred 'How it works' column reaches the place they stood.

## Hero (third pass, superseded)

Camera (18.62, 3.72, −19.72), eye 1.16 m, vertical FOV 42°, window centre (18.25, 3.87, −17.35), 1.30 × 0.731 m at
66.5 % / 40 %; lectern (18.3, −17.5); Wise Old Man at the foot of the stairs (20.35, −16.45), `rotation.y −1.85`,
not in the first frame. Walk under the window's lower-right corner, a glance at him, the door.

## Hero (first suggestion, superseded)

Composition "the aisle": camera at the north end of the rug aisle looking south down the aisle to the front door;
bookcases left (middle row) and right (west wall), the rug leading in, the lectern + tome in the aisle, the scrying
window above it, the open door with moonlit road behind the window. Checked with perspective renders of the GLB.

| | float tiles (X, Y, y) | GLB |
|---|---|---|
| Camera | 3088.35, 3255.70, 4.10 (1.54 m above the floor) | (18.35, 4.10, -19.70) |
| Target | 3088.35, 3252.60, 3.75 | (18.35, 3.75, -16.60) |
| FOV | vertical 55 deg at 16:9 (60 deg also works); keep the camera at y <= 4.25 (ceiling 4.4375) | |
| Lectern | centre 3088.30, 3253.50 on the floor (y 2.5625), top ~y 3.51 (0.95 m), tilted ~15-20 deg toward the camera; must fit the aisle (X 3087.5-3089.0) | (18.30, 2.5625, -17.50) |
| Tome | `book` hinge on the lectern top, `rotation.y = PI` (its reader side is +Z; the camera is on -Z, north) | (18.30, ~3.53, -17.50) |
| Scrying window | centre ~3088.30, 3253.45, 3.97; about 1.0 x 0.56 m (top must stay under 4.44) | (18.30, 3.97, -17.45) |
| Wise Old Man (optional) | 3089.50, 3254.50 in the north corridor, facing the tome: `rotation.y = -0.88` (characters face +Z); left foreground, partly in frame at 55-60 deg | (19.50, 2.5625, -18.50) |
| Candle light | warm point lights at the lectern (~y 3.6) and on a bookcase shelf; the room is otherwise dark | |

The door is behind the DOM video in this framing; it shows (with the moonlight on the rug) when the camera moves.
Alternatives looked at and rejected: from the east end looking west (the stair's newel post blocks the left third,
the south half is only ~1 m wide), from the north corridor looking west (no depth, no door), from the doorway looking
north (no outside view).

## Onward path (provisional; clear of walls and furniture)

| # | float tiles (X, Y, y) | GLB | note |
|---|---|---|---|
| 0 | 3088.35, 3255.70, 4.10 | 18.35, 4.10, -19.70 | hero (first suggestion; as built see "Hero (as built)") |
| 1 | 3088.45, 3253.40, 4.22 | 18.45, 4.22, -17.40 | over the tome, through the window plane (tome top ~3.6, ceiling 4.44) |
| 2 | 3088.50, 3251.70, 4.05 | 18.50, 4.05, -15.70 | in front of the door (leaf open inward along x 18.11-18.25) |
| 3 | 3088.50, 3251.00, 4.00 | 18.50, 4.00, -15.00 | doorway: stay within x 18.25-18.75, y < 4.30 |
| 4 | 3088.50, 3249.90, 4.00 | 18.50, 4.00, -13.90 | doorstep, grass strip (ground 2.56) |
| 5 | 3088.00, 3248.60, 3.95 | 18.00, 3.95, -12.60 | on the road (ground 2.47); turn west / south-west: moon over the market |
| 6 | 3085.50, 3248.70, 3.85 | 15.50, 3.85, -12.70 | road west (ground ~2.38) |
| 7 | 3083.50, 3247.90, 3.75 | 13.50, 3.75, -11.90 | market edge, south of the stall at 3083-3084.7 x 3249.5-3251.8 |
| 8 | 3081.80, 3246.40, 3.80 | 11.80, 3.80, -10.40 | market; looking NE (target 18.5, 4.6, -16.5) frames the study's open door, Aggie's house and a stall |

Credits spot for a character (later): (3081.5, 3249.5), ground 2.19 [GLB 11.5, 2.19, -13.5], open floor between
the stalls; a camera at waypoint 7-8 sees it with the village behind.
Edges of the cut: ground ends at x 0 (X 3070), z 0 (Y 3236), x 35, z -31. Looking west from the market the edge is
~10 m away (past the fences): keep cameras looking north/east there, or use fog / darkness at the edges.

## Night: moon and sky

- Moon: **azimuth 215 deg, elevation 20 deg** (SSW): direction to the moon in GLB = (-0.539, 0.342, 0.770). It sits
  in view from the doorstep and road when looking SW/WSW over the market and the river mouth (checked), and from the
  market it lights the study's south/west faces head-on. Inside, the moon is not visible (shuttered windows, the
  door hidden behind the video).
- Moonlight must not light the interior: without a shadow map a directional light reaches through walls. Either a
  shadow map covering the house (orthographic, ~12 x 12 m around (18, -16)) or exclude the interior (layers) and fake
  the door's light patch: a cool spot/rect light from the doorway toward NNE (patch on the rug from the door ~3 m
  into the aisle, shifted slightly east toward the middle-row bookcases).
- "Very bright night": cool moon key (blue-white, strong), a light blue-teal hemisphere fill so the village reads
  clearly, dense star field + a big moon disc with halo; warm candle light only inside the study. The video-studio
  `night` preset (docs/lighting.md there: moon 150 deg / 34 deg up, indigo key, teal fill, exposure 1.45, bloom) is a
  starting point; it was made darker than wanted here.

## Characters and props from `scene.glb` (already web-ready)

- `book`: root = spine hinge, rest pose closed (~0.34 x 0.11 x 0.44); open ~0.67 wide; `book__front` opens with
  `rotation.z = PI*u`, `book__spine` `PI/2*u`, `book__back` static, `book__clasp`, `book__page_turn`, rune glow
  material `book_rune_glow` (amber emissive). Reader on +Z. 1,240 triangles.
- `wise_old_man`: 1.664 m, faces +Z, feet at y 0, origin at the tile centre; joints `torso_base`, `neck`, `crown`,
  `shoulder_L/R` -> `elbow_*` -> `wrist_*`; static `lower_body`; anchors under `neck`. 775 triangles. **No animation
  clips in the file** (idles are code: `projects/story-mode/engine/wise.js` style). Same 1 unit = 1 tile scale as
  Draynor, so he fits the room (1.875 m ceiling).
- `avatar` (Phyce's avatar) is also in `scene.glb` for the later credits section; nothing new exported.
- Loading `scene.glb` (320 KB) only for the book and the Wise Old Man is acceptable; the other characters, `circle`
  and `ground` can simply not be added to the scene.
- Not exported: a lectern. The cache has two ("Lectern" objects 49673, 0.5 x 1.24 x 0.59 m, and 56396; video-studio
  `scripts/osrs/object.mjs`), but their GLBs use a palette texture and would need converting; a simple wooden lectern
  built in code (a few boxes, OSRS-flat) is enough for now. Candles likewise (cache objects "Candles" with a
  flicker animation exist if wanted later).

## Re-running the export

In `D:\Coding\video-studio` (or its worktree), with Java 21 and the patched exporter (see `docs/osrs-cache-pipeline.md`
there):
```
node scripts/osrs/location.mjs --as draynor_village --tiles 3070,3236,3104,3266 --levels --title "Draynor Village (Wise Old Man's house, bank, market)"
node scripts/osrs/web-export.mjs draynor_village <this repo>/public/projects/story-mode/draynor.glb --name draynor --split wom_door:3088.11,3250.92,3088.9,3251.2:2.62,4.345:3088.11,3251.06 --decal-offset 0.002
python C:\Blender\scripts\build_catalog.py
```
(The first two lines are only needed for a new cut of the library location; to rebuild just the web file run the
`web-export.mjs` line. The split box's Y range is 3250.92-3251.2, not the leaf's 3251.0-3251.12, so the handles,
which stick out on both faces, go with the leaf; a narrower box left them floating in the doorway when it opened.
`--decal-offset 0.002` pushes faces that lie on a coplanar face 2 mm off it; without it the maps on the walls, the
desk's inlay and drawer handles, the papers on the floor etc. z-fight (flicker) as the camera moves.)
`web-export.mjs` needs `meshoptimizer` (found in `D:\Coding\video-studio\studio\node_modules`); without it it writes a
quantised-only GLB without EXT_meshopt_compression (2.5 MB, brotli 641 KB; also loads, but over the 2 MB budget).
Options: `--colors 16` (uint16 colours: +175 KB raw, +3 KB brotli), `--group`, more `--split` boxes (e.g. a piece of
furniture to move), `--pad`.

## IP

The geometry and textures are Old School RuneScape game assets (c) Jagex Ltd., extracted from the game cache for this
fan/portfolio page (the GLB's `asset.copyright` says so). Same footing as the existing Story Mode assets; not for
redistribution outside the site.

### Title as a monument (2026-12-06, rejected the same day)
The user rejected the first WebGL title ("more cinematic, like 20th Century Studios, standing on the road behind
the farmer; keep font and style"). `title3d.js` was rewritten:
- Same typeface, italic, gold face, dark rim. Every row is set to the same width, so the four rows stack into a block.
- The letters are a relief: one box (2.0 x 1.3 x 0.3 m) whose fragment shader walks the view ray through the canvas
  outline (56 steps + 6 refinements) and writes `gl_FragDepth`. True sides and perspective, no font file needed.
- A two-step plinth under the letters, four slow searchlights behind (additive strips turned to the camera).
- The block is turned `TITLE_TURN` = 0.5 rad away from the 'what' camera (`mount.js`) so the thickness shows.
- Appearing: plinth and searchlights first, then each letter fades up from a flash in reading order; a gleam
  crosses the faces every 11 s. The dust dissolve is gone.
Checked at 1600x900 on a dev server started in the worktree: it renders, no console errors, letters appear in
reading order, the block stands left of Martin (centre 17.4, 3.11, -11.67). Searchlight feet were moved to the
block's left (the house hides the sky on its right). Open: frame rate of the relief on weak GPUs, phone layout.

### Back to the flat title, camera turned (2026-12-06, current)
The user rejected the monument ("looks terrible; keep the previous style without 3D, still across the road; too
much space on the right, change the camera angle to give the title room").
- The heading is the DOM text again (anchor `what-spell`, italic serif, gold glow), 2.9 x 1.74 m at
  (17.84, 3.33, -12.19). Each letter gathers out of a bright blur in reading order (`.smp-spell-c`,
  `smp-spell-appear`, delays from `SPELL.at` / `SPELL.len`). The sparks take the rows from the DOM layout.
- `title3d.js` is no longer imported (file kept, unused, until the user says to delete it).
- The 'what' camera looks about 10 degrees further left (targets of the five keys round the stop moved by
  about +0.55 x, -0.6 z): the residents sit right of centre, the title has the left third.
- The sound sign moved to the paving in front of the residents (14.95, 2.42, -12.05), 0.9 x 0.3 m.
- Same day, on request ("on the angle across the road"): the heading is turned `TITLE_TURN` = 0.6 rad about the
  vertical (left end nearer the camera, the rows recede toward the house), 2.7 x 1.62 m at (17.4, 3.27, -12.5);
  the anchor's `facing` range is [0.4, 0.65].
- Same day: the sound sign standing in the scene (`.smp-cue`, anchor `what-sound`) was removed on request; the
  only hint is the one line beside the speaker button, with an arrow nudging toward it and rings of light
  leaving the button while the sound waits for a first click.

## 'How' stop: the notice board (as built, 2026-12-07)

User: "news board on the wall of the house", theme "How it works", three parts (the plugin, ElevenLabs as an
advert rather than a spec, custom voices); "keep the frame of the board original, but what is on the board can be
redone".

The board is the game's own, on the study's **west** wall (x 17.0), facing the market, just round the corner from
the front door. Measured by ray casts (4 cm grid) and from the triangles of `ground__mesh`:

| What | GLB |
|---|---|
| Frame (kept) | outer z -16.00 … -15.03, y 3.57 … 4.32 (0.97 x 0.75 m), front face x 16.94, spikes at the corners |
| Field inside it | z -15.89 … -15.11, y 3.68 … 4.21 (**0.78 x 0.53 m**), the game's pale backing at x 16.984 |
| Old contents (removed) | curled sheets and pins, x 16.875 … 16.984: every triangle whose centroid is in `BOARD_PAPERS` is collapsed at load (`hideTriangles`, world.js) |
| Ground in front | y 2.6 (the board's centre is 1.35 m over it); the stall x 13.5-14.75, z -15.1 … -16.9, canopy top y ~3.95 |

New contents (`page-scene/board.js`, layout in `lines.js` `BOARD`): a cork field 4 mm in front of the backing
(canvas texture, frame shade along the edges, a soft shadow baked under each sheet), a title strip and three
notes (paper canvas textures with deckled alpha edges, 11 mm off the cork, each hanging a little crooked) and
cut-gem pins. All unlit (`toneMapped: false`) times a moonlight tint (0.6, 0.66, 0.8), so the ink keeps its contrast.

The words are DOM text (anchor `how-board`, the field's quad on the sheets' face, `passive`, room and facing below). One element covers the
field; the heading and each passage are absolutely placed on their sheet from the same `box` / `roll` numbers the
scene hangs the sheets by. Dark ink with `mix-blend-mode: multiply`; first built to ink in on arrival;
user: "text should be on notes already", so it is simply there whenever the board is seen from the street (room
widened to x 10-16.95, z -16.7 … -12; facing 0.35-0.6). Base width 890 px at 1600 x 900; body 0.0248 x that (22 px), headings 0.0245.
In flow (phones, reduced motion): heading + three numbered run-in passages, as before.

Copy (ours): The plugin / ElevenLabs / Custom voices, 26-28 words each. "Free plugin" = Plugin Hub; "Free to try"
= ElevenLabs' free tier. No comparison of the voices with real people.

Camera (path.js): from the residents' drift the camera now turns LEFT (east) instead of right to the market:

| Key | p | t | note |
|---|---|---|---|
| turn | 12.4, 3.5, -13.5 | 16.2, 3.72, -12.7 | east along the street; the title on the road and the residents pass on the right |
| past the stall | 14.3, 3.78, -13.85 | 16.98, 3.9, -14.95 | 1.2 m south of the stall's corner; the board ahead-left |
| **how** (stop, hold 0.75) | 15.93, 3.95, -15.44 | 16.98, 3.945, -15.51 | 1.05 m from the board, ~3° off square-on; the frame ≈ 68 % of the width and ≈ 85 % of the height at 16:9; the door casing and the bank at the right edge |
| leaving (provisional) | 15.8, 3.88, -14.6 | 15.0, 3.75, -12.6 | a step back, turning south; then 'envoi' and 'credits' as before (still provisional) |

Section heights on the stage: 'what' 230 svh (unchanged), 'how' 210 svh.
Not checked by eye: frame rate, phones beyond "the in-flow page still reads" (there the
scene's blank notes pass behind the text column).

### Review, 2026-12-08

- "Text should be on notes already": no inking on arrival (see above).
- Third note's last line: "Your own character can even speak in your voice." (user: cloning works on the free tier too).
- "Too long scroll" on the residents: section 230 → **150 svh**, hold 0.55 → **0.4** (the walk to the board is 1.1
  viewport heights of scroll at 1600 x 900).
- "Camera movement to the board ... unnecessary movements": the two drift keys and the separate turn are gone. One
  move: east toward the board with the gaze still on the residents, then a single pan left onto the board.

| Key | p | t |
|---|---|---|
| what (stop, ease 0.5, hold 0.4) | 11.7, 3.3, -14.2 | 15.58, 3.62, -11.23 |
| walking east, watching the residents | 12.9, 3.46, -14.05 | 15.5, 3.65, -11.15 |
| level with the stall (1 m south of it) | 14.2, 3.68, -14.1 | 15.9, 3.74, -12.0 |
| the pan left | 15.2, 3.85, -14.65 | 16.98, 3.9, -14.8 |
| how (stop, hold 0.75) | 15.93, 3.95, -15.44 | 16.98, 3.945, -15.51 |

## 'Credits' stop: the creators on the market (as built, 2026-12-08)

User: "phyce and dragons poor on the market center; camera angle: south, from bottom, so moon is visible; after the
board, turn left, not right"; links: Natural Speech (GitHub), phyce (phyce.dev), Dragons Poor (LinkedIn).

Market (ray-cast map, 0.5 m grid; paving y 2.19): four stalls round an open middle: south x 9.5-10.5, z -10.5..-11.5
(toy horses, crates); north x 9.5-10.5, z -17.5..-18.5; west x 5.5-6.5, z -13.5..-14.5; east x 13.5-14.5,
z -15.5..-16.5; a fence along z -9.

Characters (`page-scene/creators.js`), the creators' own game characters, rigid models posed in code (breathing,
slow looks, weight shifts; no clips):

| Who | Source | GLB | ry |
|---|---|---|---|
| Phyce (red hood, axe on his shoulder) | new `public/projects/story-mode/creators.glb` (46 KB, brotli 23 KB, 2,052 triangles, 7 draw calls): library `phyce`, pose = first key of its `idle`, by video-studio `scripts/osrs/web-rigid.mjs` | 12.2, -13.45 | π + 0.3 |
| Dragons Poor (blue coat) | the `avatar` already in `scene.glb` (world.js hands it over) | 11.3, -13.6 | π - 0.2 |

Both are RuneLite exports of player characters (Jagex game assets, like the rest of the scene). Phyce stands on the
left of the frame, as the credits name him first.

Text: DOM anchor `credits-sign` (interactive: links), an upright quad 1.9 x 1.22 m at (9.6, 2.92, -14.1), its foot on
the paving, turned to the stop's camera; shown on the market only (room x 2-14.6, z -20.5..-8). Content: the
closing line (the old 'envoi', now part of this stop: the separate 'envoi' stop is gone), a small "Creators" heading,
two columns: Phyce, "wrote the Natural Speech plugin", phyce.dev, Natural Speech on GitHub; Dragons Poor,
"designed Story Mode", LinkedIn. Same lettering of light as the residents' heading. "Back to Secret Quasar" sits at
the section's foot, bottom left on the stage. The old colophon paragraph and the two big buttons are gone from the
page; `creators.json` (home section) is untouched.

Camera (path.js), a left turn the long way round (east -> north -> west -> south-south-west):

| Key | p | t | note |
|---|---|---|---|
| step back | 15.5, 3.85, -14.9 | 15.3, 3.8, -18.2 | looking north along the study's west wall |
| past the pair | 13.8, 3.45, -14.7 | 11.0, 3.3, -14.1 | between the east stall and the pair, 2 m from them, seeing them from the side |
| round to their front | 12.7, 2.95, -16.1 | 11.2, 3.2, -14.0 | sinking |
| **credits** (last stop) | 12.0, 2.75, -17.0 | 10.98, 3.17, -14.21 | eye 0.56 m over the paving, looking az ~200 and 8 up: the pair left of centre, the south stall behind Dragons Poor, the text right, the moon (az 215, 20 up) above the text |

Section height on the stage 185 svh. Rune dividers between the in-flow sections are hidden on the stage.
Not checked by eye: motion (idles, the walk), frame rate, link hover/click on the projected text.


### Review, 2026-12-08 (creators)

User: "move characters more to the right, so moon would be between them. Turn them a little toward center"; "keep
text smaller - the characters are the main focus here"; roles "plugin author / Story Mode designer". This replaces
the placement and text sizes in the tables above:

- Pair: either side of the line from the stop's camera to the moon (az 215), 1 m apart, 3.6 m from the camera:
  Phyce (10.34, -13.76), ry 3.0; Dragons Poor (9.52, -14.34), ry 2.08 (each faces the camera, turned ~17 deg toward
  the other). The moon hangs between their heads; the south stall is behind and left of Phyce.
- Text: now LEFT of the pair and small: quad 1.25 x 0.86 m at (11.9, 2.76, -13.4), ~410 px wide at 1600 x 900
  (closing line 25 px, names 23 px, roles 15 px, links 12 px). Roles "Plugin author" / "Story Mode designer"; the
  GitHub link's label is "Natural Speech".
- "Back to Secret Quasar": bottom left, lowered under the text (translate 5.5 rem).
- The walk's look targets follow the pair's new place (keys 2 and 3: t (10.2, 3.3, -14.0), (10.4, 3.2, -14.0)).

Second review, 2026-12-08: "turn them more, they should look into the camera" -> ry = the bearing to the stop's
camera (Phyce 2.668, Dragons Poor 2.391). "Keep descriptions accordingly to the characters" -> each creator's name,
role and links hang over their own head (anchors `credit-phyce`, `credit-dragons-poor`: upright quads 0.9 x 0.5 m,
centres 2.15 / 2.05 m over the paving, text on the lower edge; the `<li>` itself is the anchored element). The left
quad keeps only the closing line; the "Creators" heading is visually hidden on the stage. NOT yet seen in the
browser (the preview pane was hidden, the scene would not start): positions and sizes may need a pass.

Third review, 2026-12-08 (this is the creators scene AS BUILT; it replaces the placements above): user: "make them
turned more to the center", "I don't like how descriptions are displayed. Redesign", "'We made Story Mode' looks
poor, scene looks empty, keep characters more in the center. Don't be bound to previous section". Of four styles
offered (film poster, signposts, game interface, flanking credits) the user chose **signposts**.

- Camera (last stop): p (11.71, 2.75, -16.59), t (10.01, 3.22, -14.16): looking exactly at the moon's azimuth (215),
  9 deg up, 3.1 m from the pair. The pair is in the middle of the frame, the moon between their heads, the south and
  west stalls flanking left and right.
- Pair: Phyce (10.38, -13.73) ry 3.0, Dragons Poor (9.48, -14.37) ry 2.05: bodies turned ~17 deg toward each other
  from the bearing to the camera; the neck turns the head back 0.3 rad, so both look into the camera.
- Signposts (creators.js `SIGNS`, built in code): a square post with a pointed cap and a plank board 0.64 x 0.48 m,
  centre 1.18 m over the paving, 0.84 m to the outer side of each creator and 0.3 m nearer the camera, turned to the
  camera, leaning 1.5 deg. Board face = canvas texture (three planks, nails), unlit x moonlight tint; post and board
  body are three-lit. Text = DOM on the board face (anchors `credit-phyce`, `credit-dragons-poor`; the `<li>` is the
  anchored element and must NOT sit inside another anchored element: a transformed ancestor becomes the containing
  block of position: fixed). Cream paint: name 0.108 x board width (~29 px at 1600 x 900), role 0.066, links 0.052.
- Closing line: Cinzel gold, two rows, in the sky above the moon (anchor `credits-sign`, a quad 4.6 x 0.8 m, 6 m out,
  25 deg up, square to the camera; passive).
- "Creators" heading: visually hidden on the stage (read out; visible in flow).

Fourth review, 2026-12-08: the signposts were rejected ("I don't like sign option"); the user chose the **film
poster**. The signposts are removed; camera and pair stay as in the third review except the aim (t 9.99, 3.01,
-14.14: 5 deg up instead of 9, so the pair sits higher and the foot of the frame is free).

- Poster lettering = ONE DOM quad (anchor `credits-sign`, interactive): 2.9 x 0.4 m, 2.4 m in front of the stop's
  camera, 11 deg under the horizon, square to it (facing 0.75-0.93). Title: the closing line in one row of Cinzel
  gold across the creators' boots (0.0212 x quad width, ~30 px at 1600 x 900), a thin rule, then the billing row: two
  columns centred under the two characters (35 % / 65 % of the quad): NAME (caps, ~25 px), role (italic, ~16 px),
  links in one row (~13 px). A soft dark fade behind it (`::before`), like a poster's foot.
- "Back to Secret Quasar": top left of the last screen. The sound toggle hides before this stop (`CI - 0.45`).
- "Creators" heading: visually hidden on the stage.

Fifth review, 2026-12-08: "keep 'Back to secret quasar' all the time on the screen" -> on the stage `.smp-home` is
position: fixed in the top left corner for the whole walk; the hero's own back link (same destination) is hidden
there. "On wider screens links are hidden below the screen" -> the poster quad is re-placed at every layout
(mount.js): POSTER_DIST in front of the stop's camera, its lower edge 1.3 deg over the frame's lower edge for the
current vertical FOV (checked at 1900 x 800: links at y 745-772 of 800; and at 1600 x 900).

## Atmosphere pass (2026-12-08)

User: "more ambient look: shadow casting from the light source of moon; smoke and mystic lights beyond the map
edges; more colorful sky".

- **Sky** (sky.js, still one dome shader): the horizon is teal under the moon and violet-rose on the far side
  (`uHorizon` / `uHorizonFar` by azimuth), a thin afterglow hugging it, a deeper indigo zenith, the milky band
  coloured like a nebula (magenta / teal by noise) and wide faint colour clouds off the band. First try had a wide
  cyan wash round the moon that turned that half of the sky flat and hazy: cut to a third.
- **Beyond the edges** (new edge.js, 3 instanced draw calls, soft alpha, no depth write, hidden by the village by
  depth): ground mist in two rings outside the cut (84 puffs, 44 on phones; fades within 1.5-6 m of the camera),
  will-o'-wisps wandering in it (60 / 26; cyan, violet, amber; additive) and tall faint pillars of light 14-30 m
  out (9 / 5; additive, slow pulse). They hide the hard end of the ground mesh.
- **Moon shadows** (desktop only): three's shadow map on the street key light (the moon): orthographic, +-27 m
  round (17.5, 3, -15.5), 2048 px (2.6 cm per texel), PCF. The village meshes cast with their own depth material
  (atlas alpha test 0.2, so leaves and fences cut out); residents and creators cast and receive. The village's
  custom shader reads the same map (`uShadowMap` = `key.shadow.map.texture`, RGBA-packed depth, `uShadowM` =
  `key.shadow.matrix`): 3 x 3 taps, normal offset 5 cm; in shadow the moon term is gone and the sky term is x 0.8.
  Not applied inside the study. `shadowMap.autoUpdate = false`: redrawn at load, when the residents / creators
  arrive, and every 6th frame while the camera is outdoors (the idles); never under reduced motion.
  The moon is 20 deg up, so shadows are long (~2.7 x height): the residents' bench lies in the bank's shadow.
- Checked in stills at the hero, map, what, how and credits stops and from above the market. NOT measured: frame
  rate (the user confirms on a laptop).

Review, 2026-12-08: "more dark/cosmic atmosphere". Sky: zenith #02030f, horizons #0f2c4c (moon side) / #231648
(far side), below #0a1228; the nebula band x 1.9 with a warm-magenta galaxy core where it climbs highest, colour
clouds x 0.7, brighter stars; the wide glow round the moon cut (it washed that half of the sky pale). Scene: fog
#2f5480 -> #111c3d, village sky / ground light x 0.6 / 0.7 and shifted to violet, moon x 1.3 (more contrast between
moonlit ground and shadow), three's hemisphere light 1.5 -> 1.05. Mist darker and more violet, light pillars x 1.3.
The study's interior light is unchanged. The no-WebGL fallback gradient (CSS) still has the old, lighter blues.

Review, 2026-12-08 (residents): Aggie's voice clip has no laugh, Ned's ends in a chuckle (speech to ~4.1 s, laugh
4.4-5.0 s of 5.33 s). Aggie's `sit_laugh` is no longer played (gesture null: she listens, arms crossed); Ned gets
`sit_laugh` = the upper body of the game's laugh emote over his bench sit (video-studio recipe; `ned_sk` re-exported
with `emote_laugh:laugh`), started 1.3 s before his line ends (`at: -1.3`: negative = before the end). His nod with
the line is gone (one gesture per line). residents.glb 191 -> 231 KB (brotli 32 KB).

## Prototype: in-scene text on phones (2026-12-08, 'how' stop only)

Question: can phones get the desktop look (text inside the scene)? Tried on the hardest stop, the notice board.
Switch: `?mstage` in the URL turns the stage on for any device (mount.js `forceStage`); without it phones keep the
in-flow page, so nothing changes for visitors. Only the 'how' stop has a portrait layout; the other stops show
their desktop layouts squeezed into a tall frame.

- Portrait (aspect < 0.8): the rest at the board is 2.4 screen heights (section 400 svh, `data-smp-hold` set by the
  scene). Near the stop the camera leaves the desktop path for `boardPose(k)`: square to the board, at the distance
  where one note plus a margin (0.316 m) fills the frame's width (~0.42 m at 375 x 812), k = -1 / 0 / 1 = left /
  middle / right note. k follows the scroll through the rest: a rest on each note, a glide between (smoothsteps at
  0.2-0.42 and 0.58-0.8).
- The DOM text is the same element; its base width is the field's projected width at the portrait pose (~930 px on
  a 375 px screen), so the body text is ~23 px. Anchor option `large` (anchors.js): no fade for covering most of
  the screen or running past its edges.
- Seen at 375 x 812 (emulated): each note fills the width, sharp and readable; the title strip is whole over the
  middle note and cut at the left / right notes. Not tested: a real phone (scroll feel, address bar, frame rate).

### Phone layouts for every stop (2026-12-08, still behind `?mstage`)

`data-smp-portrait="on"` on `<main>` when the stage is on and the aspect is < 0.8. Near each stop the camera blends
from the desktop path to that stop's tall-screen pose (`blendPose`, weight 1 within 0.04 of the stop, 0 beyond 0.45):

| Stop | Tall-screen layout |
|---|---|
| hero | CSS only: title and window centred (`--smp-title-x`, `--smp-anchor-x` 0.5), title 11.5 vw, the back link above it |
| desk | unchanged (the parchment fits; text ~19 px) |
| map | `mapPose`: square to the sentence's quad, near enough that it fills 70 % of the width; `large` on the anchor |
| what | `whatPose`: straight at the three from ~6 m (their overhead lines fit); the heading's quad moves over their heads (`SPELL_PORTRAIT` 3.3 x 1.98 m at y 5.65, square to that camera; spell.js `setQuad` moves the sparks with it) |
| how | `boardPose`: note by note (see the prototype above) |
| credits | the poster quad is 92 % of the frame's width and 1.05 m tall, 3.2 deg over the frame's foot; the title wraps to three rows, each billing column under its character with its links stacked |

Also on tall screens: the sound control is the button alone (no hint text); the back link is smaller.
Seen at 375 x 812 (emulated) at every stop. NOT tested: a real phone (scroll feel, the address bar, frame rate,
tapping the links and the video), other phone sizes, landscape phones (they get the desktop layouts).

### Phones: stage on by default, turn-sideways hint (2026-12-08)

User tested the phone layouts on a phone, then asked for "a disclaimer for phones, like: turn it sideways for
better experience". The `?mstage` switch is gone: `STAGE_MQ` is now `(min-width: 320px) and (min-height: 320px)`,
so the stage runs on phones either way up (reduced motion and no-WebGL2 still get the in-flow page).

- Hint: `.smp-rotate`, a pill at the foot of the first screen ("Turn your phone sideways for the best experience",
  a phone icon that tips over and back). CSS shows it only for `(orientation: portrait) and (pointer: coarse)` on
  the stage; `data-smp-fade="hero"` makes it recede with the title as the walk begins. Centred with `transform`
  (the fade animates `translate`).
- Sideways phones (`max-height: 500px`) get the desktop layouts with the fixed-size pieces scaled: smaller hero
  title, back link and video caption, no sound hint text, larger poster names and links. Board note text is ~10 px
  there (it scales with the board's size on screen).
- Seen emulated at 375 x 812 and 812 x 375 (hero, board, creators). The user's own phone test covered the upright
  layouts before the switch was removed; sideways on a real phone is NOT tested.

## Dragons Poor: sliver through the beard (2026-12-10)
- A small dark spike showed in the middle of his beard. Cause: three triangles of `avatar__torso__mesh` at its very
  top (the tip of a head piece that fell below the head/torso cut of the rigid model). They stay with the torso
  while the beard moves with the head, so they stuck out through it.
- Fix in `world.js`: `hideTriangles(…, box, true)` collapses them at load (`local` = box in the mesh's own units).
  `scene.glb` itself is unchanged.

## Residents title missing after turning a phone sideways (2026-12-10)
- Upright -> sideways without a reload: the 'what' heading did not show. The `what-spell` anchor's `center` was the
  same Vector3 object as `SPELL_QUAD.center`, so the tall-screen layout (which moves the anchor to `SPELL_PORTRAIT`)
  overwrote the sideways position too; turned back, the heading hung over the roofs, out of frame.
- Fix in `mount.js`: the anchor defs of `what-spell` and `credits-sign` (both re-placed at layout) get their own
  copy of the centre. Checked emulated 375 x 812 -> 812 x 375 without reloading; not on a real phone.
