// The tuning panel's *Moons* folder: where each moon sits in the scene being played (the scene's `sky` block).
// *Save for this scene* writes both moons' places into public/scenes/<scene>.json (dev server, vite.config.ts);
// *Revert* puts them back at their natural place: the moons are fixed (plan moons.md, no orbit), so that is
// the test page's saved default (moons.json). Scenes without a `sky` block have no moons: nothing to place.

import type GUI from 'three/addons/libs/lil-gui.module.min.js';
import type { MoonId, MoonSky } from './moon';
import moonsFile from './moons.json';

const NATURAL = moonsFile as unknown as Record<MoonId, { azimuth: number; elevation: number }>;
const IDS: MoonId[] = ['big', 'tiny'];
const NAMES: Record<MoonId, string> = { big: 'Big Moon', tiny: 'Tiny Moon' };

export function moonsFolder(gui: GUI, moons: MoonSky, scene: () => string | null): GUI {
  const folder = gui.addFolder('Moons (this scene)');
  // The readout: the scene's id, or the last action's result (until the scene changes).
  let message = '';
  let messageScene: string | null = null;
  const status = {
    get scene() {
      return scene() === messageScene && message ? message : (scene() ?? '');
    },
    set scene(_v: string) {},
  };
  folder.add(status, 'scene').name('scene').disable().listen();
  const say = (text: string) => {
    message = text;
    messageScene = scene();
  };
  // The sliders follow the scene: `.listen()` re-reads the moons' values each frame.
  for (const id of IDS) {
    const f = folder.addFolder(NAMES[id]);
    f.add(moons.moons[id], 'azimuth', -180, 180, 0.1).name('azimuth (°)').listen();
    f.add(moons.moons[id], 'elevation', 0, 90, 0.1).name('elevation (°)').listen();
    f.add(moons.moons[id], 'on').name('shown in this scene').disable().listen();
  }
  const actions = {
    save: async () => {
      const id = scene();
      if (!id) return;
      const place = (m: MoonId) => ({ azimuth: moons.moons[m].azimuth, elevation: moons.moons[m].elevation });
      const response = await fetch('/__scene-sky', { method: 'POST', body: JSON.stringify({ scene: id, moons: { big: place('big'), tiny: place('tiny') } }) });
      say(response.ok ? `${id}: saved` : `${id}: ${((await response.json()) as { error?: string }).error ?? 'not saved'}`);
      if (!response.ok) console.warn('[moons] not saved:', message);
    },
    revert: () => {
      for (const id of IDS) Object.assign(moons.moons[id], { azimuth: NATURAL[id].azimuth, elevation: NATURAL[id].elevation });
      say(`${scene() ?? ''}: back at the natural place (not saved)`);
    },
  };
  folder.add(actions, 'save').name('Save for this scene');
  folder.add(actions, 'revert').name('Revert to the natural place');
  return folder;
}
