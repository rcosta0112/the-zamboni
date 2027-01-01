# The moons in the sky (Big Moon and Tiny Moon)

**Status:** *approved* (owner, 2027-01-01, after a step-by-step review; task SC-201). **Passes 1 and 2 built 2027-01-01** (see *As built*); the look is the owner's to tune later; pass 3 (polish) on request.

The owner (2027-01-01): replicate Part 1's two moons in the sky. The big one fills most of the screen when looked at straight on. Visible on as much of the sky as possible (partly hidden by the fog or the hills is fine). Made by a copy of the planet generator. A simple way to place them, ideally both above the horizon together, adjustable per scene: they should feel like they move, not be astronomically right.

## What Part 1 did

Two painted PNGs (`big-moon.png`, cream/grey/blue clouds; `tiny-moon.png`, cyan marble) on camera-facing alpha-test sprites about 3000 units up, 640 and 50 units wide (13 : 1). No phases, no motion. **The PNGs are only a reference** (owner): the new moons match the *planet's* visual style (procedural, TSL) and fit the scene.

## Scope

- **In:** a moon generator (copy of the planet's, own presets); the moons drawn in the sky of the outdoor scenes (landed, flight, the 0400 flyby, the 0600 landing); a way to place and move them; a test scene to tune all of it.
- **Out:** the planet shot (0050: it is the planet seen from space, moons make no sense there), the flight-test's own sky. Reflections of the moons in metal are pass 3, if wanted.

## Constraints from the docs

None found: `doc/story/` does not mention the moons. The moons are lit by the scene's sun (`sunDegrees()`, world.ts). Fog: `scene.fog` 60–190 m (`hazeNear`/`hazeFar`), camera far 500 (some cutscene shots set their own).

## How it's built (decisions for review)

1. **Drawn in the background, not as objects.** `scene.background` becomes a TSL node: the sky gradient, with each moon mixed in by view direction (an analytic sphere hit per pixel). Fog never touches a background; there is no far plane, no depth or render-order trouble; the size is an **angle**, so the big moon can be about 45° across for free; the limb is soft. The terrain and ship draw over it, so the hills' haze hides a low moon (the partial occlusion the owner accepts). **Not left unfogged** (owner, 2027-01-01: a moon the fog never touched would look pasted on; a moon under the scene's plain fog would be a flat grey disc): see point 4, the air-mass wash-out. *Unverified:* that r186's `backgroundNode` fits the current background (an 8×128 gradient texture, world.ts); the first probe of pass 1 settles it. **Fallback:** sky-dome meshes that follow the camera (`sky.ts`'s way), `fog: false`, drawn first.
2. **Surface: live procedural while tuning, a baked disc when shipped** (see *Performance*). Live, the big moon fills about 0.5–1 MP; the ≈2 ms/MP figure came from the map's shader, not the planet's, so it is unmeasured. Moons are fixed per scene, so the albedo is rendered once into a disc texture at scene start.
3. **The generator is a copy** (`moon.ts`, `moon-page.ts`, `moons.json`), not a parameter on the planet, so the planet stays as the owner tuned it. It imports `fbm`, `ramp`, `seedOffset` from `planet.ts` (already exported). The moons get a soft ramp and latitude-stretched bands, not the planet's hard land/sea step; an atmosphere rim (the planet's Fresnel idea, cheap in the analytic version). The page can show Part 1's PNG beside the result.
4. **Lit by the sun**, with a terminator and a floor of light on the dark side. A dark disc on a bright sky reads as a hole, and an unfogged moon looks pasted on, so the moon gets an **air-mass wash-out** (option B, chosen by the owner 2027-01-01): it mixes toward the sky gradient's colour at that pixel by `1 − exp(−τ / sin(elevation))`, worked out **per pixel** from the pixel's own elevation, so a low moon is hazier along its lower limb than its top (a gradient, in horizontal bands, like a haze layer; steepest at the horizon). One knob τ ("moon haze"), following the scene's haze setting (haze off: none); a cap so it never vanishes unless wanted; optional falloff-elevation curve and a "layer top" (the wash-out reaches zero at a set elevation). Later (pass 3): τ scaled by the camera's height. The test scene (pass 1) has a three-way toggle: no fog / air-mass wash-out / the scene's full fog (the grey disc), compared at 5°, 15°, 30° and 60°. **Phase is an open question** (below); the design keeps a per-scene override either way.
5. **Position:** azimuth and elevation per moon (azimuth zero as `sunAzimuthDeg`'s). **The moons are fixed by default** (owner, 2027-01-01: any movement should be barely visible, if visible at all; fixed looks more natural). Built in this order: (a) the test scene's panel, to drag them and save the values; (b) a per-scene **`sky` block** in the scene JSON: a pose per moon (so each scene can be composed cinematically), with an optional end pose, eased over the scene, for a move that is barely there; (c) only if wanted later, a **sky clock with a very slow, bounded drift** (a fraction of a degree per minute, not an orbit, so both stay above the horizon), for continuity between scenes. Drift is off (0) until the owner asks.

## The test scene and its controls (owner, 2027-01-01)

- **The test scene has just Dr. Green and the exterior elements** (terrain, hills, sky, fog, sun). **No ship.** It is a dev page in the prototype's own scene set-up, not part of the story.
- **Every value is a control** (moons' sizes, positions, drift, surface, wash-out, sun, fog…). **Each control has two buttons:** *save as default* (writes the current value as the game's default, through the dev server like the planet's presets, `vite.config.ts` `savedPresets`) and *revert* (puts the control back to that default). lil-gui has neither built in, so the page gets a small helper that adds the pair to every controller; it could later serve other tuning pages (promote on second use).

## Performance (audit 2027-01-01)

Budgets: ≤ 300 draw calls, ≤ 30 materials, 60 fps on the GTX 1070 and the MacBook the weak spot ([budgets.md](../architecture/game-architecture/budgets.md), [optimization.md](optimization.md)); the first-load compile (about 12 s) is the biggest load cost.

- **A background is drawn first, over the whole screen, and overwritten.** Live shading pays for every moon pixel the ship, terrain or hills later cover (worst case: indoors, facing a wall, the big moon behind it: about half a screen of noise every frame). Hence the baked disc.
- **The baked disc** (shipped path): the moon's albedo rendered once at scene start (2048² RGBA8 ≈ 16 MB of GPU memory for the big moon, less for the tiny; nothing to download; a few ms of GPU time, hidden in the scene's fade-in). Per frame: one texture sample plus the phase and wash-out math. The test scene keeps the live shader for tuning; re-bake on any change.
- **The binoculars look at the sky** (owner, 2027-01-01), so the moon must hold up zoomed. **Nearest-neighbour scaling on the moon texture is acceptable** (owner); judged in the test scene with the binoculars' zoom. If it is too blocky, the bake gets a higher resolution or the live shader is used while the binoculars are up.
- **One shader, no variants:** phase mode, the wash-out toggle and "moons on" are uniforms, so a scene or preset change never recompiles. Added to the pipeline warm-up (`pipelines.ts`); its compile time measured.
- **Budget:** the moons add at most **1 ms at 1080p on the GTX 1070**, and stay inside 60 fps on the MacBook.
- **Measured in pass 1:** the big moon filling the screen in the open; the same indoors behind walls; the tiny moon alone; each at `pixelRatio` 1 and 2 (GPU time from timestamp queries if available); the compile time; the bake's time.
- **A lever for the owner:** a scene with no `sky` block shows no moons and pays nothing.
- **Small:** the tiny moon (about 80 px) is negligible; reflections (pass 3) regenerate at scene start only.

## The work

| Pass | What | Agent build | Review rounds |
|---|---|---|---|
| 1 | **The generator and the test scene, together** (merged, owner 2027-01-01): `moon.ts` and the test scene (`moons.html`: Dr. Green and the exterior only, no ship; the game's sky gradient, fog, sun and hills); two presets (big, tiny) matched to the planet's style; Part 1's PNGs as a side reference; the camera to look straight at the big moon; the position panel and the per-control save/revert buttons; the wash-out toggle; the fog checks; frame time, bake time and compile time measured | 4–5 h | 3–4, about 20 min |
| 2 | **In the game:** the moons in the outdoor scenes' sky; the per-scene `sky` block; first placements for landed, flight, 0400, 0600 | 2 h | 2–3, about 15 min |
| 3 | **Polish:** the wash-out's finish, optionally the height-scaled haze, reflections in the ship's glass and metals, and a barely visible drift if the owner wants one | 1–2 h | 1–2 |

A stop to assess between passes (CLAUDE.md, keeping the work cheap, rule 5). Passes 1 and 2 were merged on 2027-01-01 (the moon's look is tuned against the real sky, fog and hills from the start); the passes below are renumbered. The estimates are rough; each pass's As built note will carry the actual time.

## Starting values (to be tuned in pass 1)

Big moon about 45° across; tiny about 3.5° (Part 1's 13 : 1). Drift 0 (fixed).

## Done when

- Agent: `npm run check` and `build`; a probe of the test scene (pass 1; screenshots: the big moon filling the view, both moons together above a horizon, a low moon behind the hills, fog on and off, no console errors); frame time against the 1 ms budget noted.
- Owner: looks at the test scene and at each outdoor scene.

## Open questions for the owner

None left open (both settled 2027-01-01, kept for the record).

1. ~~**Phase.**~~ **Settled 2027-01-01: auto, with a manual override.** The moon is shaded as a sphere lit from one direction `L = cos α · (−m) + sin α · t` (`m`: to the moon's centre; `t`: the disc's direction toward the sun, so the lit side faces the sun on screen; α the phase angle: 0 full, 90° half, 180° new), a soft `smoothstep` of `dot(normal, L)` plus a small floor so the dark side isn't black. **Auto** (default): α is the real angle between the sun (`sunDegrees()`) and the moon, so where a scene puts a moon decides its phase. **Manual:** a per-moon α (a slider in the test scene; saved in the scene's `sky` block) for scenes where the auto phase fights the composition (the sun is low, 20° landed and 13° in flight, so a full moon needs the side opposite the sun). Optional, only if they look flat: relief shading from the height field, a warm tint from the sun's colour. Not tied to the story's time frame (owner, 2027-01-01).
2. ~~How fast they should move~~ Settled 2027-01-01: fixed by default; at most a barely visible drift, later and only if wanted.

## After

`doc/architecture/` (the sky's structure), a `doc/features/` page for the moons, the code map, the decision log (the background node; the moons a copy of the generator), `tools/README.md` if a script is added. A **`doc/story/world.md`** agent comment that the planet has two moons (big, tiny), tagged `[Agent comment]`.

## As built, pass 1 (2027-01-01)

`moons.html` (tools page › Scenery › Moons): `src/moons/` (`moon.ts`, `moons-page.ts`, `saved-gui.ts`, `moons.json`), `vite.config.ts` `savedMoons`, `tools/moons-probe.mjs`. Code map has the details.

- **The node background works** with the game's gradient, which the node computes itself (the same ramp per pixel from the view direction), so the 8×128 equirect texture was not needed; the fallback (sky-dome meshes) is not. The wash-out, the three fog modes, auto/manual phase, live and baked discs, nearest-neighbour: all uniforms, **one shader**.
- **Every control has *save* and ↺** (73 controls; the endpoint refuses a path or kind that isn't in the file). The per-control defaults live in `moons.json`; the page is not reloaded by a save.
- **Measured** (headless Chrome, this machine's GPU, not the GTX 1070; 2528×1138 = 2.9 MP, the big moon filling the view): **baked +0.02 ms**; **live +1.5 ms** (≈0.5 ms per megapixel, so about 1 ms at 1080p: at the budget, fine for tuning only). The bake: 12–17 ms for both discs at 1024². Compile of the page's shaders about 4.5 s (the terrain and Dr. Green included; the moons' part not measured alone). *Not measured:* indoors behind walls, on the MacBook, at 2048² (the bake's size is a control).
- **Test scene's character and camera** (owner, 2027-01-01, after pass 2): Dr. Green is the game's `Character` on `Physics` over the terrain's hills, under the game's `FollowCamera` and `Input` (walk, jump, mouse and stick look); **V** (or the panel) switches to a first-person sky view at her eyes with the wheel as the binoculars' zoom, since the orbit camera can't look far up. Checked: W walks 8.5 m with her feet on the terrain, C jumps and lands, V then *look at Big Moon* shows the moons. Not done: the gamepad's button for the sky view, the gadgets.
- **Found:** three binds two texture nodes built from the same texture as one, so each disc's node starts with its own blank texture (the tiny moon had come out in the big one's colours).
- **Not done:** Part 1's PNGs beside the result (they sit outside the repo); the tiny moon alone at pixelRatio 1/2 as separate numbers; the pipeline warm-up entry (`pipelines.ts`) is pass 2's.
- **Starting look** (to be tuned): big 45° at azimuth 40°, elevation 32°, cream/grey/blue bands; tiny 3.5° at 75°, 24°, cyan marble; wash-out τ 0.15, cap 0.8. Moons' azimuth grows to the left of the camera's yaw in the page; it is the same convention as the sun's.

## As built, pass 2 (2027-01-01)

- **`world.ts`:** the background is the moon sky's node (`scene.backgroundNode`); the equirect texture is gone (the reflections keep theirs). `World.setMoons(sky)` applies a scene's `sky` block over `moons.json`'s defaults (no block: both moons off); `updateWorld` gives it the sun each frame (auto phase) and turns the wash-out off when the haze is off.
- **Scenes:** `SceneData.sky` (`scenes.ts`, `director.onSky`); `chapter-1`, `whats-that` (so 0400's flyby) and `landed` (0600, 0700) have the **same first placement**: big at azimuth 40°, elevation 32°; tiny at 75°, 24°. The test scenes (`public/test/scenes/`) have none, so the checks are unchanged. Different places per scene are one line each in the scene file.
- **Baked once** at the first scene with moons (`main.ts`, `onSky`): 12–17 ms for both discs at 1024² after the first compile (the first bake, with the shader's compile, took about 0.8 s in the test page, under the start screen in the game).
- **Checked:** `npm run check`, `build`; the landed scene (0700) and chapter 1 in the game: moons on, the big moon's limb and the tiny moon seen through the cockpit glass, no console errors, 60 fps; smoke 83 passed, 4 failed (the known walk-under-the-hull ones and the single-sided materials; none about the sky). **Not checked:** the moons' look from the third-person camera (it can't look far up: the owner's tuning of places), the flyby and landing shots by eye, the binoculars at zoom, load time against before.
- **Not done (pass 3 or later):** `pipelines.ts` needed no entry (the background compiles with the scene); reflections in the ship's glass and metals; the height-scaled haze; a drift.
