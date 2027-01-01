# World

- Smartphones are called **comms**.
- "Comms" is a word with multiple meanings (the device, and the radio channel the crew talk over).
- Adam's bodies are taller than the humans, with similar articulation points. They're made of isolated solid blocks: there's no mesh distortion when they move.
- Each crew member (except Adam) has at least two outfits: a jumpsuit indoors and a parka outdoors. Each wears the jumpsuit a bit differently, and it has a name tag.
- The jumpsuit and sneakers are indoor clothes: the crew wear them while the ship is flying. Parkas (and boots) are for going outside when the ship lands. That's what normally happens, not a rule: there can be exceptions. Dr. Green keeps her parka, boots and sneakers in her locker (the left one in the crew quarters). (2026-10-21)
- Some of the planet is ice and snow, and some of it is rocky.
- The Zamboni's small side door, in the cargo hold, is hinged at the bottom. Open, it rests on the ground and works as a ramp (it has steps on its inside).
- The roof hatch may get an unfolding ladder, or none: the crew have jetpacks.
- The roof hatch is two hatches: the top one flips open (up), the bottom one flips down.
- The jetpacks hang on a rack in the cargo hold. The ones on the rack have straps; the one a character wears doesn't show them. A crew member takes one from the rack to fly, and can take it off again. (2026-10-14)
- **Dr. Green always uses the bottom right jetpack on the rack** (as seen from the cargo hold). Some scenes have fewer than four jetpacks on the rack, for story reasons; when another character takes one, it's never that one. (2026-10-22) How the game handles it: [the jetpack rack](../features/interaction.md#the-jetpack-rack).

> **[Agent comment]** "Comms" is already used in the script for the crew's radio/intercom: Ogawa speaks *(over the comms)* in the Opening, and in Blue runs away he says "Can't hail them on the comms. It's the same channel for both units." So "the comms" might mean the network and "a comm" the device, or both might be the same thing. The UE prototype's crew quarters also has a model called "comms". (2026-10-08)
- The crew quarters' lockers: the one on the right is Dr. Kaufman's; the locker in the cargo hold is Dr. Ogawa's. Dr. Green won't open them ("That's Dr. Kaufman's locker. I shouldn't open it."). (2026-10-21)
- Dr. Ogawa doesn't have a bed: he sleeps on a mat in engineering. There should be a scene where we can see that. (2026-10-21)
- Adam has no locker, and should complain about it: they don't wear clothes, but they do like to collect things. (2026-10-21)

> **[Agent comment]** The two notes above came as "a note on the story file"; they're here because `world.md` is the story file the agent may write to. If they belong in `cast.md` or `storyline.md` instead, say so and they'll move (rule 1). Which crew locker is "the one on the right" was read as seen from inside the crew quarters, facing the lockers: `crew-locker-door-2`. (2026-10-21)
- **Engineering is also the lab**, where Dr. Kaufman works: the crew use both names in dialogue. Outside dialogue (docs, code) it's always *engineering*. (2026-10-22)
- **The sensor array** is the contraption on engineering's ceiling. (2026-10-22)
- **The viewport** is the window in engineering (it opens from a lever). (2026-10-22)
- **The pilot sits on the left** of the cockpit's two front seats (the standard); the copilot, Dr. Green, on the right. (2026-10-22)
- **The ship flies over more than ice:** probably a rocky plain with distant mountains, green plains, and the ocean. (2026-10-22)
- **The planet is large:** the crew can't travel all of it, and don't need to. (2026-11-23)
- **The region the crew explore is the one seen at the end of the planet shot (0050).** (2026-11-24)
> **[Agent comment]** Worked out from the shot's last frame: centred at north–south 74°, east–west 199.5° (meridian 111.4°), quadrant `04A-0C7`, about 16° north of the equator; the frame is about 117° of the globe wide.
- **Adam is the co-pilot and the navigator** in most scenes (one person, two bodies): that's why Dr. Green asks them to set the course. Adam is also **the backup pilot** who flies the ship when she doesn't. (2026-11-23)
- **The planet has two moons, Big Moon and Tiny Moon** (Part 1's), both in the sky of the outdoor scenes. (2027-01-01)
> **[Agent comment]** Built from the owner's request for the game's sky: Big Moon fills most of the screen when looked at straight on (about 45° across), Tiny Moon is a small marble (about 3.5°); fixed in the sky, lit by the sun, hazier near the horizon. Their places are a per-scene `sky` block; [plan](../plans/features/moons.md).
- **The planet is itself a moon of a gas giant, and the giant is "Big Moon"** (called a moon because that is how it looks from the surface). The planet is **not tidally locked**: it spins (32-hour day) and orbits the giant, so Big Moon crosses the sky and goes through phases. **Tiny Moon orbits Big** (a sibling of the planet). Big Moon's size in the sky is left as it is (about 90°). Night is whatever the geometry gives, not a rule. (2027-01-01)
> **[Agent comment]** The owner first chose a tidal lock (Big fixed in the sky), then dropped it the same day (2027-01-01). Model and how it looks: [moon-orbits.md](../plans/features/moon-orbits.md) (being rewritten).
