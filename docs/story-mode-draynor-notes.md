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

## 'what' stop (as built, 2026-12-05)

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
