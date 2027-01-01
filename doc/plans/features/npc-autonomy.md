# Discussion: characters acting on their own in playable scenes

**Status:** *discussion* (agent, 2026-12-01). Not a plan: nothing gets built from it. Two separate ideas, both from chat with the owner; kept on one page because they share the same underlying need (a character moving and acting without the player driving it).

> **[Agent note]** Two scenarios raised by the owner:
> 1. **A routine.** The ship is landed; Dr. Ogawa works on a contraption outside, then walks to the cargo bay to look in the boxes, then to engineering to use the computer, then back — on a loop, interruptible if the player talks to him.
> 2. **A companion.** On the temple scene, Adam comes along with Dr. Green and helps her scan the ruins: following her around (walk, run, or jetpack as needed), then performing an action on a specific, predetermined item.

## 1. A routine (Ogawa's loop)

**Recommended shape: an authored schedule, not an AI.** A list per character — `[{location, action, duration}, …]`, looped — walking between named points and playing a canned animation at each, rather than any scored/reactive decision-making. It reads as "alive" without being unpredictable.

- **Interrupts:** the player talking to him pushes a temporary state (walk to X, do Y, say Z), then resumes the loop where it left off.
- **Options, roughly by complexity:** (1) authored schedule — recommended; (2) explicit FSM with the same interrupt mechanism, for when transitions get conditional rather than purely time-based; (3) utility AI / scored actions — not recommended, costs predictability and testability for responsiveness this cast probably doesn't need; (4) GOAP — ruled out, solves problems this cast doesn't have.
- **Costs:** real pathing between the contraption / cargo bay / engineering (waypoints are probably enough if the route is simple; a navmesh would be new scope, not in the stack); the animation work (walk cycle, "working on contraption", "looking in a box", "using console") is likely the larger line item, not the code; a two-way contract with Ink so dialogue can pause/resume the loop; a decision on whether the schedule runs on wall-clock or scene time, and whether it resets on re-entry.
- **Testing:** deterministic by construction — assert "at schedule-time T, character is at location L in state S" via `npm run probe`, screenshot each waypoint. A debug clock-scrub to skip ahead without waiting in real time is worth building early.

(Full discussion: see the agent's chat response, 2026-12-01 — not reproduced here in full; this section is the summary to build from later.)

## 2. A companion (Adam following Dr. Green at the temple)

Different problem from the routine: the target isn't a fixed point, it's the player, continuously. Two things are needed: **following** (moving with the player, picking run/walk/jetpack) and **acting on a predetermined item** (walking to it, then performing a scripted action).

### Following

**Options:**

| Option | How | Cost / risk |
|---|---|---|
| **A. Breadcrumb trail (recommended)** | Record the player's position every N units (or seconds) into a short trail; the follower walks/runs along the recorded points with a lag, not toward the player's live position. | Cheap, no pathfinding needed, and it inherits the player's own route through obstacles — if the player got through, the trail does too. Lag and spacing need tuning so it doesn't look robotic or clip corners. |
| B. Direct pursuit (seek the player's live position) | Steer toward the player each frame, picking a locomotion mode by distance. | Simpler to picture, but anything in between (a doorway, a rock) is a clipping or stuck-character risk without real pathfinding. |
| C. Full pathfinding (navmesh) to the player's position | Recompute a path continuously. | Most robust, but a new dependency (no navmesh in the stack yet) for a problem A mostly avoids. |

**Locomotion mode (walk / run / jetpack):** distance-based with hysteresis bands, to avoid flicker at the boundaries — close: walk in formation; a gap opens: run to catch up; gap too large, or the player is airborne: jetpack to close it, then land near her. Since Adam's jetpack flight is presumably the same mechanic the player already has built (Dr. Green's jetpack model, hover/flight/glide/skid from Part 1's prototype — see `features/dr-green-jetpack-model.md`, `features/jetpack-hover-and-flight.md`), the controller is a strong candidate to **drive from an AI target instead of input, rather than duplicate** — this is the "promote on second use" rule in practice: the movement controller now has two callers (player input, companion AI).

**Fallback:** following systems get stuck sometimes (trail breaks, geometry traps it). Worth deciding up front, not discovering in QA: a last-resort "snap to player" if the companion falls too far behind or too long, hidden behind a cut, fade, or simply out of the camera's view.

### Acting on a predetermined item

This looks like the existing interaction system (an anchor point, an animation, a prompt — see `architecture/game-architecture/components.md`), minus the prompt: instead of the player triggering it, a story flag does. E.g. a beat sets `adam_task = scan_ruin_1`; the companion AI walks to that item's anchor point (stop following), faces it, plays the "helping scan" animation, optionally ties into the existing scanner feature's sound/VFX. Once done, it resumes following.

This is the same shape as Ogawa's **schedule**, but **event-driven** (triggered by story state) instead of time-driven — the two ideas share a mechanism: "walk to a point, play an action, then return to a default behavior" is common infrastructure for both.

### Consequences

- Companion collision/clearance near the player (not blocking the view, not shoving through the player) reuses item 42's collision work, but needs its own pass for two bodies moving near each other.
- Barks/dialogue while following reuse the existing dialogue system.
- Multiple companions in one scene doing distinct things (Green scanning, Adam helping) is more choreography than either idea alone — worth prototyping with one companion first.

### Testing

Same approach as the routine: deterministic triggers make this assertable (`npm run probe` for "companion reached anchor point, played action"). The harder part is pathing robustness across arbitrary player routes — walk deliberately awkward test paths (tight turns, doorways, stairs) and check the companion doesn't clip or get stuck, and that the fallback snap doesn't trigger during normal play.

## Performance costs

Roughly in order of likely impact (exterior/temple scenes already have a draw-call and file-size budget — see [`features/optimization.md`](optimization.md)):

- **An extra always-animated character.** A second skinned mesh blending between walk/run/jetpack/action clips is probably the single biggest addition: animation evaluation (bone matrices, blend weights) is already one of the heavier CPU costs in these scenes, and this adds a second one running continuously, not just when the player is near.
- **Jetpack VFX, duplicated.** The exhaust glow and bloom are built per-character ([`features/jetpack-glow.md`](jetpack-glow.md)); a second jetpack active at the same time roughly doubles whatever part of that cost isn't a flat per-scene post-process (particles, lights more than the bloom pass itself).
- **Steering/pathing itself is cheap.** The breadcrumb-trail approach is an array write plus a lerp per frame — negligible next to the two items above. (This is part of why it's the recommended option over a navmesh, which would add real per-frame query cost for comparatively little benefit here.)
- **Extra collision queries** for ground-snapping and obstacle clearance near the player — small per-companion, but worth checking once Rapier lands, since each companion becomes its own rigid body/colliders. (Rapier: the Rust-via-WebAssembly physics engine planned for the stack — rigid bodies, colliders, raycasts/shape-casts — not yet integrated; see [`architecture/stack.md`](../../architecture/stack.md).)
- **Schedule/FSM ticking and Ink interrupt checks** — trivial (sub-millisecond), not worth optimizing unless the cast of autonomous characters grows well past what either scenario above needs.

The practical read: budget this like "one more Dr. Green," not like free logic — the cost is almost entirely in render/animation, not in the behavior code.

## Debugging it automatically

The same deterministic-by-construction property that makes this testable also makes it debuggable without a human watching:

- **State probes.** Extend `npm run probe` with queries specific to this system: current locomotion mode, distance to player (or current schedule location/action), time since the last stuck-snap, which animation clip is playing. Cheap to add, and it's the same mechanism already used elsewhere in the prototype.
- **Frame-time and draw-call deltas.** Three.js's own `renderer.info` (draw calls, triangles) read through a probe query, captured with the companion active vs. not, gives a direct measurement of the cost above instead of a guess — worth doing once, before deciding whether the jetpack VFX need a cheaper variant for a non-player character.
- **Invariant assertions during a test run**, flagged rather than crashing: distance to player never exceeds the band implied by the current locomotion mode (catches a stalled trail); no NaN or zero-length movement vectors; the companion's bounding volume doesn't overlap scene collision it shouldn't (a "clipped" flag). Logged to a file per the project's rule on long checks, not tailed.
- **A fixed test traversal, replayed.** Drive a scripted player path through the temple scene (something the see-through/screenshot tooling already does in kind) and record the companion's position and state per frame; diff a run after a code change against a stored baseline. This catches silent behavior drift (follower now routes differently, picks jetpack too eagerly) that a one-off manual check would miss.
- **A debug overlay**, toggle-only: draw the breadcrumb trail and the companion's current target point, for the moments automatic checks flag something odd and a human needs to look. Not for the smoke run itself.
- **Where it lands in the existing checks:** state and performance probes first (`npm run probe`, per the project's "check narrowly while working" rule), promoted into `npm run smoke` only once proven — one scripted traversal with its invariants and a draw-call/frame-time assertion, not a sprawling new suite.

## Open questions for the owner

- Routine: wall-clock or scene-time schedule; reset on scene re-entry or not?
- Companion: is Adam's jetpack controller (from Part 1 / the player's current one) reusable as-is, or does it need its own tuning for a non-player body?
- Companion: how many predetermined-item actions does the temple scene need, and are there other scenes planned with a companion soon, which would argue for building this sooner rather than later?
