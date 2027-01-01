// The scene, lit like Part 1's Blender scenes (Big Moon Tiny Moon, Models/Props/Camp Site 1.01.blend):
// - World (ambient light and background): a blue gradient by direction, light cyan at and below
//   the horizon to deep blue overhead (Blender ColorRamp, Ease interpolation, strength 1).
// - Sun: yellow, strength 7.5, low (~20°), near-sharp shadows.
// - Colour management: Filmic in Blender → AgX tone mapping here (three.js has no Filmic).
// Blender and three.js use the same light units here (sun irradiance, world radiance), so the
// values carry over directly.

import * as THREE from 'three/webgpu';
import { abs, color, float, fract, fwidth, max, min, mix, mx_fractal_noise_float, positionWorld, smoothstep, uniform, vec3 } from 'three/tsl';
import { settings } from './settings';
import moonsFile from './moons/moons.json';
import { skyAt } from './moons/orbit';
import { createMoonSky, type MoonId, type MoonPreset, type MoonSky, type SceneSky, type SkyPreset } from './moons/moon';

/** The moons' look: the defaults the test page saves (moons.json); a scene's `sky` block sets what differs (its places). */
const MOON_DEFAULTS = moonsFile as unknown as { sky: SkyPreset; big: MoonPreset; tiny: MoonPreset };
const sunVector = new THREE.Vector3();
const duskFog = new THREE.Color();

const FLOOR_SIZE = 400;

/** Blender world ColorRamp: position (0..1 of "up") → linear RGB. From the panel's *Sky* (`skyRamp`). */
let WORLD_RAMP: [number, [number, number, number]][] = skyRamp();
/** The panel's sky values the gradient was last built from. */
let builtFrom = skyKey();
/** Blender sun colour (linear). */
const SUN_COLOR = new THREE.Color().setRGB(0.993, 1.0, 0.377, THREE.LinearSRGBColorSpace);

/** Big's reflected light: a cold blue-white (linear). */
const BIG_LIGHT_COLOR = new THREE.Color().setRGB(0.55, 0.68, 1.0, THREE.LinearSRGBColorSpace);
/** Night and eclipse (plan moon-orbits.md pass 3): the share of the sun's light kept in an eclipse, of the ambient and of the sky at night. */
const ECLIPSE_SUN_SHARE = 0.1;
const NIGHT_AMBIENT = 0.12;
const NIGHT_SKY = 0.035;
/** Big's light at its strongest (full, high), as a share of the sun's intensity. */
const BIG_LIGHT_SHARE = 0.05;
/** Big's angular radius (degrees): inside it from the sun, the sun is covered. */
const BIG_RADIUS = 45;

/** What night and eclipse leave of the outside's own sky light (terrain.ts): 1 by day. Set each frame by `updateWorld`. */
export const nightLight = { sky: 1 };

const SNOW = 0xf3f7f9;

const gridOpacity = uniform(settings.showGrid ? 0.35 : 0);

export interface World {
  sun: THREE.DirectionalLight;
  /** Big's reflected light at night: dim, no shadow, from Big's place (intensity 0 by day). */
  bigLight: THREE.DirectionalLight;
  /** What the scene's clock says about the light (null: no clock, plain day): set by `setMoons`, used by `updateWorld`. */
  light: { sunElevation: number; elongation: number; bigElevation: number; bigAzimuth: number; bigLit: number } | null;
  ambient: THREE.HemisphereLight;
  /** The sky's background node: the gradient with the moons in it (moons/moon.ts). */
  moons: MoonSky;
  /** A scene's moons (its `sky` block), or none: the moons off. */
  setMoons(sky: SceneSky | null): void;
  /** The same gradient, for metal to reflect (see `reflections`). */
  reflections: THREE.DataTexture;
  /** The landed ground (hidden while the ship flies: terrain.ts has its own). */
  floor: THREE.Mesh;
}

/** The sun's colour: also what the room lights of sunlit rooms are tinted toward. */
export const sunColor: Readonly<THREE.Color> = SUN_COLOR;

export function createWorld(scene: THREE.Scene): World {
  // The world gradient, as the World is in Blender: the visible background, a node (the same ramp per pixel
  // from the view direction) so the moons can be mixed in where they are. Its lighting is the hemisphere light below.
  const moons = createMoonSky(
    { ...MOON_DEFAULTS.sky, live: false },
    { big: { ...MOON_DEFAULTS.big, on: false }, tiny: { ...MOON_DEFAULTS.tiny, on: false } },
    { horizon: settings.skyHorizon, middle: settings.skyMiddle, middleAt: settings.skyMiddleAt, top: settings.skyTop },
  );
  scene.background = null;
  scene.backgroundNode = moons.node;
  // The sun's places in settings before any scene's clock moved them (a scene without a time puts them back).
  const sunBefore = { e: settings.sunElevationDeg, a: settings.sunAzimuthDeg, fe: settings.flightSunElevationDeg, fa: settings.flightSunAzimuthDeg };
  const setMoons = (sky: SceneSky | null): void => {
    // The sun follows the story clock (plan moon-orbits.md); below the horizon its light fades out (`updateWorld`).
    const state = sky?.time ? skyAt(sky.time) : null;
    const sun = state ? state.sun : null;
    world.light = state ? { sunElevation: state.sun.elevation, elongation: state.big.elongation, bigElevation: state.big.elevation, bigAzimuth: state.big.azimuth, bigLit: state.big.lit } : null;
    settings.sunElevationDeg = settings.flightSunElevationDeg = sun ? sun.elevation : sunBefore.e;
    settings.sunAzimuthDeg = settings.flightSunAzimuthDeg = sun ? sun.azimuth : sunBefore.a;
    if (!sun) {
      settings.flightSunElevationDeg = sunBefore.fe;
      settings.flightSunAzimuthDeg = sunBefore.fa;
    }
    moons.clock.tinyBehind = sky?.time ? !skyAt(sky.time).tiny.front : false;
    for (const id of ['big', 'tiny'] as MoonId[]) {
      // A place written in the scene is an override; else the story clock's (when the scene has one).
      const timed = sky?.time ? skyAt(sky.time)[id] : undefined;
      const set = sky?.moons?.[id] ?? (timed ? { azimuth: timed.azimuth, elevation: timed.elevation } : undefined);
      Object.assign(moons.moons[id], MOON_DEFAULTS[id], set ?? {}, { on: set !== undefined });
      moons.clock.turn[id] = sky?.time ? skyAt(sky.time)[id].spin : 0;
    }
  };
  // For reflections on metal: the same gradient, wide enough for three's PMREM (it sizes its cube
  // from the texture's width; at 8 px it gave nothing). Not scene.environment: that would light
  // every material a second time. Only metallic materials get it (cutaway.ts), and metal has no
  // diffuse part, so nothing else changes.
  const reflections = worldGradientTexture(256, 128);

  // Ambient light from the same gradient. (scene.environment, with or without PMREM, didn't light
  // anything in this setup, so the diffuse part is computed directly: what matters for these matte
  // flat-colour materials.) Facing up: the cosine-weighted average of the sky gradient; facing
  // down: the cyan below the horizon. Intensity π turns Blender's world radiance into irradiance.
  const ambient = new THREE.HemisphereLight(upperHemisphereColor(), linearColor(WORLD_RAMP[0]![1]), Math.PI * settings.worldStrength);
  scene.add(ambient);

  // Distance haze (the floor is finite; this hides its edge).
  scene.fog = new THREE.Fog(new THREE.Color(settings.hazeColor), settings.hazeNear, settings.hazeFar);

  const sun = new THREE.DirectionalLight(SUN_COLOR, settings.sunIntensity);
  sun.castShadow = true;
  sun.shadow.mapSize.set(settings.shadowMapSize, settings.shadowMapSize);
  sun.shadow.radius = 1.5; // the Blender sun's angle is 0.5°: nearly sharp shadows
  const s = sun.shadow.camera;
  s.near = 1;
  s.far = 80;
  sun.shadow.bias = SHADOW_BIAS;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR_SIZE, FLOOR_SIZE), snowMaterial(positionWorld.xz));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const bigLight = new THREE.DirectionalLight(BIG_LIGHT_COLOR, 0);
  scene.add(bigLight, bigLight.target);
  const world: World = { sun, bigLight, light: null, ambient, moons, setMoons, reflections, floor };
  return world;
}

/**
 * Per frame: keep the sun's shadow area on the character; apply tuning. `insideAmount` (0..1): how
 * far she is inside the ship, where the world's blue light is turned down (it has no way in but the
 * windows, and it made the rooms too blue; owner, 2026-10-12).
 */
/** The sun's elevation and direction now (degrees): the flight's while the ship flies. */
/** The sun's shadow depth bias with its shadow camera's far plane at 80 m (`updateWorld` scales it with the far plane). */
const SHADOW_BIAS = -0.0005;

export function sunDegrees(): { elevation: number; azimuth: number } {
  return settings.shipFlying
    ? { elevation: settings.flightSunElevationDeg, azimuth: settings.flightSunAzimuthDeg }
    : { elevation: settings.sunElevationDeg, azimuth: settings.sunAzimuthDeg };
}

/**
 * @param sunBack how far back along the sun the shadow camera sits (m): what can cast onto her
 *   surroundings. The ship needs 30; the landed scene's big rocks 260 (a 190 m rock's top is about
 *   210 m back at the sun's 20°). The depth bias is scaled with it, so it stays the same in metres.
 * @param outdoors the shadow square's half-width outside (m): `shadowRangeOutdoors`, or the landed
 *   scene's `shadowRangeLanded`.
 */
export function updateWorld(world: World, scene: THREE.Scene, target: THREE.Vector3, insideAmount: number, sunBack = 30, outdoors = settings.shadowRangeOutdoors): void {
  const sunAt = sunDegrees();
  const el = THREE.MathUtils.degToRad(sunAt.elevation);
  const az = THREE.MathUtils.degToRad(sunAt.azimuth);
  const dist = sunBack;
  // Past her, deep enough for the ground the square reaches away from the sun (at a low sun that's
  // far: the square's edge over 1 / tan(elevation) of its half-width along the ground); 50 m at least.
  const r = THREE.MathUtils.lerp(outdoors, settings.shadowRangeIndoors, insideAmount);
  const far = Math.ceil(sunBack + Math.max(50, r / Math.tan(Math.max(el, 0.1))));
  if (world.sun.shadow.camera.far !== far) {
    world.sun.shadow.camera.far = far;
    world.sun.shadow.bias = (SHADOW_BIAS * 80) / far;
    world.sun.shadow.camera.updateProjectionMatrix();
  }
  world.sun.position.set(
    target.x + Math.cos(el) * Math.sin(az) * dist,
    target.y + Math.sin(el) * dist,
    target.z + Math.cos(el) * Math.cos(az) * dist,
  );
  world.sun.target.position.copy(target);
  // Day, twilight, night and eclipse from the scene's clock: the sun's light fades over its last degrees above the
  // horizon (no scene today is that low), an eclipse keeps a tenth of it; Big's light, the ambient and the sky follow.
  const L = world.light;
  const day = L ? THREE.MathUtils.smoothstep(L.sunElevation, -3, 8) : 1;
  const eclipse = L ? 1 - THREE.MathUtils.smoothstep(L.elongation, BIG_RADIUS - 6, BIG_RADIUS + 2) : 0; // 1: Big covers the sun
  const sunShare = day * (1 - eclipse * (1 - ECLIPSE_SUN_SHARE));
  const night = 1 - day;
  world.sun.intensity = settings.sunIntensity * sunShare;
  nightLight.sky = THREE.MathUtils.lerp(NIGHT_AMBIENT, 1, day) * (1 - eclipse * 0.7);
  if (L) {
    const bel = THREE.MathUtils.degToRad(L.bigElevation);
    const baz = THREE.MathUtils.degToRad(L.bigAzimuth);
    world.bigLight.position.set(target.x + Math.cos(bel) * Math.sin(baz) * 30, target.y + Math.sin(bel) * 30, target.z + Math.cos(bel) * Math.cos(baz) * 30);
    world.bigLight.target.position.copy(target);
    world.bigLight.intensity = settings.sunIntensity * BIG_LIGHT_SHARE * L.bigLit * night * THREE.MathUtils.smoothstep(L.bigElevation, -4, 6);
  } else world.bigLight.intensity = 0;
  const dimmed = THREE.MathUtils.lerp(NIGHT_SKY, 1, day) * (1 - eclipse * 0.85);
  const moons = world.moons.night;
  moons.dim = dimmed;
  moons.stars = Math.max(night, eclipse * 0.6);
  moons.dusk = L ? Math.max(eclipse, 1 - Math.abs(THREE.MathUtils.smoothstep(L.sunElevation, -8, 6) * 2 - 1)) : 0;
  moons.corona = eclipse;
  // The shadow map: its size, and the square around her that it covers: sharp indoors, wider
  // outdoors so the ship's shadow is seen from further away. One texel is 2 × range / size (1.2 cm at
  // 4096 and 25 m): the size of the steps on a shadow's edge.
  const shadow = world.sun.shadow;
  if (shadow.mapSize.x !== settings.shadowMapSize) {
    shadow.mapSize.set(settings.shadowMapSize, settings.shadowMapSize);
    shadow.map?.dispose();
    shadow.map = null;
  }
  if (shadow.camera.right !== r) {
    shadow.camera.left = -r;
    shadow.camera.right = r;
    shadow.camera.top = r;
    shadow.camera.bottom = -r;
    shadow.camera.updateProjectionMatrix();
  }
  world.ambient.intensity = Math.PI * settings.worldStrength * THREE.MathUtils.lerp(1, settings.worldIndoors, insideAmount) * THREE.MathUtils.lerp(NIGHT_AMBIENT, 1, day) * (1 - eclipse * 0.7);
  scene.backgroundIntensity = settings.skyStrength; // the gradient is dimmed in its own shader (`night`), so the moons and stars stay bright
  // The moons: lit by this sun (their phase), their wash-out following the scene's haze.
  world.moons.sky.washMode = settings.haze ? MOON_DEFAULTS.sky.washMode : 0;
  world.moons.apply(sunVector.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)));
  scene.environmentIntensity = settings.metalReflections; // no scene.environment: this scales the metals' envNode

  const f = scene.fog as THREE.Fog;
  f.near = settings.haze ? settings.hazeNear : 1e6;
  f.far = settings.haze ? settings.hazeFar : 1e6 + 1;
  f.color.set(settings.hazeColor).multiplyScalar(settings.skyStrength * dimmed);
  f.color.lerp(duskFog.set(1, 0.36, 0.1).multiplyScalar(0.55 * dimmed), moons.dusk * 0.6); // the horizon's dusk, in the haze too // as bright as the sky behind it
  gridOpacity.value = settings.showGrid ? 0.35 : 0;

  // The panel's sky changed: the gradient again, in the background, the reflections and the ambient light.
  const key = skyKey();
  if (key !== builtFrom) {
    builtFrom = key;
    WORLD_RAMP = skyRamp();
    world.moons.setGradient(settings.skyHorizon, settings.skyMiddle, settings.skyMiddleAt, settings.skyTop);
    fillGradient(world.reflections);
    world.ambient.color.copy(upperHemisphereColor());
    world.ambient.groundColor.copy(linearColor(WORLD_RAMP[0]![1]));
  }
}

function skyKey(): string {
  return `${settings.skyHorizon} ${settings.skyMiddle} ${settings.skyMiddleAt} ${settings.skyTop}`;
}

/** The ramp from the panel's sky colours (sRGB hex → linear). */
function skyRamp(): [number, [number, number, number]][] {
  const rgb = (hex: string): [number, number, number] => {
    const c = new THREE.Color(hex);
    return [c.r, c.g, c.b];
  };
  const middle = THREE.MathUtils.clamp(settings.skyMiddleAt, 0.001, 0.999);
  return [
    [0.0, rgb(settings.skyHorizon)],
    [middle, rgb(settings.skyMiddle)],
    [1.0, rgb(settings.skyTop)],
  ];
}

function linearColor([r, g, b]: [number, number, number]): THREE.Color {
  return new THREE.Color().setRGB(r, g, b, THREE.LinearSRGBColorSpace);
}

/** Cosine-weighted average radiance of the upper hemisphere: what a surface facing straight up receives. */
function upperHemisphereColor(): THREE.Color {
  const steps = 256;
  let r = 0;
  let g = 0;
  let b = 0;
  let weight = 0;
  for (let i = 0; i < steps; i++) {
    const el = ((i + 0.5) / steps) * (Math.PI / 2); // elevation 0..90°
    const w = Math.sin(el) * Math.cos(el); // cos(angle to the normal) × solid-angle factor
    const c = ramp(Math.sin(el));
    r += c[0] * w;
    g += c[1] * w;
    b += c[2] * w;
    weight += w;
  }
  return linearColor([r / weight, g / weight, b / weight]);
}

/** Evaluate the Blender ColorRamp (Ease interpolation) at t. */
function ramp(t: number): [number, number, number] {
  const stops = WORLD_RAMP;
  if (t <= stops[0]![0]) return stops[0]![1];
  for (let i = 1; i < stops.length; i++) {
    const [p1, c1] = stops[i]!;
    const [p0, c0] = stops[i - 1]!;
    if (t <= p1) {
      let k = (t - p0) / (p1 - p0);
      k = k * k * (3 - 2 * k); // Ease
      return [c0[0] + (c1[0] - c0[0]) * k, c0[1] + (c1[1] - c0[1]) * k, c0[2] + (c1[2] - c0[2]) * k];
    }
  }
  return stops[stops.length - 1]![1];
}

/** Equirectangular texture of the world gradient: the ramp is driven by the direction's height (Blender's Z). */
function worldGradientTexture(w: number, h: number): THREE.DataTexture {
  const tex = new THREE.DataTexture(new Float32Array(w * h * 4), w, h, THREE.RGBAFormat, THREE.FloatType);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.LinearSRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  fillGradient(tex);
  return tex;
}

/** Writes the current ramp into a gradient texture (its reflections' PMREM is rebuilt from `needsUpdate`). */
function fillGradient(tex: THREE.DataTexture): void {
  const { width: w, height: h } = tex.image;
  const data = tex.image.data as Float32Array;
  for (let y = 0; y < h; y++) {
    // Data row 0 is the bottom of the equirect (straight down): elevation −90° … +90°.
    const elevation = ((y + 0.5) / h - 0.5) * Math.PI;
    const [r, g, b] = ramp(Math.max(0, Math.sin(elevation)));
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 1;
    }
  }
  tex.needsUpdate = true;
}

/** Near-white snow with very faint large-scale variation, plus an optional faint grid. `at`: where on the snow a point is (m). */
function snowMaterial(at: THREE.Node<'vec2'>): THREE.MeshStandardNodeMaterial {
  const variation = mx_fractal_noise_float(vec3(at.mul(0.08), 0), 3, 2.0, 0.5);
  const base = mix(color(SNOW), color(0xe4eef3), smoothstep(-0.4, 0.6, variation).mul(0.6));

  const lines = (spacing: number) => {
    const coord = at.div(spacing);
    const d = abs(fract(coord.sub(0.5)).sub(0.5)).div(fwidth(coord));
    return float(1).sub(min(min(d.x, d.y), 1));
  };
  const grid = max(lines(1).mul(0.4), lines(10)).mul(gridOpacity);

  const material = new THREE.MeshStandardNodeMaterial({ roughness: 0.92, metalness: 0 });
  material.colorNode = mix(base, color(0x7f93a0), grid);
  return material;
}
