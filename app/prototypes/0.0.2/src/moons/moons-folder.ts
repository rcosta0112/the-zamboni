// The tuning panel's *Moons* folder: where each moon sits in the scene being played (the scene's `sky` block).
// *Save for this scene* writes both moons' places into public/scenes/<scene>.json (dev server, vite.config.ts);
// *Revert* puts them back at their natural place: the moons are fixed (plan moons.md, no orbit), so that is
// the test page's saved default (moons.json). Scenes without a `sky` block have no moons: nothing to place.

import type GUI from 'three/addons/libs/lil-gui.module.min.js';
import type { MoonId, MoonSky, SceneSky } from './moon';
import { DAY_H, nextEclipse, skyAt, T_0200 } from './orbit';
import moonsFile from './moons.json';

const NATURAL = moonsFile as unknown as Record<MoonId, { azimuth: number; elevation: number }>;
const IDS: MoonId[] = ['big', 'tiny'];
const NAMES: Record<MoonId, string> = { big: 'Big Moon', tiny: 'Tiny Moon' };

export function moonsFolder(gui: GUI, moons: MoonSky, scene: () => string | null, sky: () => SceneSky | null, apply: (sky: SceneSky | null) => void): GUI {
  const folder = gui.addFolder('Moons (this scene)');
  // The readout: the scene's id, or the last action's result (until the scene changes).
  let ready = false; // the clock's controls exist
  let message = '';
  let messageScene: string | null = null;
  const status = {
    get scene() {
      if (ready) {
        follow(); // runs every frame (.listen()): the clock follows the scene
        tick();
      }
      return scene() === messageScene && message ? message : (scene() ?? '');
    },
    set scene(_v: string) {},
  };
  folder.add(status, 'scene').name('scene').disable().listen();
  const say = (text: string) => {
    message = text;
    messageScene = scene();
  };
  // The story clock (plan moon-orbits.md): moving it places both moons from the orbit model at once. A scene's own time
  // is the start (the sliders follow the scene); a scene without one keeps the last.
  const clock = { day: T_0200.day, hour: T_0200.hour };
  let clockScene: string | null = null;
  const place = () => {
    const s = skyAt(clock);
    apply({ time: { day: clock.day, hour: clock.hour } }); // the moons, their turn and the sun, all from the clock
    bigLit.value = `${(s.big.lit * 100).toFixed(0)}% lit, ${s.big.elongation.toFixed(0)}� from the sun; Tiny ${s.tiny.front ? 'in front' : 'behind'}; sun ${s.sun.elevation.toFixed(0)}�`;
  };
  const bigLit = { value: '' };
  const follow = () => {
    if (clockScene === scene()) return;
    clockScene = scene();
    const t = sky()?.time;
    if (t) Object.assign(clock, t);
    hourCtl.updateDisplay();
    dayCtl.updateDisplay();
    if (t) place();
  };
  // Play: the clock runs by itself, `speed` story hours per real second (the sun and the moons move, the light follows).
  const play = { on: false, speed: 2 };
  let last = performance.now();
  const tick = () => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (!play.on) return;
    clock.hour += play.speed * dt;
    while (clock.hour >= DAY_H) {
      clock.hour -= DAY_H;
      clock.day += 1;
    }
    hourCtl.updateDisplay();
    dayCtl.updateDisplay();
    place();
  };
  const dayCtl = folder.add(clock, 'day', 1, 120, 1).name('day (1 = 0200)').onChange(place);
  const hourCtl = folder.add(clock, 'hour', 0, 32, 0.1).name('hour (32 h day, noon 16)').onChange(place);
  folder.add(bigLit, 'value').name('Big / Tiny').disable().listen();
  const playCtl = folder.add(play, 'on').name('▶ play the clock').onChange(() => (last = performance.now()));
  folder.add(play, 'speed', 0.1, 40, 0.1).name('play speed (story h / s)');
  const eclipse = () => {
    // The next eclipse with the sun high (Big covers it): one in about 4 months' conjunctions is seen in daylight.
    const h = nextEclipse(clock.day * DAY_H - DAY_H + clock.hour + 0.5);
    if (h === null) return say('no eclipse in sight');
    play.on = false;
    playCtl.updateDisplay();
    const t = skyAt(h);
    clock.day = Math.floor(h / DAY_H) + 1;
    clock.hour = Math.round((h - (clock.day - 1) * DAY_H) * 10) / 10;
    dayCtl.updateDisplay();
    hourCtl.updateDisplay();
    place();
    say(`eclipse: day ${clock.day}, ${clock.hour.toFixed(1)} h (sun ${t.sun.elevation.toFixed(0)}°)`);
  };
  folder.add({ eclipse }, 'eclipse').name('Show an eclipse');
  ready = true;
  // The sliders follow the scene: `.listen()` re-reads the moons' values each frame.
  for (const id of IDS) {
    const f = folder.addFolder(NAMES[id]);
    f.add(moons.moons[id], 'azimuth', -180, 180, 0.1).name('azimuth (°)').listen();
    f.add(moons.moons[id], 'elevation', 0, 90, 0.1).name('elevation (°)').listen();
    f.add(moons.moons[id], 'on').name('shown in this scene').disable().listen();
  }
  const actions = {
    saveTime: async () => {
      const id = scene();
      if (!id) return;
      const response = await fetch('/__scene-sky', { method: 'POST', body: JSON.stringify({ scene: id, time: { day: clock.day, hour: Math.round(clock.hour * 10) / 10 } }) });
      say(response.ok ? `${id}: time saved (the moons follow it)` : `${id}: ${((await response.json()) as { error?: string }).error ?? 'not saved'}`);
    },
    revert: () => {
      apply(sky());
      clockScene = null;
      follow();
      say(`${scene() ?? ''}: back at the saved sky (not saved)`);
    },
    save: async () => {
      const id = scene();
      if (!id) return;
      const place = (m: MoonId) => ({ azimuth: moons.moons[m].azimuth, elevation: moons.moons[m].elevation });
      const response = await fetch('/__scene-sky', { method: 'POST', body: JSON.stringify({ scene: id, moons: { big: place('big'), tiny: place('tiny') }, time: sky()?.time }) });
      say(response.ok ? `${id}: saved` : `${id}: ${((await response.json()) as { error?: string }).error ?? 'not saved'}`);
      if (!response.ok) console.warn('[moons] not saved:', message);
    },
    natural: () => {
      for (const id of IDS) Object.assign(moons.moons[id], { azimuth: NATURAL[id].azimuth, elevation: NATURAL[id].elevation });
      say(`${scene() ?? ''}: back at the natural place (not saved)`);
    },
  };
  folder.add(actions, 'saveTime').name('Save this time for the scene');
  folder.add(actions, 'revert').name('Revert to the scene as saved');
  folder.add(actions, 'save').name('Save these places (override)');
  folder.add(actions, 'natural').name('Moons.json place');
  return folder;
}
