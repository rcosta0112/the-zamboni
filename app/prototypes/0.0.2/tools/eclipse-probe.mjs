// Where the eclipses fall (moon-orbits.md pass 3): the sun and Big at 0200's and 0700's times, and the next eclipses.
import { skyAt, nextEclipse, timeOf, T_0200, T_0700, hoursOf } from '../src/moons/orbit.ts';
for (const t of [T_0200, T_0700]) { const s = skyAt(t); console.log(JSON.stringify(t), 'sun el', s.sun.elevation.toFixed(1), 'elong', s.big.elongation.toFixed(0), 'big el', s.big.elevation.toFixed(1)); }
let from = 0;
for (let i = 0; i < 6; i++) { const h = nextEclipse(from); if (h === null) { console.log('none'); break; } const t = timeOf(h); const s = skyAt(h); console.log('eclipse', `day ${t.day} hour ${t.hour.toFixed(1)}`, 'sun el', s.sun.elevation.toFixed(1), 'elong', s.big.elongation.toFixed(1)); from = h + 20; }
