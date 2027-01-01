// The bake's palettes (tiny cyan), Green from behind, and the cost at pixelRatio 2.
m.state.sky.washMode = 0; m.applyState();
m.view.yaw = 68; m.view.pitch = 24; m.view.zoom = 4;
await wait(800);
await shot('moons-7-tiny-baked-zoom4');
m.view.zoom = 1; m.view.yaw = 40; m.view.pitch = -5;
await wait(500);
await shot('moons-8-green-back');
m.state.sky.washMode = 1; m.state.scene.pixelRatio = 2; m.applyState();
m.lookAt('big');
await wait(800);
const baked = await m.measure(60);
const bakedCopy = { ...baked };
m.setLive(true);
await wait(500);
const live = await m.measure(60);
return { baked: bakedCopy, live: { ...live }, hasTimestamp: m.renderer.hasFeature('timestamp-query') };
