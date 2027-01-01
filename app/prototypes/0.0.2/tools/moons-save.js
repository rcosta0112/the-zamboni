// The per-control save and revert: the endpoint writes one value, refuses a bad path, revert restores it.
const post = async (path, value) => (await fetch('/__moons', { method: 'POST', body: JSON.stringify({ path, value }) })).status;
const read = async () => (await (await fetch('/__moons')).json());
const before = (await read()).big.size;
const ok = await post(['big', 'size'], 46);
const after = (await read()).big.size;
const badPath = await post(['big', 'nope'], 1);
const badKind = await post(['big', 'size'], 'x');
await post(['big', 'size'], before);
// The revert button of the 'size' control: find it by its title in the panel.
m.state.big.size = 10; m.applyState();
const buttons = [...document.querySelectorAll('button[title="Back to the saved default"]')];
const saves = [...document.querySelectorAll('button[title="Save this value as the default"]')];
buttons.forEach((b) => b.click());
return { before, ok, after, badPath, badKind, restored: (await read()).big.size, sizeAfterRevertAll: m.state.big.size, controls: saves.length };
