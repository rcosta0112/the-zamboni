# Current work

> **[Agent note]** The state of the work in progress, for picking it up in a new session.
> **Rewritten at the end of every session, not appended to. 60 lines at most.**
> History is in git, the plans and the decision log.

*Updated 2027-01-01 (moons passes 1 and 2 built; last commit `7ff1a8f`). Uncommitted: the moons (`src/moons/`, `moons.html`, `tools/moons-*`, `vite.config.ts` `savedMoons`, `world.ts`, `scenes.ts`, `main.ts`, the three game scenes' `sky` block, CODE-MAP, tools README, decision log, world.md), the plan/tasks/docs, `CLAUDE.md` rule 10 (short answers), plus older ones below.*
**Weekly budget (CLAUDE.md rule 7):** 50%; the hook reports it with every message (0.7% on 2027-01-01; the week resets Monday 09:30; calibration ≈1.86M per 1%).
## The versions
- **0.0.2 is current**: `app/prototypes/0.0.2/`, http://localhost:5202/, Vercel https://002-teal.vercel.app/; exports from `resources/models/The Zamboni 1.23.blend`. **0.0.1 frozen** (5201, `*:0.0.1`). `?scene=<id>` or the script's number (main.ts `SCENE_NUMBERS`); probes take `--query scene=…`. Dev pages: http://localhost:5202/tools.html.
## Next session: start here
- **SC-201, the moons: passes 1 and 2 built** ([plan](../plans/features/moons.md#as-built-pass-2-2027-01-01)); **waiting on the owner's tuning** at http://localhost:5202/moons.html — **the dev server needs a restart first** (`vite.config.ts` gained `savedMoons`; I didn't kill the owner's server). In the game the moons are on in `chapter-1`, `whats-that`, `landed` (same first placement; `sky` block in `public/scenes/*.json`); the test scenes have none. Smoke 2027-01-01: 83 passed, 4 failed (known: walk under the hull ×3, single-sided materials). Not checked: by eye in the flyby/landing shots, the binoculars at zoom, load time against before. Next, on request: pass 3 (reflections in the glass, height-scaled haze); moon places per scene once the owner says where.
- **Files (moons):** `src/moons/moon.ts` (the node, the generator, the bake), `moons-page.ts`, `saved-gui.ts` (the save/↺ helper: promote on a second tuning page), `moons.json`. The game's own gradient is computed in the node, `world.ts` builds it for every scene (a scene without a `sky` block shows no moons).
- **Also open, SC-199** (not waiting on the owner): `piloting-probe.js` (`node tools/probe-01.mjs tools/piloting-probe.js --game --query scene=opening --shots .probe-shots`, in `app/prototypes/0.0.2/`) fails two checks, the joystick's angle barely changes (74.5° → 74.6°) and reads 74.56° after she stands, when it should be ~0°. Likely `flight-test/controls.ts`'s `CONTROL_SOURCES.pilot` joystick entry reading a stale node after the 1.23 console repoint. Don't touch the `.blend` or the piloting action (confirmed fine). The watched-conversation failures in that run are the same cascade.
- **Uncommitted, older:** `app/prototypes/0.0.2/public/test/green-parka.glb` (re-exported, accepted); untracked `.probe-shots/` (not for git), `doc/plans/features/npc-autonomy.md` (a discussion, 2026-12-01), `doc/plans/architecture/doc-agent-human-split.md`, `.claude/skills/dev-server/`.
- **Waiting on the owner:** the story-gates pass (Green's refusals, the visited-waypoint rule; [flight-test-scene.md](../plans/features/non-linear-travel/flight-test-scene.md) pass 5) needs a go-ahead; the signal dials' tolerance question (±0.04, tight for a D-pad).
## Other threads
- **Planet map, pass 4 step 4** (`tools/planet-map-probe.js`, a `--tool` flag) still owed ([plan](../plans/features/non-linear-travel/planet-map-page.md)). SC-200 (jetpack sound) not looked into.
- **Landing and take-off shots** ([plan](../plans/features/landing-takeoff-shots.md)): pass 2 on the owner's go; pass 3 needs the take-off's motion (SC-187).
- **Non-linear game, discussion:** [summary](../plans/features/non-linear-travel/non-linear-travel-summary.md); SC-191–193. **The player flies the ship:** [summary](../plans/features/non-linear-travel/player-flight-summary.md), SC-197.
- **Flames and the flame editor: parked** (SC-189, SC-190). **Optimisation, SC-180 ([plan](../plans/features/optimization.md)):** steps 1–4 done; ask which is next.
- **Gadgets:** binoculars pass 3 on the owner's go (they should look at the sky: the moons' plan relies on it); scanner synth (SC-178). **Landing (0600):** SC-174. **Dialogue:** SC-169, SC-170. **Flying scene:** SC-5, waits on SC-15.
- **Owner's tasks:** [`doc/tasks.md`](../tasks.md); **new tasks continue from SC-202**.
## Where things stand (see-through: [`see-through-hull.md`](../features/see-through-hull.md))
- `seeThroughStage = 'hull only'`, the hole ending in a hemisphere at her chest; never cut on her deck (`keepOnDeck`); bulkheads never cut while the camera collides with them. **The player must never lose track of her.**
- Camera indoors stops at the shell, bulkheads, `CAMERA_BOXES` and the sitting area. Picking things up: curated events only (decision log), like the mug.
## Known traps
- **gltf-transform's `prune`:** limit it (`propertyTypes`, `keepAttributes: true`), or it drops the lights' nodes and unlit meshes' normals.
- **Before any export:** *Before the next export* in [`asset-pipeline.md`](../architecture/asset-pipeline.md#before-the-next-export); use `npm run export:ship|crew|player`; every script in [`tools/README.md`](../../app/prototypes/0.0.2/tools/README.md).
- **Saving the owner's `.blend`:** allowed, but say so first; check Blender isn't running, copy it first, open with its UI.
- **Exports** switch collections per `export-collections.json`; a `SCALE:` line stops it; a `reach: "through"` box must be convex. **`resources/` can't be read with the file tools**, but a Blender `-b --python` run against a file under it works.
- **Collision corners:** Rapier stops her on a vertical convex edge: smooth corners inside one convex shape. **Doors** are exported at rest (`rest-poses.json`). Her jetpack is found by the exact name `Jetpack`. Blender 5.2: `C:/Program Files/Blender Foundation/Blender 5.2/blender.exe`.
- **The ship is turned half a turn:** Blender (x, y, z) = `ship.object.localToWorld(x, z, -y)`. **Blender 5.2's layered actions:** walk `action.layers[].strips[].channelbags[].fcurves`. **Her loops are one-frame poses with Noise modifiers** (`frame_range [1, 1]` is normal).
- **In checks:** face her before setting off; flying needs `settings.wearingJetpack`; `npm run probe` drops `--shot` (use `node tools/probe-01.mjs`); wait on values, not times. **Long checks' output to a file**, never through `tail`. Don't edit `src/` while smoke runs.
- **Dev server:** one may already run on 5202 (`npm run dev` then fails). Restart: `taskkill //PID <pid> //F`, then start detached.
- **Dev hooks** (`window`): `__director()`, `__cutscene()`, `__save`, `__story()`, `__start()`, `__character`, `__ship()`, `__entity(id)`, `__interaction()`, `__audio`, `__flames()`, `__treadmill()`, `__signals()`, `__announce()` and more (main.ts). **No gamepad in the test browser** (fake `navigator.getGamepads`).
## How to verify
In `app/`: `npm run check`; `npm run build`; one thing: `npm run probe -- <file.js>`; the whole check once at the end: `npm run smoke`. **Last full smoke run 2026-11-25: 81 passed, 6 failed** (the 5 known ones plus SC-200). Smoke **not re-run since the 2026-11-26 `controls.ts`/export changes**; this session changed docs only. Code map: [`CODE-MAP.md`](../../app/prototypes/0.0.2/CODE-MAP.md).
