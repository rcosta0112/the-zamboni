// The moons' orbits and the story clock: a pure function of time (no three.js, no DOM).
// Plan: doc/plans/features/moon-orbits.md. Frame: the game's azimuth/elevation (azimuth as `sunAzimuthDeg`'s,
// direction (cos el sin az, sin el, cos el cos az)); great circles of the local sky, no parallax.

/** A time on the story clock: `day` 1 is 0200's day; `hour` is on the 32 h day, noon = 16. */
export interface StoryTime {
  day: number;
  hour: number;
}
export interface Place {
  azimuth: number;
  elevation: number;
}
export interface MoonState extends Place {
  /** Degrees, for the texture's turn (its own day). */
  spin: number;
}
export interface SkyState {
  /** Hours since day 1, hour 0. */
  hours: number;
  sun: Place;
  big: MoonState & { elongation: number; lit: number };
  tiny: MoonState & { front: boolean; distFromEcliptic: number };
}

// --- constants (agent's values, owner agreed 2027-01-01) ---
export const DAY_H = 32;
export const MONTH_H = 120;
export const TINY_ORBIT_H = 24;
export const BIG_SPIN_H = 640;
export const TINY_SPIN_H = 16;
export const ECLIPTIC_TILT = 52; // degrees to the horizontal
export const ECLIPTIC_TOP_AZIMUTH = -75.9; // where it is highest
export const TINY_TILT = 16; // degrees, Tiny's apparent path to the ecliptic
export const TINY_AMPLITUDE = 35; // degrees: how far Tiny swings from Big's centre (agent's value)
/** 0700's anchors: the story clock and the owner's saved places (landed.json). */
export const T_0700: StoryTime = { day: 5, hour: 21.7 };
export const T_0200: StoryTime = { day: 1, hour: 10.2 };
export const BIG_0700: Place = { azimuth: -155.2, elevation: 13.4 };
export const TINY_0700: Place = { azimuth: -158.1, elevation: 24 };

type V = [number, number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a: V, x: number, b: V, y: number): V => [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y];
const unit = (a: V): V => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};
const toVec = (p: Place): V => [Math.cos(rad(p.elevation)) * Math.sin(rad(p.azimuth)), Math.sin(rad(p.elevation)), Math.cos(rad(p.elevation)) * Math.cos(rad(p.azimuth))];
const toPlace = (v: V): Place => ({ azimuth: deg(Math.atan2(v[0], v[2])), elevation: deg(Math.asin(Math.max(-1, Math.min(1, v[1])))) });
const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

// The ecliptic: p(φ) = cos φ · H + sin φ · T, H its highest point, T horizontal (azimuth increasing with φ).
const azH = rad(ECLIPTIC_TOP_AZIMUTH);
const H: V = [Math.cos(rad(ECLIPTIC_TILT)) * Math.sin(azH), Math.sin(rad(ECLIPTIC_TILT)), Math.cos(rad(ECLIPTIC_TILT)) * Math.cos(azH)];
const T: V = [Math.cos(azH), 0, -Math.sin(azH)];
const N: V = cross(H, T); // the ecliptic's pole (up)
const onEcliptic = (phi: number): V => mix(H, Math.cos(rad(phi)), T, Math.sin(rad(phi)));
const eclipticAngle = (v: V) => deg(Math.atan2(dot(v, T), dot(v, H)));

/** A place's distance from the ecliptic, degrees. */
export const eclipticDistance = (p: Place) => deg(Math.asin(Math.abs(dot(toVec(p), N))));

/** Hours since day 1, hour 0. */
export const hoursOf = (t: StoryTime) => (t.day - 1) * DAY_H + t.hour;
export const timeOf = (hours: number): StoryTime => ({ day: Math.floor(hours / DAY_H) + 1, hour: hours - Math.floor(hours / DAY_H) * DAY_H });

const SUN_RATE = 360 / DAY_H; // deg/h along the ecliptic
const BIG_RATE = 360 / DAY_H - 360 / MONTH_H; // Big lags the sun by one turn per month
const TINY_RATE = 360 / TINY_ORBIT_H - 360 / MONTH_H; // Tiny's angle round Big as seen from the planet

const H7 = hoursOf(T_0700);
const bigPhi7 = eclipticAngle(toVec(BIG_0700));
const eclipticTangent = (phi: number): V => mix(H, -Math.sin(rad(phi)), T, Math.cos(rad(phi)));
// Tiny's swing angle at 0700: its saved place's offset from Big along the ecliptic (on the near side).
const tinyAlpha7 = (() => {
  const b = toVec(BIG_0700);
  const e = eclipticTangent(bigPhi7);
  return deg(Math.atan2(dot(toVec(TINY_0700), e), dot(toVec(TINY_0700), b)));
})();
const tinyTheta7 = deg(Math.asin(Math.max(-1, Math.min(1, tinyAlpha7 / TINY_AMPLITUDE))));

export function skyAt(time: StoryTime | number): SkyState {
  const hours = typeof time === 'number' ? time : hoursOf(time);
  const sunPhi = (hours - DAY_H / 2) * SUN_RATE; // noon = the sun at the top
  const sunV = onEcliptic(sunPhi);
  const bigPhi = bigPhi7 + BIG_RATE * (hours - H7);
  const bigV = onEcliptic(bigPhi);
  // Tiny: swings along a great circle through Big tilted TINY_TILT to the ecliptic; front while on the near half.
  const theta = tinyTheta7 + TINY_RATE * (hours - H7);
  const e = eclipticTangent(bigPhi);
  const d = unit(mix(e, Math.cos(rad(TINY_TILT)), N, Math.sin(rad(TINY_TILT))));
  const alpha = rad(TINY_AMPLITUDE * Math.sin(rad(theta)));
  const tinyV = mix(bigV, Math.cos(alpha), d, Math.sin(alpha));
  const elong = deg(Math.acos(Math.max(-1, Math.min(1, dot(sunV, bigV)))));
  return {
    hours,
    sun: toPlace(sunV),
    big: { ...toPlace(bigV), spin: (360 * hours / BIG_SPIN_H) % 360, elongation: elong, lit: (1 - Math.cos(rad(elong))) / 2 },
    tiny: { ...toPlace(tinyV), spin: (360 * hours / TINY_SPIN_H) % 360, front: Math.cos(rad(theta)) > 0, distFromEcliptic: deg(Math.asin(Math.abs(dot(tinyV, N)))) },
  };
}
export { wrap as wrapDegrees };

/**
 * The next conjunction of Big and the sun after `from` (hours since day 1, hour 0): the sun at least `minSun` degrees up,
 * so the eclipse is seen (about one in four falls at night or at the horizon). Big covers the sun within its radius (45°).
 * Null if none in 60 days.
 */
export function nextEclipse(from: number, minSun = 15): number | null {
  for (let h = from; h < from + 60 * DAY_H; h += 0.1) {
    if (skyAt(h).big.elongation > 1 || skyAt(h).sun.elevation < minSun) continue;
    let best = h;
    for (let x = h - 0.4; x <= h + 0.4; x += 0.02) if (skyAt(x).big.elongation < skyAt(best).big.elongation) best = x;
    return best;
  }
  return null;
}
