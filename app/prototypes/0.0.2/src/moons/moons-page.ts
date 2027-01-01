// moons.html: the moons' test scene (plan: doc/plans/features/moons.md, pass 1), dev only (not in the
// build). Dr. Green and the exterior only (the landed terrain, its hills, the sky, the fog, the sun):
// no ship. Drag to look round, the wheel zooms like the binoculars (2x-10x). Every control has *save*
// (the value becomes the default, written to src/moons/moons.json through the dev server) and ↺ (back
// to it). `window.__moons` is the hook for probes.

import * as THREE from 'three/webgpu';
import GUI from 'three/addons/libs/lil-gui.module.min.js';
import { settings } from '../settings';
import { createWorld, sunDegrees, updateWorld } from '../world';
import { Treadmill } from '../terrain';
import { loadModels, type AnimatedModel } from '../model';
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
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 500);
const world = createWorld(scene);
const treadmill = new Treadmill(scene, { x: 0, z: 0, belly: 0 }, world.floor, world.reflections, world.sun);
await treadmill.set('ice-plain', 14697);

// Dr. Green, standing ahead of the camera with her back to it.
const green = new THREE.Group();
let greenModel: AnimatedModel | null = null;
try {
  const { models } = await loadModels();
  greenModel = models.zamboni;
  green.add(greenModel.object);
  scene.add(green);
} catch (err) {
  console.warn('[moons] Dr. Green not loaded:', err);
}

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

// Looking round: yaw as the moons' azimuth, pitch as their elevation; the wheel zooms.
const view = { yaw: 0, pitch: 8, zoom: 1, greenShown: true };
const BASE_FOV = 60;
const eye = new THREE.Vector3();
function lookAt(id: MoonId | 'horizon'): void {
  view.yaw = id === 'horizon' ? state.big.azimuth : state[id].azimuth;
  view.pitch = id === 'horizon' ? 5 : state[id].elevation;
}
lookAt('big');
let dragging = false;
canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointerup', () => (dragging = false));
canvas.addEventListener('pointermove', (e) => {
  if (!dragging) return;
  const k = (0.2 * BASE_FOV) / 60 / view.zoom;
  view.yaw -= e.movementX * k;
  view.pitch = THREE.MathUtils.clamp(view.pitch + e.movementY * k, -30, 89);
});
canvas.addEventListener('wheel', (e) => {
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
const gui = new GUI({ title: 'Moons' });
const saved = savedGui(defaults as never, applyState);
const viewF = gui.addFolder('View');
viewF.add(view, 'yaw', -360, 360, 0.1).listen();
viewF.add(view, 'pitch', -30, 89, 0.1).listen();
viewF.add(view, 'zoom', 1, 10, 0.01).listen();
viewF.add(view, 'greenShown').name('Dr. Green');
viewF.add({ go: () => lookAt('big') }, 'go').name('look at Big Moon');
viewF.add({ go: () => lookAt('tiny') }, 'go').name('look at Tiny Moon');
viewF.add({ go: () => lookAt('horizon') }, 'go').name('look at the horizon');
const sceneF = gui.addFolder('Scene');
saved.add(sceneF, state.scene, ['scene', 'sunElevation'], 2, 80, 0.1).name('sun elevation');
saved.add(sceneF, state.scene, ['scene', 'sunAzimuth'], -180, 180, 0.1).name('sun azimuth');
saved.add(sceneF, state.scene, ['scene', 'haze']).name('fog (haze)');
saved.add(sceneF, state.scene, ['scene', 'pixelRatio'], 0.5, 2, 0.5).name('pixel ratio');
const skyF = gui.addFolder('Sky: the wash-out');
saved.add(skyF, state.sky, ['sky', 'washMode'], 0, 2, 1).name('0 none · 1 air-mass · 2 full fog');
saved.add(skyF, state.sky, ['sky', 'tau'], 0, 3, 0.005).name('moon haze (τ)');
saved.add(skyF, state.sky, ['sky', 'cap'], 0, 1, 0.01).name('cap');
saved.add(skyF, state.sky, ['sky', 'layerTop'], 0, 90, 0.5).name('layer top (°, 0 off)');
const bakeF = gui.addFolder('Disc');
saved.add(bakeF, state.sky, ['sky', 'live']).name('live shading (tuning)');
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
  saved.add(ph, p as never, [id, 'phaseAuto']).name('auto (from the sun)');
  saved.add(ph, p as never, [id, 'phase'], 0, 180, 0.5).name('manual angle (0 full · 180 new)');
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

(window as unknown as { __moons: unknown }).__moons = { state, defaults, view, lookAt, measure, measured, moonSky, renderer, camera, treadmill, scene, green, applyState, bake: () => (dirty = true), setLive: (v: boolean) => { state.sky.live = v; applyState(); } };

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
  // The camera at the same spot; Dr. Green 3.5 m ahead on the ground, her back to it.
  const yaw = THREE.MathUtils.degToRad(view.yaw);
  const pitch = THREE.MathUtils.degToRad(view.pitch);
  const ahead = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  eye.set(0, treadmill.groundY(0, 0) + 1.7, 0);
  camera.position.copy(eye);
  camera.lookAt(eye.x + Math.cos(pitch) * ahead.x, eye.y + Math.sin(pitch), eye.z + Math.cos(pitch) * ahead.z);
  camera.fov = BASE_FOV / view.zoom;
  camera.updateProjectionMatrix();
  green.visible = view.greenShown;
  const gx = ahead.x * 3.5;
  const gz = ahead.z * 3.5;
  green.position.set(gx, treadmill.groundY(gx, gz), gz);
  green.rotation.y = yaw + Math.PI; // the model's front is toward +z: her back to the camera
  greenModel?.update(dt, 0, true, 1.2, 4);
  updateWorld(world, scene, green.position, 0, 260, settings.shadowRangeLanded);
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
    info.textContent = `${((count * 1000) / (now - since)).toFixed(0)} fps · ${backend} · ${gpu ? gpu.toFixed(2) + ' ms GPU' : 'no GPU timer'}\ncompile ${measured.compileMs} ms · bake ${measured.bakeMs} ms (${state.sky.bakeSize}², ${bakedIn}×)${state.sky.live ? ' · LIVE' : ''}`;
    count = 0;
    since = now;
  }
});
