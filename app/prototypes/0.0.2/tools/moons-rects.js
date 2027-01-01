const gui = document.querySelector('.lil-gui.root');
const c = [...gui.querySelectorAll('.controller.number')].find((x) => x.querySelector('button'));
const r = (e) => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right), e.className || e.tagName]; };
return { gui: r(gui), row: r(c), kids: [...c.children].map(r), widgetKids: [...c.querySelector('.widget').children].map(r), overflow: getComputedStyle(gui).overflowX };
