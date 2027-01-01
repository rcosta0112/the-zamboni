// Pass 2b: the scene's time moves the sun; the moons' turn and Tiny's far side come from the clock.
const out = {};
for (const [name, t] of [['0200', { day: 1, hour: 10.2 }], ['0700', { day: 5, hour: 21.7 }], ['noon', { day: 2, hour: 16 }]]) {
  w.__world.setMoons({ time: t });
  const s = w.__settings ?? null;
  out[name] = { sun: s ? [s.sunElevationDeg, s.sunAzimuthDeg] : 'no __settings', turn: w.__world.moons.clock.turn, behind: w.__world.moons.clock.tinyBehind };
}
return out;
