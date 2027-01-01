// Pass 2a: a sky with only a time puts the moons where the orbit model does (0700: Big on its saved place).
w.__world.setMoons({ time: { day: 5, hour: 21.7 } });
const m = w.__world.moons.moons;
const ok = Math.abs(m.big.azimuth + 155.2) < 0.1 && Math.abs(m.big.elevation - 13.4) < 0.1 && m.big.on && m.tiny.on;
return { ok, big: [m.big.azimuth, m.big.elevation], tiny: [m.tiny.azimuth, m.tiny.elevation] };
