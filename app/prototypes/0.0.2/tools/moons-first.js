// First look at moons.html: the big moon straight on, then both above the horizon.
m.lookAt('big');
await wait(800);
await shot('moons-1-big');
m.view.zoom = 1;
m.view.yaw = 50;
m.view.pitch = 25;
await wait(500);
await shot('moons-2-both');
return { measured: m.measured, size: [w.innerWidth, w.innerHeight], backend: m.renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL2' };
