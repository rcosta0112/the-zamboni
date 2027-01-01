// A lil-gui helper: every control gets two small buttons, *save as default* (writes the value through the
// dev server, `savedMoons` in vite.config.ts) and *revert* (back to that default). lil-gui has neither.
// Written for moons.html; promote to packages/ when a second tuning page needs it (CLAUDE.md).

import type GUI from 'three/addons/libs/lil-gui.module.min.js';

type Leaf = number | string | boolean;
type Tree = { [key: string]: Leaf | Tree };

const at = (tree: Tree, path: string[]): Leaf | undefined => {
  let node: Leaf | Tree | undefined = tree;
  for (const key of path) node = typeof node === 'object' ? node[key] : undefined;
  return typeof node === 'object' ? undefined : node;
};

export interface SavedGui {
  /** A control on `state[...path]` (the object holding it is `parent`, its key the path's last). */
  add(folder: GUI, parent: object, path: string[], min?: number, max?: number, step?: number): ReturnType<GUI['add']>;
  addColor(folder: GUI, parent: object, path: string[]): ReturnType<GUI['addColor']>;
  /** Reads every value back from the defaults (the buttons' work, for all). */
  revertAll(): void;
}

/**
 * @param defaults the saved defaults (a copy the helper keeps up to date as values are saved)
 * @param changed called after a value changes (a control moved, or reverted)
 */
export function savedGui(defaults: Tree, changed: () => void): SavedGui {
  const all: { revert: () => void }[] = [];
  const decorate = (controller: { domElement: HTMLElement; updateDisplay(): unknown }, target: object, path: string[]) => {
    const parent = target as Record<string, unknown>;
    const key = path[path.length - 1]!;
    const revert = () => {
      const value = at(defaults, path);
      if (value === undefined) return;
      parent[key] = value;
      controller.updateDisplay();
      changed();
    };
    const save = async () => {
      const value = parent[key] as Leaf;
      const response = await fetch('/__moons', { method: 'POST', body: JSON.stringify({ path, value }) });
      if (!response.ok) {
        console.warn('[moons] not saved:', await response.text());
        return;
      }
      let node = defaults as Tree;
      for (const k of path.slice(0, -1)) node = node[k] as Tree;
      node[key] = value;
    };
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
    // The widget gives way to the buttons (it is 100% wide, so they were pushed out of the panel).
    const widget = controller.domElement.querySelector<HTMLElement>('.widget');
    if (widget) Object.assign(widget.style, { width: 'auto', flex: '1 1 0', minWidth: '0' });
    button('save', 'Save this value as the default', () => void save());
    button('↺', 'Back to the saved default', revert);
    all.push({ revert });
  };
  return {
    add(folder, parent, path, min, max, step) {
      const key = path[path.length - 1]!;
      const c = folder.add(parent as never, key as never, min as never, max as never, step as never).onChange(changed);
      decorate(c as never, parent, path);
      return c;
    },
    addColor(folder, parent, path) {
      const key = path[path.length - 1]!;
      const c = folder.addColor(parent as never, key as never).onChange(changed);
      decorate(c as never, parent, path);
      return c;
    },
    revertAll() {
      for (const a of all) a.revert();
    },
  };
}
