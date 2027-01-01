// Two small buttons on a lil-gui control: *save* (the value becomes the default) and ↺ (back to the saved
// default). Shared by the moons test page (moons/saved-gui.ts) and the game's tuning panel (tuning.ts).

interface ControllerLike {
  domElement: HTMLElement;
}

/** Adds the buttons to `controller`'s row; the widget gives way to them (it is 100% wide, which pushed them out of the panel). */
export function addSaveRevert(controller: ControllerLike, save: () => void, revert: () => void): void {
  const widget = controller.domElement.querySelector<HTMLElement>('.widget');
  if (widget) Object.assign(widget.style, { width: 'auto', flex: '1 1 0', minWidth: '0' });
  const button = (label: string, title: string, run: () => void) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.title = title;
    b.style.cssText = 'width:auto;height:18px;margin-left:3px;padding:0 5px;font-size:10px;line-height:16px;cursor:pointer;flex:none;background:#3a3f48;color:#ddd;border:1px solid #555;border-radius:3px';
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      run();
    });
    controller.domElement.appendChild(b);
  };
  button('save', 'Save this value as the default', save);
  button('↺', 'Back to the saved default', revert);
}
