// The moons in the game: the landed scene (0700), the camera turned toward them (the orbit camera sits opposite
// its look direction), as low as it goes; then the flight scene.
const D = Math.PI / 180;
const view = w.__view;
const look = async (name, az) => {
  view.yaw = (az + 180) * D;
  view.pitch = -20 * D;
  await wait(1200);
  await shot(name);
};
const landed = { scene: w.__director().current, moons: w.__world.moons.moons.big.on + ':' + w.__world.moons.moons.tiny.on, pitchNow: view.pitch / D };
await look('game-landed-big', 40);
await look('game-landed-tiny', 75);
return landed;
