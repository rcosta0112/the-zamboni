# Plans

A plan is written **before** each project step: what will be built, how, in what order, and how we'll know it's done. Plans are reviewed by the owner before work starts.

**Plans are not part of the final documentation.** Once the project is built, the documentation describes what exists (`doc/architecture/`, `doc/features/`, …); the plans that led there are left out. Keeping them in their own folder from the start makes that separation easy. Some folder names repeat between `plans/` and the rest of `doc/` (e.g. `plans/architecture/` and `architecture/`); that's intended.

## Layout

```
plans/
  README.md          this file: index + plan format
  architecture/      plans for building the project's structure (repo, workspace, tooling)
  prototypes/        one plan per prototype
  features/          plans for building game features (added as needed)
```

## Index

Open items: **[`../tasks.md`](../tasks.md)** (the owner's list and the agent's queue; Linear dropped 2026-10-28); [`backlog.md`](backlog.md) maps items 1–77 to their `SC-n` numbers. The state of the work in progress: [`../steps/current.md`](../steps/current.md).

| Plan | For step | Status |
|---|---|---|
| [Game architecture (levels, loading, budgets, characters, performance, saving, offline)](architecture/game-architecture/README.md) | [Step 1](../steps/01-docs-and-architecture.md) | Draft, for review |
| [Tracking the work in Linear (the owner's tasks, the backlog)](architecture/linear.md) | Process | Built 2026-10-22 (two passes); superseded 2026-10-28 by `doc/tasks.md` |
| [Repo and prototype workspace](architecture/repo-and-prototypes.md) | [Step 2](../steps/02-first-prototype.md) | Done |
| [Prototype 01: walk](prototypes/01-walk.md) | [Step 2](../steps/02-first-prototype.md) | Built; frozen as 0.0.1 (2026-10-20) |
| [Low-resolution rendering (was prototype 02)](prototypes/low-res.md) | [Step 2](../steps/02-first-prototype.md) | Set aside 2026-10-20; its features later (item 52) |
| [See-through hull](features/see-through-hull.md) | [Step 3](../steps/03-see-through-hull.md) | Built; owner play-test pending |
| [See-through rules (what gets cut, and when)](features/see-through-rules.md) | [Step 3](../steps/03-see-through-hull.md) | Built (four passes); fifth pass drafted 2026-10-14, for review; rule table later |
| [The rest of the ship (props, interior lights, Dr. Kaufman)](features/ship-contents.md) | Prototype 01 | Built; owner play-test pending |
| [Basic interaction (doors, hatches, lockers, the cargo panels, ladders)](features/interaction-doors.md) | Prototype 01 | Built; owner play-test pending |
| [Doors and the character (getting in the way, getting trapped)](features/interaction-clearance.md) | Prototype 01 | Built; owner play-test pending |
| [The backlog, in six passes](backlog-passes.md) | Prototype 01 | In progress: passes 1 and 2 done, pass 3 built (lighting open again, set aside); pass 4 built; pass 5 next (own plan) |
| [Bulkhead doors and the engineering window (backlog pass 4)](features/bulkhead-doors.md) | Prototype 01 | Built; owner play-test pending |
| [Audio from the UE prototype (backlog pass 4.5)](features/audio-from-ue.md) | Prototype 01 | Built 2026-10-13; the owner's to listen to |
| [The displays' materials (what glows, exported as Blender shows it)](features/display-materials.md) | Prototype 01 | Built 2026-10-13; the owner's to look at |
| [Placeholder sounds for the interactions, and footsteps](features/interaction-sounds.md) | Prototype 01 | Built 2026-10-13; the owner's to listen to |
| [The start screen (progress bar, start button, click, Part 1's soundtrack)](features/start-screen.md) | Prototype 01 | Built 2026-10-13; the owner's to look at and listen to |
| [Moving through the ship, and the ladder both ways](features/movement-and-ladder.md) | Prototype 01 | Built 2026-10-13; the owner's to play, then the boxes go into the ship file |
| [The exterior shots' look (the ice, the hull, the glass)](features/exterior-look.md) | The flying scene | Built 2026-10-23 (five passes); the owner: no issues |
| [Taking a jetpack from the rack (Dr. Green's model from the ship file)](features/dr-green-jetpack-model.md) | Prototype 01 | Built 2026-10-14; the owner's to play |
| [The auto-parachute: the jetpack slows a long fall (item 34)](features/auto-parachute.md) | Prototype 01 | Built 2026-10-14; the owner's to play |
| [The jetpack's exhaust glow, as in Part 1 (item 38)](features/jetpack-glow.md) | Prototype 01 | Done 2026-10-14 |
| [The jetpack with momentum: hover, flight, glide and skid (item 39)](features/jetpack-hover-and-flight.md) | Prototype 01 | Done 2026-10-14 |
| [Collision boxes for medium and small objects (item 42)](features/collision-boxes.md) | Prototype 01 | Built 2026-10-16 |
| [One scale for the ship file and the game (item 46)](features/scale-normalization.md) | Prototype 01 | Built 2026-10-19 |
| [The ship's things as components (item 49)](architecture/game-architecture/components.md) | Game architecture | Taken into the game's structure (item 54) |
| [The game's structure: scenes, state, saving, cutscenes, components (item 54)](architecture/game-architecture/game-structure.md) | 0.0.2 | Approved 2026-10-20; passes for review |
| [Exports that don't break when the file is worked on (item 48)](features/robust-exports.md) | 0.0.2 | Done 2026-10-20 |
| [The ladder with a climbing animation (item 44)](features/ladder-climb-animation.md) | Prototype 01 | Draft; pass 2, after the owner re-keys the animation |
| [A faster load, and a bar that tells the truth (item 50)](features/faster-load.md) | Prototype 01 | Stages 2 and 3 built 2026-10-20; stage 4 (unused UVs out of the export) built 2026-10-21 |
| [A second collision pass: every place she gets stuck (item 55)](features/collision-pass-2.md) | 0.0.2 | Upper deck built 2026-10-21; closed by the owner 2026-10-21 (snags dealt with as they appear) |
| [The camera close to her, and her fade (item 41: the camera in a locker)](features/camera-close-fade.md) | 0.0.2 | Done 2026-10-21 (grain: item 58) |
| [The prompt beside the handle (item 56, pass 1)](features/prompt-placement.md) | 0.0.2 | Pass 1 approved 2026-10-21 |
| [Which prompt, when several things are in reach (item 56, pass 2)](features/prompt-choice.md) | 0.0.2 | Closed 2026-10-22 (owner) |
| [The dialogue system: the VN box, talking to the crew, her remarks, the save, the crew's animations, barks, subtitles (item 71)](features/dialogue.md) | 0.0.2 | Pass 1 approved 2026-10-21; pass 2 (a conversation, the save) built 2026-10-22 |
| [Changing clothes at the locker (item 72)](features/locker-outfit.md) | 0.0.2 | Passes 1–2 approved 2026-10-22; pass 3 (the hanger, a zipper: item 75) approved 2026-10-22 |
| [The flying scene (chapter 1) and the landing cutscene (item 77)](features/flying-scene.md) | 0.0.2 | Approved 2026-10-22 (seven passes; pass 0, topics, first). The owner's work: [Blender tasks](features/flying-scene-blender.md), [script tasks](features/flying-scene-script.md) |
| [The outside's own light (the scenery's materials lit as Blender's world)](features/outside-light.md) | 0.0.2 | Built 2026-10-23; the glass next |
| [The scenery round the camera, not the ship (cells made from their place)](features/scenery-around-camera.md) | 0.0.2 | Built 2026-10-23 (owner: "write the plan and run it") |
| [The scanner's sound: a second synth page](features/scanner-synth.md) | 0.0.2 | Built 2026-11-16; the owner's to tune |
| [The temple and its light shaft in the landed scene](features/temple.md) | 0.0.2 | Draft 2026-11-07, for review (two passes) |
| [The landed scene, reached by sitting back down (the ship on the stopped plain, a placeholder landing shot)](features/landed-scene.md) | The flying scene | Built 2026-11-06 (two passes, on the owner's "go"); the owner's to look at |
| [Synthesized sounds, and a page to tune them](features/synth.md) | 0.0.2 | Built 2026-11-08 (the page, then the temple's chord in the game) |
| [The temple's hologram: hidden, shown by a prompt, fading in](features/temple-hologram.md) | 0.0.2 | Built 2026-11-08; the owner's to look at |
| [The landing cutscene (0600): flying in over the plain, the temple on the horizon, the vertical landing](features/landing-cutscene.md) | The flying scene (pass 6) | Draft 2026-11-07, for review (three passes, the third optional) |
| [Scene 0500 (*What's that?*) as a scene of its own, after the flyby (0400)](features/scene-0500-split.md) | The flying scene | Built 2026-11-20 with the flyby |
| [Reusable flight shots (flyby, landing, take-off), the shot editor, the tools page](features/flight-shots.md) | The flying scene | Draft 2026-11-20, reviewed once (answers in); waiting on go for pass 0 (SC-187) |
| [The flame editor (the thrusters' flames tuned on the shot editor's page)](features/flame-editor.md) | The flying scene | Built 2026-11-21 (SC-189) |
| [The thrusters' flames: a round base, a long thin flame, a white core, bloom always on](features/thruster-flame-shape.md) | The flying scene | Approved 2026-11-21 (two passes; SC-190, then SC-189's update) |
| [Landing and take-off shots in the shot editor (a Type dropdown)](features/landing-takeoff-shots.md) | The flying scene | Draft 2026-11-20, for review (three passes; SC-187) |
| [The flyby (0400), and 0500 as its own scene](features/flyby-0400.md) | The flying scene | Built 2026-11-20 (an orbit from 0100's middle frame); the owner's look pending |
| [Dr. Green piloting: cutscene 2 and the start of chapter 1](features/piloting-loop.md) | The flying scene | Approved 2026-10-24; in progress |
| [Black after NEW GAME, until cutscene 1 runs smoothly (SC-132)](features/black-before-cutscene-1.md) | The flying scene | Built 2026-10-24 (owner: "go for 132") |
| [A hand-held feel for cutscene 2's cameras](features/handheld-cutscene-camera.md) | The flying scene | Built 2026-10-28 (free drift first); the owner's to look at |
| [Archive prototype 01 as 0.0.1, start the next as 0.0.2 (item 51)](prototypes/archive-01-start-02.md) | Prototypes 01 and 02 | Built 2026-10-20 (four passes); Vercel for 0.0.2 with the owner |
| [Cutscene 2's exterior shot: the ship changing course (from the owner's *Opening Cutscene - Part 2 1.01*)](features/cutscene-2-exterior.md) | The flying scene (pass 4c) | Built 2026-10-28; the owner's to watch |
| [Characters look at each other when they talk to Dr. Green](features/look-at-each-other.md) | 0.0.2 | Pass 1 built 2026-11-07 (all four crew); the owner's to try |
| [The planet shot: a procedural planet and stars, zooming in, before cutscene 1](features/planet-cinematic.md) | Before cutscene 1 (own page first) | Approved 2026-11-09; passes 1–2 (the planet, the page, the atmosphere, the stars) built |
| [Gadgets, starting with the binoculars (the toggle, the upper-body layer, first person and zoom)](features/gadgets-binoculars.md) | 0.0.2 | Passes 1–2 built 2026-11-16 (in her hands, to her eyes, first person and zoom); pass 3 next |
| [Gadgets: the scanner (held, scanning with R1 held, the ray, the sound)](features/gadgets-scanner.md) | 0.0.2 | Passes 1–2 built 2026-11-16 (in her hands, the scan's turn, the ray, the sound) |
| [Optimisation: smaller files, fewer draw calls (SC-180)](features/optimization.md) | 0.0.2 | Steps 1 (WebP) and 2 (the [palette](features/palette-material.md)) done 2026-11-18; step 3 [merged per room](features/merge-per-room.md) built 2026-11-18; step 4 (the crew in the palette) built 2026-11-18; the rest provisional |
| [The ice and the water from the penguin scene (stand-in for subsurface scattering, animated Voronoi water, white border)](features/ice-and-water.md) | 0.0.2 | Water and ice built 2026-11-18 on a test page; not in a scene |
| [The coffee: pour at the pot, carry, sip, the cup in the sink (replaces the flying scene's pass 3)](features/coffee.md) | 0.0.2 | Built 2026-11-18 (both passes); the owner's look pending |
| [Chapter 1's first two lines on 0200's cameras](features/chapter-1-start-cameras.md) | 0.0.2 | Built 2026-11-18; the owner's look pending |
| [Interact on the left mouse button, skip on the right](features/mouse-buttons.md) | 0.0.2 | Built 2026-11-18; the owner's try pending |
| [**Summary: non-linear travel** (the four discussion docs below in one page)](features/non-linear-travel/non-linear-travel-summary.md) | The game's structure | Discussion 2026-11-22 |
| [A non-linear game: visiting locations, choosing where to go (Adam, or the navigation station and the scanner array)](features/non-linear-travel/non-linear-travel.md) | The game's structure | Discussion 2026-11-22; questions for the owner (SC-191) |
| [The travelling interface: the cockpit's stations, the map, the signal dials, the quadrants](features/non-linear-travel/travel-interface.md) | The game's structure | Discussion 2026-11-22; questions for the owner (SC-192) |
| [The planet's map and its quadrants (names in hex, from a random meridian)](features/non-linear-travel/planet-map.md) | The game's structure | Discussion 2026-11-22; the naming decided |
| [Taking off and landing from the cockpit (the controls' order, no fail states, the displays, where the ship can land)](features/non-linear-travel/take-off-and-landing.md) | The game's structure | Discussion 2026-11-22 |
| [A test scene for the flight interfaces (a separate `.blend`, placeholder controls, every flight action)](features/non-linear-travel/flight-test-scene.md) | The game's structure | Approved 2026-11-23, not started (SC-195); a prototype, not checked against the docs |
| [Characters acting on their own in playable scenes (Ogawa's routine, Adam following Dr. Green)](features/npc-autonomy.md) | Not scheduled | Discussion 2026-12-01 |
| [The moons in the sky (Big Moon and Tiny Moon: a copy of the planet generator, drawn in the background, placed per scene)](features/moons.md) | 0.0.2 | Approved 2027-01-01 (reviewed step by step); pass 1 next, in a new session (SC-201) |

## Plan format

Each plan has:

- A **status** line: *draft*, *approved*, *in progress*, *done*, *superseded*, with dates.
- **Goal** and **scope**: what's in and what's explicitly out.
- **Constraints from the docs**: anything in `doc/` the plan must respect, with links. Conflicts are flagged, not silently resolved.
- **The work**, in numbered stages, each small enough to check on its own. Each pass gives **two time figures** ([decision, 2026-10-27](../decision-log.md)): *agent build* (the agent's working time, checks included; calibrated on the measured times, about a fifth of the estimates written before 2026-10-27) and *review rounds* (how many rounds of changes with the owner are likely, and roughly how long each takes).
- An **As built** note per pass, once it's built, with the **actual time** next to the estimate (the agent's working time from the session logs; waits over 10 minutes left out).
- **Options** where there's a real choice: each with its cost, and a recommendation.
- **Done when**: how the result is checked, by the agent and by the owner.
- **Open questions** for the owner.
- **After**: which docs get written or updated once the work is done.
