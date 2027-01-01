# Moon orbits and the story clock

> **[Agent note]** Plan, for the owner's review (2027-01-01; third version: the planet is **not** tidally locked). Extends [moons.md](moons.md) (its "fixed, no orbit" is superseded). Nothing built. World facts: [world.md](../../story/world.md).

## The setup (owner, 2027-01-01)

- The planet is a moon of a gas giant, **Big Moon**. It spins (**32 h day**) and orbits the giant (the **month**, *M*); not tidally locked. **Tiny Moon** orbits Big, in an orbit tilted **16°** to the planet's. Circular orbits, no seasons. Big's size stays (90°).
- The sun's path, and Big, lie on one great circle of the sky, the **ecliptic, 128° from the horizon** (52° to the horizontal, rising up and to the left); it follows from a site at latitude 38° on a planet without axial tilt. Moons travel up and left on it.
- **Spins** (their own day; the surface texture turns): Big 640 h, Tiny 16 h.
- **Time:** the clock doesn't move during play; it jumps between scenes by the time noted for each scene in the script. **0200 is day 1** (its time from the sun's place now); **0700 is 5 days later, same time of day**. The sun's place comes from the scene's time too. The owner's saved 0700 places (Big azimuth -155.2°, elevation 13.4°; Tiny -158.1°, 24°) anchor the phases.
- **Night is not a rule:** what the geometry gives (below).

## The model (values proposed by the agent, the owner agreed 2027-01-01; change freely)

- **Month** *M* = **120 h** (planet round Big). the 139.5 h between 0200 and 0700 is then 1⅙ months. (*M* must not divide 160 h or 32 h, or scenes would repeat.)
- **Sun:** one turn of the ecliptic per 32 h. **Big:** apparent period 1 / (1/32 − 1/*M*) ≈ 43.6 h; its phase (`phaseAuto`, built) cycles once per month.
- **Tiny:** 24 h round Big (5× the planet's orbit), its apparent path a great circle tilted 16° to the ecliptic. Its apparent period in the sky (against the 32 h rotation and the planet's own motion round Big) is worked out by the model and printed by the probe; the "about 26 h" said in chat was a rough guess, not checked. **In front of Big's face** while on the near half of its orbit (drawn over the disc, a speck: dark new, lit full); **hidden** on the far half.
- **Spin:** each disc's texture turns 360° × Δt / its spin (Big 640 h, Tiny 16 h).
- **Eclipse and night, from the geometry:** Big between us and the sun hides it (about 30 h per month at 90° across, with *M* = 120 h), the daylight dims to Big's glowing rim; the sun below the horizon is night, the planet then lit by Big's reflected light from Big's place, its strength from Big's phase.
- **One table:** a time per scene (0200…0700). The script carries the note (the owner's tag); the scene JSON holds the copy the game reads. A per-scene override stays for a shot composed by hand.
- **Frame:** the game's azimuth/elevation (azimuth 0 as `sunAzimuthDeg`'s); great circles of the local sky, no parallax.

## The times (agent's working, 2027-01-01; owner: "use 0700's time, snap the gap to the closest day that makes sense")

Clock: the 32 h day, noon = the sun at its highest on the ecliptic (52°); 16:00 on the 32 h clock. Angles are along the ecliptic, 11.25° per hour. The ecliptic goes through Big's saved 0700 place; its highest point is at azimuth -75.9°.

- **0100/0200 (flight sun, elevation 13.4°, azimuth -142.9°):** 5.8 h before noon, about 2.2 h after sunrise (10:13 on the 32 h clock). 0100 and 0200 are back to back: the same time.
- **0700 (landed sun, elevation 20°, azimuth -52°):** kept by its **elevation**, the low sun the scene is composed with: **5.7 h after noon** (21:43). (Taking the nearest point of the ecliptic instead gives 2.3 h after noon but a sun at 45°: shadows about half as long. Rejected.) Either way the sun's azimuth changes (to -2.4° at 5.7 h).
- **The gap:** the time of day differs by 11.5 h, so the gap is 11.5 h + whole days. **4 days 11.5 h (139.5 h, day 5 at 21:43)** is the closest to "5 days" that works: 5 days 11.5 h (171.5 h) puts Big in front of the sun at 0200, the eclipse running through 0300–0600 (about 30 h of dim daylight).
- **Big at those times** (month 120 h; illuminated share from its angle to the sun): **0200:** 79° behind the sun, 40% lit, **below the horizon** (it rises about 6 h later), Big's new phase 26 h earlier (0.8 of a planet day into the month). **0700:** 137° from the sun, **86% lit**, 13° up in the morning sky while the sun is low in the other half: Big rising as the sun sets. Assumes the planet orbits the giant the way it spins (Big then lags the sun); the other way round, the phases differ.

## Flexible scenes, and the time control (owner, 2027-01-01)

Scenes between 0050 and 0700 will be added and their times changed, so nothing is tied to the current scene list:
- **The table is data, keyed by scene id,** not by the script's numbers: a `"time": { "day": 1, "hour": 10.2 }` in each scene's JSON (day 1 = 0200's day, hours on the 32 h clock, noon = 16:00). A scene without one keeps the last time (the clock only moves between scenes, by what the script notes). The model reads that one value; adding or re-timing a scene is one line.
- **Setting the time by hand, in real time:** the Tuning panel's Moons folder gets **day and hour sliders** (and a scene's own time as the start). Moving them re-places the sun, Big (place and phase) and Tiny at once, and relights the scene (sun, shadows, sky). Buttons: *Save this time for the scene* (writes the scene JSON's `time`), *Revert* (the saved time). This replaces placing moons by hand: framing is chosen by choosing the time, and the places stay physically right. The old per-moon azimuth/elevation sliders stay as an override only.
- **Smoothness:** the places are a pure function of time, so scrubbing is continuous; the per-frame cost is a few vectors. The heavy parts are the sun's shadow camera and the sky's gradient following the sun, already per-frame today. Performance isn't a goal (dev only); smoothness is.
- **As a shot:** a scene (or a shot in the shot editor) can carry a **time span** (`"time": {…}, "timeTo": {…}`) eased over the shot: a time-lapse, the sun sweeping and the moons drifting. Not built in pass 2; it follows from the same function, planned as pass 2b if the owner wants it (agent: a drift of a few degrees is invisible, a full sweep is a visible effect; the shot editor would need a time track).

## Needs the owner

1. **Each scene's time,** 0300–0600 (0200 and 0700 are set above).
2. **Scene times vs. the phase:** near Big's new phase the sun is hidden for about a day; choose scene times knowing that (the probe will print Big's phase for each time).
3. Big's and Tiny's saved 0700 places must be **on** (Big) and **within 16° of** (Tiny) the ecliptic; the ecliptic is fixed by the 128° and the latitude, so the build checks it and reports; I'll ask before moving a saved place.

## Passes

1. **Clock and model:** `src/moons/orbit.ts` (pure functions: time → sun, Big, Tiny places, phases, spins), the times table, `tools/moon-orbit-probe.js` (0700's anchors; the sun's 32 h return; Big's apparent period and month; Tiny's 16° band; a table of each scene's sun, Big and Tiny places and Big's phase). No visible change yet.
2. **In the game:** scenes read their time; sun, Big, Tiny placed from it; spins in the shader; Tiny in front of / behind Big; the panel's Moons folder gets the day/hour sliders and the save / revert of *Flexible scenes* above (the by-hand sliders and *Save for this scene* stay as an override).
3. **Night and eclipse look:** Big's reflected light at night, the eclipse's rim, the sky, ambient and ice then.
4. **The planet shot (0050), its own pass** (notes below).

## Notes for 0050 (the planet shot; a separate pass)

- Big is a huge disc (about 90° across) next to the planet at a place that **depends on the time**, with a phase. From a camera near the planet it fills roughly the same angle whatever the camera's distance; the camera's view direction decides whether the giant fills the background or the shot shows stars.
- The shot's zoom (20 mm → 180 mm) and slow orbit: at 20 mm Big can fill the frame; at 180 mm a patch of its cloud bands lies behind the planet. The orbit's arc is the owner's composition (a parameter), and the time chosen sets Big's phase and the planet's lit side.
- The planet page keeps a fixed sun today (the night side shows as you orbit); it would take the time from the clock, with Big's disc and phase as in the game.
- The typewriter text reads *BMTM-640 B*: it reads as the giant being *A* (the owner's text; noted only).

## Conflicts with the docs (flagged)

- moons.md: "fixed by default, no orbit" is replaced by this plan.
- The scenes' suns are hand-set (landed 20°, -52°; flight 13.4°, -142.9°, on a circle tilted 24°, not 52°). Their lighting **will change** once the sun follows the ecliptic; the override keeps a composed shot as it is.

## Pass 3 plan: night and eclipse look (agent, 2027-01-01; owner approved, **built 2027-01-01, not tried by eye**)

> **[Agent note]** As built: `world.ts` (`updateWorld`: day = smoothstep of the sun's elevation −3°…8°; eclipse = Big within 45° of the sun, a tenth of the sun kept; Big's light = a shadowless directional light, 5% of the sun × Big's lit share × night; ambient to 12% at night; `nightLight.sky` dims the outside's own sky light and reflections in `terrain.ts`, which also lights with Big's light), `moons/moon.ts` (`night`: gradient dimmed, dusk band, stars, corona round Big), `moons-folder.ts` (*▶ play the clock* with a speed, *Show an eclipse*: `nextEclipse` in `orbit.ts`, the next conjunction with the sun ≥15° up; the first is day 15, noon; day slider to 120). Probes: `tools/moon-night-probe.js`, `tools/eclipse-probe.mjs`. Not done: the flight's ground shader keeps its own sun share (night there is the sky and ambient only); the corona not seen by eye; the interior's own lights aren't dimmed.

Owner, 2027-01-01: pass 2 approved, all scenes' lighting stays as it is. So pass 3 must **not change** the lighting of any scene whose sun is up (0200–0700 today: 10:12 and 21:42); it only adds what happens where the sun is **below the horizon** or **behind Big**.

1. **Sun floor out** (`world.ts setMoons`, the `Math.max(…, 3)`): the sun's elevation follows the clock. Below 0° its light fades to 0 over the last ~6° (twilight) and its shadow is off; no scene today is affected.
2. **Night light:** the sun's place is taken over by **Big's reflected light**: a dim directional light from Big's place, its strength = Big's lit share × a tuned maximum (`settings.bigLight*`, in the Moons folder); ambient and the sky gradient dim with the sun's height (twilight colours at the horizon, the stars from the planet shot's sky layer fading in). The ice keeps its blue.
3. **Eclipse:** while Big covers the sun, the sun's light dims to a tuned share (about 10%), the sky goes to a dusk orange/violet at the horizon, and the disc's rim glows (a ring on Big's edge, `moon.ts`).
4. **Check:** `tools/moon-night-probe.js` (scrub the clock: sun light 0 at night, Big's light on, the eclipse's dip; screenshots at noon, dusk, night, eclipse); the Moons folder's day/hour sliders show all of it live. No scene JSON changes.

**Needs the owner:** (a) does the flight's own sun (`terrain.ts`, the outside's light) follow the same night rule? *agent's view: yes.* (b) Stars: wanted at night? *agent: yes, the planet shot's.* (c) Go-ahead to build.
