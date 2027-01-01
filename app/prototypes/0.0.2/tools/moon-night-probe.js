// Pass 3 (moon-orbits.md): night, dusk and eclipse. Sets the clock in the landed scene and reports the light + takes shots.
const out = {};
const moons = w.__world.moons;
for (const [name, t] of [['day', { day: 5, hour: 21.7 }], ['dusk', { day: 5, hour: 27 }], ['night', { day: 5, hour: 30 }], ['eclipse', { day: 15, hour: 16 }]]) {
  w.__world.setMoons({ time: t });
  await wait(1200);
  out[name] = { sunEl: +w.__settings.sunElevationDeg.toFixed(1), sun: +w.__world.sun.intensity.toFixed(2), big: +w.__world.bigLight.intensity.toFixed(3), ambient: +w.__world.ambient.intensity.toFixed(2), night: { ...moons.night } };
  await shot(name);
}
return out;
