// The game's character and camera on the test page: she walks (W), the terrain holds her, the camera follows,
// the sky view (V) looks at the moon.
const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, key: code, bubbles: true }));
const c = m.character;
const start = c.position.clone();
const groundAt = (x, z) => m.treadmill.groundY(x, z);
key('keydown', 'KeyW');
await wait(1800);
const walked = c.position.clone();
key('keyup', 'KeyW');
await wait(400);
await shot('moons-walk-orbit');
key('keydown', 'KeyC'); key('keyup', 'KeyC');
await wait(250);
const jumping = !c.grounded;
await wait(900);
key('keydown', 'KeyV'); key('keyup', 'KeyV');
m.lookAt('big');
await wait(800);
await shot('moons-walk-sky');
return {
  moved: +walked.distanceTo(start).toFixed(2),
  feetOnGround: +(walked.y - groundAt(walked.x, walked.z)).toFixed(3),
  jumped: jumping,
  groundedAgain: c.grounded,
  modelShown: !!c.model,
  skyView: m.view.skyView,
};
