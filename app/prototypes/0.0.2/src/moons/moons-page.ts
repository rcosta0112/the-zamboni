// moons.html: the moons' test scene (plan: doc/plans/features/moons.md, pass 1), dev only (not in the
// build). Dr. Green and the exterior only (the landed terrain, its hills, the sky, the fog, the sun):
// no ship. She is the game's own character (character.ts, physics on the terrain's hills) under the
// game's own camera and input: WASD / left stick to walk, Shift walks, C jumps, Space flies only with a
// jetpack (none here), click the page and the mouse / right stick looks (Esc frees the mouse). The game's
// third-person camera can't look far up, so **V** (or the panel) switches to a first-person *sky view* at
// her eyes: look anywhere, the wheel zooms like the binoculars (1x-10x). Every control has *save* (the
// value becomes the default, written to src/moons/moons.json through the dev server) and ↺ (back to it).
// `window.__moons` is the hook for probes.

import * as THREE from 'three/webgpu';
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import { settings } from '../settings';
import { createWorld, sunDegrees, updateWorld } from '../world';
import { Treadmill } from '../terrain';
import { loadModels } from '../model';
import { Character } from '../character';
import { FollowCamera } from '../camera';
import { Input } from '../input';
import { Physics } from '../physics';
import { createMoonSky, type MoonId, type MoonPreset, type SkyPreset } from './moon';
import { savedGui } from './saved-gui';

interface MoonsFile {
  scene: { sunElevation: number; sunAzimuth: number; haze: boolean; pixelRatio: number };
  sky: SkyPreset;
  big: MoonPreset;
  tiny: MoonPreset;
}

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const file = (await (await fetch('/__moons')).json()) as MoonsFile;
const defaults = clone(file);
const state = clone(file);

const canvas = document.getElementById('view') as HTMLCanvasElement;
const info = document.getElementById('info') as HTMLElement;
const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance', trackTimestamp: true });
await renderer.init();
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = settings.exposure;
renderer.setPixelRatio(state.scene.pixelRatio);

const scene = new THREE.Scene();
const follow = new FollowCamera(1);
const camera = follow.camera;
const world = createWorld(scene);
const treadmill = new Treadmill(scene, { x: 0, z: 0, belly: 0 }, world.floor, world.reflections, world.sun, world.bigLight);
await treadmill.set('ice-plain', 14697);

// Dr. Green: the game's character, her capsule on the terrain's hills (as main.ts does it).
const character = new Character();
scene.add(character.root);
character.position.set(0, treadmill.groundY(0, 0), 0);
const radius = 0.28;
const physics = await Physics.create({ radius, halfHeight: settings.zamboniHeight / 2 - radius }, character.position);
physics.setGround(treadmill.groundMesh(2500));
if (treadmill.nearRocks.length > 0) physics.addStaticConvex(treadmill.nearRocks);
follow.groundAt = (x, z) => treadmill.groundY(x, z);
try {
  const { models } = await loadModels();
  character.setModels(models);
} catch (err) {
  console.warn('[moons] Dr. Green not loaded (the capsule stays):', err);
}
const STEP = 1 / 60;
const input = new Input(canvas, () => (gui._closed ? gui.open() : gui.close()), () => undefined);

// The sky: the game's gradient with the moons mixed in, as the scene's background node.
const moonSky = createMoonSky(state.sky, { big: state.big, tiny: state.tiny }, { horizon: settings.skyHorizon, middle: settings.skyMiddle, middleAt: settings.skyMiddleAt, top: settings.skyTop });
scene.background = null;
scene.backgroundNode = moonSky.node;

const sunVector = new THREE.Vector3();
function applyState(): void {
  settings.sunElevationDeg = state.scene.sunElevation;
  settings.sunAzimuthDeg = state.scene.sunAzimuth;
  settings.haze = state.scene.haze;
  if (renderer.getPixelRatio() !== state.scene.pixelRatio) {
    renderer.setPixelRatio(state.scene.pixelRatio);
    resize();
  }
  const s = sunDegrees();
  const el = THREE.MathUtils.degToRad(s.elevation);
  const az = THREE.MathUtils.degToRad(s.azimuth);
  sunVector.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
  moonSky.apply(sunVector);
  moonSky.setFog(new THREE.Color(settings.hazeColor));
  dirty = true;
}
let dirty = true; // the baked discs are out of date
let bakedIn = 0;

// The camera: the game's orbit (on foot), or the sky view (first person at her eyes; V). Yaw and pitch are the
// game's (the orbit camera sits opposite its look direction; first person looks along -(yaw, pitch)).
const view = { skyView: false, zoom: 1, greenShown: true };
const eye = new THREE.Vector3();
/** Looks toward this azimuth and elevation (the moons' degrees), from the sky view. */
function look(azimuth: number, elevation: number, zoom = view.zoom): void {
  view.skyView = true;
  view.zoom = zoom;
  follow.yaw = THREE.MathUtils.degToRad(azimuth + 180);
  follow.pitch = -THREE.MathUtils.degToRad(elevation);
}
function lookAt(id: MoonId | 'horizon'): void {
  look(id === 'horizon' ? state.big.azimuth : state[id].azimuth, id === 'horizon' ? 3 : state[id].elevation);
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyV' && !e.repeat && !(e.target instanceof HTMLInputElement)) view.skyView = !view.skyView;
});
canvas.addEventListener('wheel', (e) => {
  if (!view.skyView) return;
  e.preventDefault();
  view.zoom = THREE.MathUtils.clamp(view.zoom * Math.exp(-e.deltaY * 0.0015), 1, 10);
}, { passive: false });

function resize(): void {
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// The panel.
// Wide: each control also carries the *save* and ↺ buttons, and some names are long.
const gui = new GUI({ title: 'Moons', width: Math.min(380, window.innerWidth * 0.4) });
gui.domElement.style.setProperty('--name-width', '38%');
const narrow = document.createElement('style');
narrow.textContent = '.lil-gui .controller.number input { width: 46px; flex: none; }';
document.head.appendChild(narrow);
gui.domElement.style.setProperty('--widget-height', '22px');
const saved = savedGui(defaults as never, applyState);
const sceneF = gui.addFolder('Scene');
saved.add(sceneF, state.scene, ['scene', 'sunElevation'], 2, 80, 0.1).name('sun elevation');
saved.add(sceneF, state.scene, ['scene', 'sunAzimuth'], -180, 180, 0.1).name('sun azimuth');
saved.add(sceneF, state.scene, ['scene', 'haze']).name('fog (haze)');
saved.add(sceneF, state.scene, ['scene', 'pixelRatio'], 0.5, 2, 0.5).name('pixel ratio');
const skyF = gui.addFolder('Sky: the wash-out');
saved.add(skyF, state.sky, ['sky', 'washMode'], 0, 2, 1).name('wash-out mode').domElement.title = '0 none · 1 air-mass wash-out · 2 the scene’s full fog';
saved.add(skyF, state.sky, ['sky', 'tau'], 0, 3, 0.005).name('moon haze (τ)');
saved.add(skyF, state.sky, ['sky', 'cap'], 0, 1, 0.01).name('cap');
saved.add(skyF, state.sky, ['sky', 'layerTop'], 0, 90, 0.5).name('layer top (°)').domElement.title = '0: off';
const bakeF = gui.addFolder('Disc');
saved.add(bakeF, state.sky, ['sky', 'live']).name('live shading');
saved.add(bakeF, state.sky, ['sky', 'nearest']).name('nearest-neighbour');
saved.add(bakeF, state.sky, ['sky', 'bakeSize'], 256, 2048, 256).name('bake size');
for (const id of ['big', 'tiny'] as const) {
  const p = state[id];
  const f = gui.addFolder(id === 'big' ? 'Big Moon' : 'Tiny Moon');
  const num = (key: keyof MoonPreset, min: number, max: number, step = 0.001, name?: string) => saved.add(f, p as never, [id, key], min, max, step).name(name ?? key);
  saved.add(f, p as never, [id, 'on']).name('shown');
  const pos = f.addFolder('Place and size');
  const n2 = (key: keyof MoonPreset, min: number, max: number, step = 0.01) => saved.add(pos, p as never, [id, key], min, max, step).name(key);
  n2('size', 0.5, 90, 0.1);
  n2('azimuth', -180, 180, 0.1);
  n2('elevation', -5, 89, 0.1);
  const ph = f.addFolder('Phase');
  saved.add(ph, p as never, [id, 'phaseAuto']).name('auto phase');
  saved.add(ph, p as never, [id, 'phase'], 0, 180, 0.5).name('manual angle').domElement.title = '0 full · 180 new';
  const surf = f.addFolder('Surface');
  for (const [key, min, max, step] of [['seed', 0, 100, 1], ['scale', 0.2, 12, 0.01], ['detail', 0, 12, 0.1], ['roughness', 0, 1, 0.001], ['lacunarity', 1, 4, 0.01], ['warp', 0, 1.5, 0.001], ['warpScale', 0, 6, 0.01], ['bandStretch', 0.2, 12, 0.01], ['bandAmount', 0, 1, 0.001], ['spin', -180, 180, 0.5]] as const)
    saved.add(surf, p as never, [id, key], min, max, step).name(key);
  const colours = f.addFolder('Colours');
  for (const i of [0, 1, 2, 3]) {
    saved.add(colours, p as never, [id, `stop${i}At`], 0, 1, 0.001).name(`stop ${i} at`);
    saved.addColor(colours, p as never, [id, `stop${i}Colour`]).name(`stop ${i}`);
  }
  const light = f.addFolder('Light');
  num('brightness', 0, 3, 0.001);
  num('floor', 0, 1, 0.001, 'dark side floor');
  num('terminator', 0.01, 1, 0.001);
  num('rim', 0, 3, 0.001, 'atmosphere rim');
  num('rimPower', 0.5, 10, 0.01);
  saved.addColor(light, p as never, [id, 'rimColour']).name('rim colour');
  num('limb', 0, 0.1, 0.0005, 'limb softness');
  light.close();
  for (const sub of [pos, ph, surf, colours, light]) sub.close();
  f.close();
}
gui.add({ revert: () => saved.revertAll() }, 'revert').name('revert everything');

// Measuring: the GPU time of a frame with the moons on and off, the bake, the compile.
const measured: { compileMs: number; bakeMs: number; gpuMsOn?: number; gpuMsOff?: number; wallMsOn?: number; wallMsOff?: number; moonsMs?: number; pixels?: string } = { compileMs: 0, bakeMs: 0 };
let sampler: { gpu: number[]; wall: number[] } | null = null;
/** The next `n` frames' means: the GPU timer's (0 without one) and the wall clock's (the browser's own frame cap applies: run the check with UNCAPPED=1). */
const frames = async (n: number): Promise<{ gpu: number; wall: number }> => {
  const taking = (sampler = { gpu: [], wall: [] });
  while (taking.wall.length < n) await new Promise((r) => setTimeout(r, 30));
  await new Promise((r) => setTimeout(r, 200)); // the GPU times resolve a little after their frames
  sampler = null;
  const mean = (a: number[]) => (a.length ? a.slice(0, n).reduce((x, y) => x + y, 0) / Math.min(n, a.length) : 0);
  return { gpu: mean(taking.gpu), wall: mean(taking.wall) };
};
async function measure(n = 60): Promise<typeof measured> {
  const before = [state.big.on, state.tiny.on];
  state.big.on = state.tiny.on = false;
  applyState();
  await frames(5);
  const off = await frames(n);
  [state.big.on, state.tiny.on] = before as [boolean, boolean];
  applyState();
  await frames(5);
  const on = await frames(n);
  measured.gpuMsOff = off.gpu;
  measured.gpuMsOn = on.gpu;
  measured.wallMsOff = off.wall;
  measured.wallMsOn = on.wall;
  measured.moonsMs = on.gpu ? on.gpu - off.gpu : on.wall - off.wall;
  measured.pixels = `${renderer.domElement.width}x${renderer.domElement.height}`;
  return measured;
}

applyState();
const compiling = performance.now();
await renderer.compileAsync(scene, camera);
measured.compileMs = Math.round(performance.now() - compiling);

(window as unknown as { __moons: unknown }).__moons = { state, defaults, view, lookAt, measure, measured, moonSky, renderer, camera, treadmill, scene, character, follow, input, physics, look, applyState, bake: () => (dirty = true), setLive: (v: boolean) => { state.sky.live = v; applyState(); } };

let accumulator = 0;
let last = performance.now();
let count = 0;
let since = last;
renderer.setAnimationLoop((now: number) => {
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  if (dirty && !state.sky.live) {
    dirty = false;
    void moonSky.bake(renderer).then((ms) => (measured.bakeMs = Math.round(ms * 10) / 10));
    bakedIn++;
  }
  // The game's loop: input, the fixed steps, her drawn between them, the camera.
  input.poll();
  accumulator += dt;
  let steps = 0;
  while (accumulator >= STEP && steps < 5) {
    character.update(STEP, input, follow.yaw, follow.pitch, physics, false);
    accumulator -= STEP;
    steps++;
  }
  if (steps === 5) accumulator = 0;
  character.render(accumulator / STEP);
  character.animate(dt);
  if (view.skyView) {
    eye.copy(character.root.position).y += settings.zamboniHeight * 0.9;
    follow.firstPerson(dt, input, eye, follow.baseFov / view.zoom);
  } else follow.update(dt, input, character.root.position, false);
  character.root.visible = view.greenShown && !view.skyView;
  camera.updateProjectionMatrix();
  updateWorld(world, scene, character.root.position, 0, 260, settings.shadowRangeLanded);
  treadmill.update(dt, camera);
  renderer.render(scene, camera);
  if (sampler) {
    const taking = sampler;
    taking.wall.push(dt * 1000);
    void renderer.resolveTimestampsAsync(THREE.TimestampQuery.RENDER).then(() => {
      if (renderer.info.render.timestamp) taking.gpu.push(renderer.info.render.timestamp);
    });
  }
  count++;
  if (now - since > 500) {
    const backend = (renderer.backend as { isWebGPUBackend?: boolean }).isWebGPUBackend ? 'WebGPU' : 'WebGL2';
    const gpu = renderer.info.render.timestamp;
    info.textContent = `${((count * 1000) / (now - since)).toFixed(0)} fps · ${backend} · ${gpu ? gpu.toFixed(2) + ' ms GPU' : 'no GPU timer'}\ncompile ${measured.compileMs} ms · bake ${measured.bakeMs} ms (${state.sky.bakeSize}², ${bakedIn}×)${state.sky.live ? ' · LIVE' : ''}\nWASD walk · C jump · click: mouse look · V: sky view (wheel zooms)${view.skyView ? ` · ${view.zoom.toFixed(1)}×` : ''}`;
    count = 0;
    since = now;
  }
});
