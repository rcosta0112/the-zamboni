// The panel: its folders opened, nothing clipped at the right edge.
const gui = document.querySelector('.lil-gui.root');
for (const f of gui.querySelectorAll('.lil-gui')) f.classList.remove('closed');
await wait(300);
const box = gui.getBoundingClientRect();
const clipped = [...gui.querySelectorAll('.controller')].filter((c) => {
  const r = c.getBoundingClientRect();
  return r.height > 0 && [...c.querySelectorAll('button, input, .slider, .name')].some((e) => e.getBoundingClientRect().right > box.right + 1 || e.scrollWidth > e.clientWidth + 1 && e.classList.contains('name'));
}).map((c) => c.querySelector('.name')?.textContent);
await shot('moons-panel');
return { width: Math.round(box.width), clipped };
