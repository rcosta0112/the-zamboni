// The flight scene (chapter 1): moons on, baked; the camera looking toward them from outside the cockpit's glass.
const D = Math.PI / 180;
w.__view.yaw = 220 * D;
w.__view.pitch = -20 * D;
await wait(1500);
await shot('game-flight');
return { scene: w.__director().current, flying: w.__settings.shipFlying, big: w.__world.moons.moons.big.on, tiny: w.__world.moons.moons.tiny.on, wash: w.__world.moons.sky.washMode };
