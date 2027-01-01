// The two moons (Big Moon, Tiny Moon) drawn in the sky's background node, and the sky they sit in
// (plan: doc/plans/features/moons.md, pass 1). A copy of the planet's generator (planet/planet.ts:
// `fbm`, `ramp`, `seedOffset` are imported, the planet itself is untouched), with its own presets
// (moons.json).
//
// - The sky is the game's gradient (world.ts: horizon → middle → top, Ease), computed per pixel from
//   the view direction, so the moons can be mixed in where they are.
// - A moon is an analytic sphere hit: the pixel's direction gives a point on the disc (x, y in -1..1);
//   its size is an angle. Its albedo is the procedural surface (`albedoNode`), either live (tuning) or
//   read from a disc baked once into a texture (the shipped path, `bake`). Lit by the sun with a
//   terminator and a floor of light; phase automatic (from the sun) or manual.
// - The air-mass wash-out: the moon mixes toward the sky at that pixel by 1 − exp(−τ / sin(elevation)),
//   worked out per pixel, so a low moon is hazier along its lower limb. Modes: none / wash-out / the
//   scene's full fog (a flat disc of fog colour: the comparison).
// - One shader, every mode a uniform: changing a value never recompiles.

import * as THREE from 'three/webgpu';
import {
  clamp,
  dot,
  exp,
  float,
  floor,
  Fn,
  fwidth,
  If,
  max,
  min,
  mix,
  mx_noise_vec3,
  normalize,
  positionLocal,
  pow,
  select,
  smoothstep,
  sqrt,
  step,
  texture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
} from 'three/tsl';
import { fbm, ramp, seedOffset } from '../planet/planet';

export interface MoonPreset {
  on: boolean;
  /** Its angular diameter (degrees). */
  size: number;
  /** Where it is: azimuth as the sun's (0 behind the starting camera, + to the right), elevation (degrees). */
  azimuth: number;
  elevation: number;
  /** Phase: from the sun's place (auto), or the phase angle `phase` (0 full, 90 half, 180 new). */
  phaseAuto: boolean;
  phase: number;
  seed: number;
  scale: number;
  detail: number;
  roughness: number;
  lacunarity: number;
  warp: number;
  warpScale: number;
  /** The surface noise stretched along the moon's equator (1 none): bands. `bandAmount`: its share. */
  bandStretch: number;
  bandAmount: number;
  /** The surface turned about the view axis (degrees). */
  spin: number;
  stop0At: number;
  stop0Colour: string;
  stop1At: number;
  stop1Colour: string;
  stop2At: number;
  stop2Colour: string;
  stop3At: number;
  stop3Colour: string;
  brightness: number;
  /** The dark side's light (0..1), the terminator's softness, the atmosphere rim. */
  floor: number;
  terminator: number;
  rim: number;
  rimPower: number;
  rimColour: string;
  /** The limb's softness, in disc radii (at least a pixel). */
  limb: number;
}

export interface SkyPreset {
  /** 0 none, 1 air-mass wash-out, 2 the scene's full fog. */
  washMode: number;
  tau: number;
  cap: number;
  /** The wash-out reaches zero at this elevation (degrees); 0: off. */
  layerTop: number;
  /** Live shading (tuning) or the baked disc (shipped). */
  live: boolean;
  /** Nearest-neighbour reading of the baked disc. */
  nearest: boolean;
  bakeSize: number;
}

export type MoonId = 'big' | 'tiny';

/** A scene's `sky` block (scenes.ts): the moons it shows, each with the values it sets over moons.json's defaults (its place, usually). No block: no moons. */
export interface SceneSky {
  /** The story clock (moons/orbit.ts): with it, moons without their own place in `moons` sit where the orbit model puts them. */
  time?: { day: number; hour: number };
  moons?: Partial<Record<MoonId, Partial<MoonPreset>>>;
}

const STOPS = [0, 1, 2, 3] as const;
const rad = THREE.MathUtils.degToRad;

type F = THREE.Node<'float'>;
type V3 = THREE.Node<'vec3'>;

function moonUniforms(p: MoonPreset) {
  const stop = (i: number) => ({ at: uniform(p[`stop${i}At` as 'stop0At']), colour: uniform(new THREE.Color(p[`stop${i}Colour` as 'stop0Colour'])) });
  return {
    on: uniform(1),
    m: uniform(new THREE.Vector3(0, 0, -1)),
    r: uniform(new THREE.Vector3(1, 0, 0)),
    u: uniform(new THREE.Vector3(0, 1, 0)),
    /** The light in the disc's frame: (right, up, toward the viewer). */
    light: uniform(new THREE.Vector3(0, 0, 1)),
    sinR: uniform(0.38),
    spin: uniform(new THREE.Vector2(1, 0)),
    /** The story clock's turn of the surface, (cos, sin): a rotation of where the disc is read (baked or live). */
    turn: uniform(new THREE.Vector2(1, 0)),
    seed: uniform(new THREE.Vector3()),
    seedWarp: uniform(new THREE.Vector3()),
    scale: uniform(p.scale),
    detail: uniform(p.detail),
    roughness: uniform(p.roughness),
    lacunarity: uniform(p.lacunarity),
    warp: uniform(p.warp),
    warpScale: uniform(p.warpScale),
    bandStretch: uniform(p.bandStretch),
    bandAmount: uniform(p.bandAmount),
    stops: STOPS.map(stop),
    brightness: uniform(p.brightness),
    floor: uniform(p.floor),
    terminator: uniform(p.terminator),
    rim: uniform(p.rim),
    rimPower: uniform(p.rimPower),
    rimColour: uniform(new THREE.Color(p.rimColour)),
    limb: uniform(p.limb),
  };
}
type MoonU = ReturnType<typeof moonUniforms>;

/** The surface's colour at a point of the disc (x, y in −1..1, the disc seen from the front). */
function albedoNode(u: MoonU, x: F, y: F): V3 {
  const xr = x.mul(u.spin.x).sub(y.mul(u.spin.y));
  const yr = x.mul(u.spin.y).add(y.mul(u.spin.x));
  const z = sqrt(max(float(1).sub(xr.mul(xr)).sub(yr.mul(yr)), 0));
  // Blender's "Generated" coordinates, as the planet's: the sphere's box mapped to 0..1.
  const p = vec3(xr, yr, z).mul(0.5).add(0.5).add(u.seed);
  const warp = mx_noise_vec3(p.add(u.seedWarp).mul(u.warpScale)).mul(u.warp);
  const q = p.add(warp).mul(u.scale);
  const plain = fbm(q, u.detail, u.roughness, u.lacunarity) as F;
  const qb = vec3(q.x.div(u.bandStretch), q.y, q.z.div(u.bandStretch));
  const banded = fbm(qb, u.detail, u.roughness, u.lacunarity) as F;
  const height = mix(plain, banded, u.bandAmount);
  return ramp<V3>(height, { at: u.stops.map((s) => s.at), value: u.stops.map((s) => s.colour) }, 'ease');
}

export interface MoonSky {
  /** `scene.backgroundNode`. */
  node: THREE.Node;
  readonly sky: SkyPreset;
  readonly moons: Record<MoonId, MoonPreset>;
  /** The story clock's turn of each moon's surface (degrees), and whether Tiny is on Big's far side (hidden by it). Set by the scene's time. */
  readonly clock: { turn: Record<MoonId, number>; tinyBehind: boolean };
  /** Pushes the presets' values into the uniforms; `sun`: the sun's direction (unit, world). */
  apply(sun: THREE.Vector3): void;
  /** Renders each moon's albedo into its disc texture (the baked path); returns the time it took (ms). */
  bake(renderer: THREE.WebGPURenderer): Promise<number>;
  /** The gradient's colours, when the game's sky settings change. */
  setGradient(horizon: string, middle: string, middleAt: number, top: string): void;
  /** The scene's fog colour (for wash-out mode 2). */
  setFog(colour: THREE.Color): void;
}

export function createMoonSky(sky: SkyPreset, moons: Record<MoonId, MoonPreset>, gradient: { horizon: string; middle: string; middleAt: number; top: string }): MoonSky {
  const g = {
    at: [uniform(0), uniform(gradient.middleAt), uniform(1)],
    colour: [uniform(new THREE.Color(gradient.horizon)), uniform(new THREE.Color(gradient.middle)), uniform(new THREE.Color(gradient.top))],
  };
  const fog = uniform(new THREE.Color());
  const su = {
    washMode: uniform(sky.washMode),
    tau: uniform(sky.tau),
    cap: uniform(sky.cap),
    layerTop: uniform(0),
    live: uniform(sky.live ? 1 : 0),
    nearest: uniform(sky.nearest ? 1 : 0),
    bakeSize: uniform(sky.bakeSize),
  };
  const uniforms: Record<MoonId, MoonU> = { big: moonUniforms(moons.big), tiny: moonUniforms(moons.tiny) };
  const targets: Record<MoonId, THREE.RenderTarget | null> = { big: null, tiny: null };
  // Each its own blank until the bake: nodes holding the same texture would be bound as one.
  const blank = () => {
    const t = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  };
  const discs: Record<MoonId, ReturnType<typeof texture>> = { big: texture(blank()), tiny: texture(blank()) };

  const layer = (id: MoonId, d: V3, below: V3, wash: F, washTo: V3): V3 => {
    const u = uniforms[id];
    const x = dot(d, u.r).div(u.sinR);
    const y = dot(d, u.u).div(u.sinR);
    const len = sqrt(x.mul(x).add(y.mul(y)));
    const pixel = max(fwidth(len), 1e-4);
    const cover = clamp(float(1).sub(len).div(max(pixel, u.limb)), 0, 1).mul(step(0, dot(d, u.m))).mul(u.on);
    // The surface's own day: the lookup turned about the disc's centre (the same as `spin`, and it works on the baked disc).
    const tx = x.mul(u.turn.x).sub(y.mul(u.turn.y));
    const ty = x.mul(u.turn.y).add(y.mul(u.turn.x));
    const out = below.toVar();
    If(cover.greaterThan(0), () => {
      const albedo = vec3(0).toVar();
      If(su.live.greaterThan(0.5), () => {
        albedo.assign(albedoNode(u, tx, ty));
      }).Else(() => {
        const coord = vec2(tx, ty).mul(0.5).add(0.5);
        const snapped = floor(coord.mul(su.bakeSize)).add(0.5).div(su.bakeSize);
        const sampled = discs[id].sample(select(su.nearest.greaterThan(0.5), snapped, coord)).level(float(0)) as unknown as THREE.Node<'vec4'>;
        albedo.assign(sampled.rgb);
      });
      const z = sqrt(max(float(1).sub(len.mul(len)), 0));
      const n = vec3(x, y, z);
      const lit = smoothstep(u.terminator.negate(), u.terminator, dot(n, u.light));
      const light = mix(u.floor, float(1), lit);
      const rim = pow(float(1).sub(z), u.rimPower).mul(u.rim).mul(mix(float(0.35), float(1), lit));
      const moon = albedo.mul(light).mul(u.brightness).add(u.rimColour.mul(rim));
      out.assign(mix(below, mix(moon, washTo, wash), cover));
    });
    return out;
  };

  const node = Fn(() => {
    const d = normalize(positionLocal);
    const dy = d.y;
    const skyColour = ramp<V3>(clamp(dy, 0, 1), { at: g.at, value: g.colour }, 'ease');
    // The wash-out, per pixel: the air mass along this direction.
    const air = min(float(1).sub(exp(su.tau.negate().div(max(dy, 0.02)))), su.cap);
    const layerFade = select(su.layerTop.greaterThan(0), float(1).sub(smoothstep(0, su.layerTop.mul(Math.PI / 180).sin(), dy)), float(1));
    const wash = select(su.washMode.lessThan(0.5), float(0), select(su.washMode.lessThan(1.5), air.mul(layerFade), float(1)));
    const washTo = mix(skyColour, fog, step(1.5, su.washMode));
    const big = layer('big', d, skyColour, wash, washTo);
    const both = layer('tiny', d, big, wash, washTo);
    return vec4(both, 1);
  })();

  const api: MoonSky = {
    node,
    sky,
    moons,
    clock: { turn: { big: 0, tiny: 0 }, tinyBehind: false },
    apply(sun) {
      su.washMode.value = sky.washMode;
      su.tau.value = sky.tau;
      su.cap.value = sky.cap;
      su.layerTop.value = sky.layerTop;
      su.live.value = sky.live ? 1 : 0;
      su.nearest.value = sky.nearest ? 1 : 0;
      su.bakeSize.value = sky.bakeSize;
      for (const id of ['big', 'tiny'] as const) {
        const p = moons[id];
        const u = uniforms[id];
        u.turn.value.set(Math.cos(rad(api.clock.turn[id])), Math.sin(rad(api.clock.turn[id])));
        u.on.value = p.on ? 1 : 0;
        const el = rad(Math.min(p.elevation, 89.5));
        const az = rad(p.azimuth);
        const m = u.m.value.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
        const r = u.r.value.copy(m).cross(new THREE.Vector3(0, 1, 0)).normalize();
        const up = u.u.value.copy(r).cross(m).normalize();
        u.sinR.value = Math.sin(rad(p.size / 2));
        // Phase: the angle at the moon between the sun and us (0 full: the sun opposite the moon).
        const alpha = p.phaseAuto ? Math.PI - Math.acos(THREE.MathUtils.clamp(sun.dot(m), -1, 1)) : rad(p.phase);
        let tx = sun.dot(r);
        let ty = sun.dot(up);
        const tl = Math.hypot(tx, ty);
        if (tl < 1e-4) [tx, ty] = [0, 1];
        else [tx, ty] = [tx / tl, ty / tl];
        if (id === 'tiny' && api.clock.tinyBehind) {
          // Behind Big: hidden while inside its disc.
          const bp = moons.big;
          const bm = new THREE.Vector3(Math.cos(rad(bp.elevation)) * Math.sin(rad(bp.azimuth)), Math.sin(rad(bp.elevation)), Math.cos(rad(bp.elevation)) * Math.cos(rad(bp.azimuth)));
          if (bp.on && Math.acos(THREE.MathUtils.clamp(bm.dot(m), -1, 1)) + rad(p.size / 2) < rad(bp.size / 2)) u.on.value = 0;
        }
        u.light.value.set(Math.sin(alpha) * tx, Math.sin(alpha) * ty, Math.cos(alpha));
        u.spin.value.set(Math.cos(rad(p.spin)), Math.sin(rad(p.spin)));
        u.seed.value.copy(seedOffset(p.seed, 0));
        u.seedWarp.value.copy(seedOffset(p.seed, 2));
        u.scale.value = p.scale;
        u.detail.value = p.detail;
        u.roughness.value = p.roughness;
        u.lacunarity.value = p.lacunarity;
        u.warp.value = p.warp;
        u.warpScale.value = p.warpScale;
        u.bandStretch.value = Math.max(p.bandStretch, 0.01);
        u.bandAmount.value = p.bandAmount;
        STOPS.forEach((i) => {
          u.stops[i]!.at.value = p[`stop${i}At` as 'stop0At'];
          u.stops[i]!.colour.value.set(p[`stop${i}Colour` as 'stop0Colour']);
        });
        u.brightness.value = p.brightness;
        u.floor.value = p.floor;
        u.terminator.value = Math.max(p.terminator, 1e-3);
        u.rim.value = p.rim;
        u.rimPower.value = p.rimPower;
        u.rimColour.value.set(p.rimColour);
        u.limb.value = p.limb;
      }
    },
    async bake(renderer) {
      const t0 = performance.now();
      const size = sky.bakeSize;
      for (const id of ['big', 'tiny'] as const) {
        const previous = targets[id];
        const rt = new THREE.RenderTarget(size, size, { type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: false });
        rt.texture.colorSpace = THREE.SRGBColorSpace;
        rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter;
        const material = new THREE.NodeMaterial();
        const at = uv();
        material.colorNode = vec4(albedoNode(uniforms[id], at.x.mul(2).sub(1), at.y.mul(2).sub(1)), 1);
        const quad = new THREE.QuadMesh(material);
        renderer.setRenderTarget(rt);
        quad.render(renderer);
        renderer.setRenderTarget(null);
        material.dispose();
        discs[id].value = rt.texture;
        targets[id] = rt;
        previous?.dispose();
      }
      const device = (renderer.backend as { device?: GPUDevice }).device;
      await device?.queue.onSubmittedWorkDone();
      return performance.now() - t0;
    },
    setGradient(horizon, middle, middleAt, top) {
      g.colour[0]!.value.set(horizon);
      g.colour[1]!.value.set(middle);
      g.at[1]!.value = middleAt;
      g.colour[2]!.value.set(top);
    },
    setFog(colour) {
      fog.value.copy(colour);
    },
  };
  return api;
}
