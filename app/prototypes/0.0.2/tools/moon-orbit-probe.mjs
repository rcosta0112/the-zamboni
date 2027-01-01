// Pass 1 of doc/plans/features/moon-orbits.md: the orbit model's checks. Pure: `node tools/moon-orbit-probe.mjs` (Node 22 strips the types).
import * as o from '../src/moons/orbit.ts';
let fails = 0;
const ok = (name, cond, note = '') => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${name} ${note}`); if (!cond) fails++; };
const f = (x) => x.toFixed(1);
const dAz = (a, b) => Math.abs(o.wrapDegrees(a - b));
const s7 = o.skyAt(o.T_0700);
ok('0700: Big on its saved place', dAz(s7.big.azimuth, o.BIG_0700.azimuth) < 0.05 && Math.abs(s7.big.elevation - o.BIG_0700.elevation) < 0.05, `(${f(s7.big.azimuth)}, ${f(s7.big.elevation)})`);
const sep = (p, q) => { const v = (x) => [Math.cos(x.elevation * Math.PI / 180) * Math.sin(x.azimuth * Math.PI / 180), Math.sin(x.elevation * Math.PI / 180), Math.cos(x.elevation * Math.PI / 180) * Math.cos(x.azimuth * Math.PI / 180)]; const a = v(p), b = v(q); return Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) * 180 / Math.PI; };
console.log(`info: the model's Tiny at 0700 is ${f(sep(s7.tiny, o.TINY_0700))}° from the saved place (saved Tiny is not on a 16° path through Big; model at ${f(s7.tiny.distFromEcliptic)}° off the ecliptic)`);
ok('0700: the saved Tiny is within 16° of the ecliptic', o.eclipticDistance(o.TINY_0700) <= 16, `(${f(o.eclipticDistance(o.TINY_0700))}°)`);
ok('0700: the saved Big is on the ecliptic', o.eclipticDistance(o.BIG_0700) < 0.1);
const a = o.skyAt(100), b = o.skyAt(100 + o.DAY_H);
ok('the sun returns after 32 h', dAz(a.sun.azimuth, b.sun.azimuth) < 1e-6 && Math.abs(a.sun.elevation - b.sun.elevation) < 1e-6);
ok('the sun tops at 52Â° at noon', Math.abs(o.skyAt({ day: 1, hour: 16 }).sun.elevation - 52) < 1e-6);
let maxD = 0, minBigLit = 1, maxBigLit = 0, frontFrac = 0, n = 0;
for (let h = 0; h < 2 * o.MONTH_H; h += 0.25) { const s = o.skyAt(h); maxD = Math.max(maxD, s.tiny.distFromEcliptic); minBigLit = Math.min(minBigLit, s.big.lit); maxBigLit = Math.max(maxBigLit, s.big.lit); frontFrac += s.tiny.front ? 1 : 0; n++; }
ok('Tiny stays within 16Â° of the ecliptic', maxD <= 16.01, `(max ${f(maxD)}Â°)`);
ok('Big goes through all its phases', minBigLit < 0.01 && maxBigLit > 0.99);
ok('Tiny is in front about half the time', Math.abs(frontFrac / n - 0.5) < 0.02, `(${(100 * frontFrac / n).toFixed(0)}%)`);
// Big's eclipse of the sun: hours per month with Big's centre within 45Â° of the sun
let ecl = 0; for (let h = 0; h < o.MONTH_H; h += 0.1) if (o.skyAt(h).big.elongation < 45) ecl += 0.1;
console.log(`Big within 45Â° of the sun: ${f(ecl)} h per month (plan: about 30)`);
// Apparent periods: time for Big's (or Tiny's) swing to repeat
const per = (rate) => 360 / rate;
console.log(`periods (h): sun ${o.DAY_H}, Big ${f(per(360 / o.DAY_H - 360 / o.MONTH_H))}, Tiny round Big (seen) ${f(per(360 / o.TINY_ORBIT_H - 360 / o.MONTH_H))}`);
console.log(`0200â†’0700 gap: ${o.hoursOf(o.T_0700) - o.hoursOf(o.T_0200)} h`);
console.log('\nscene        day hour | sun az/el     | Big az/el  elong  lit  | Tiny az/el    front');
for (const [id, t] of [['0200', o.T_0200], ['0300', { day: 2, hour: 10.2 }], ['0400', { day: 3, hour: 10.2 }], ['0500', { day: 4, hour: 10.2 }], ['0600', { day: 5, hour: 10.2 }], ['0700', o.T_0700]]) {
  const s = o.skyAt(t);
  console.log(`${id.padEnd(12)} ${t.day}  ${t.hour.toFixed(1).padStart(5)} | ${f(s.sun.azimuth).padStart(6)}/${f(s.sun.elevation).padStart(5)} | ${f(s.big.azimuth).padStart(6)}/${f(s.big.elevation).padStart(5)} ${f(s.big.elongation).padStart(6)} ${s.big.lit.toFixed(2)} | ${f(s.tiny.azimuth).padStart(6)}/${f(s.tiny.elevation).padStart(5)} ${s.tiny.front ? 'front' : 'behind'}`);
}
const s2 = o.skyAt(o.T_0200);
console.log(`\n0200: Big ${f(s2.big.elongation)}Â° from the sun, ${(100 * s2.big.lit).toFixed(0)}% lit, elevation ${f(s2.big.elevation)}Â°; sun (${f(s2.sun.azimuth)}, ${f(s2.sun.elevation)}) vs the flight scene's (-142.9, 13.4)`);
console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);
