// One question to moons.html (plan doc/plans/features/moons.md), as probe-01.mjs is to the game:
//
//     node tools/moons-probe.mjs <file.js> [--shots <folder>] [--port 5202]
//
// The file is the body of an async function run in the page once `window.__moons` is there (moons-page.ts);
// it has `w` (window), `m` (`__moons`), `wait(ms)`, `until(test, ms)` and `shot(name)` (a screenshot saved as
// <folder>/<name>.png with --shots); what it returns is printed as JSON. Console errors are printed.
// Needs a dev server already running on the port (`npm run dev`, 5202).

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { findChrome, openBrowser } from './browser.mjs';

const args = process.argv.slice(2);
const take = (flag) => {
  const at = args.indexOf(flag);
  return at >= 0 ? args.splice(at, 2)[1] : null;
};
const shots = take('--shots');
const port = take('--port') ?? '5202';
if (shots) mkdirSync(shots, { recursive: true });
if (!args[0]) {
  console.error('moons-probe: node tools/moons-probe.mjs <file.js> [--shots <folder>] [--port 5202]');
  process.exit(2);
}
const body = readFileSync(args[0], 'utf8');
const chromePath = findChrome();
if (!chromePath) {
  console.error('moons-probe: no Chrome found. Set CHROME_PATH.');
  process.exit(2);
}
let code = 0;
let browser = null;
try {
  browser = await openBrowser(chromePath, (msg) => {
    if (msg.method === 'Runtime.bindingCalled' && msg.params.name === '__probeShot') {
      const name = msg.params.payload;
      void browser.send('Page.captureScreenshot', { format: 'png' }).then((image) => {
        const file = resolve(shots, `${name}.png`);
        writeFileSync(file, Buffer.from(image.result.data, 'base64'));
        console.log('screenshot:', file);
        return browser.send('Runtime.evaluate', { expression: `window.__probeShotDone = ${JSON.stringify(name)}` });
      });
    } else if (msg.method === 'Runtime.consoleAPICalled' && (msg.params.type === 'error' || msg.params.type === 'warning')) console.log(msg.params.type === 'error' ? 'CONSOLE ERROR' : 'CONSOLE WARN', msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    else if (msg.method === 'Runtime.exceptionThrown') console.log('EXCEPTION', msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
  });
  const { send } = browser;
  await send('Runtime.enable');
  await send('Page.enable');
  if (shots) await send('Runtime.addBinding', { name: '__probeShot' });
  await send('Page.navigate', { url: `http://localhost:${port}/moons.html` });
  const expression = `(async () => {
    const w = window;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const until = async (test, ms) => {
      const start = performance.now();
      while (!test() && performance.now() - start < ms) await wait(30);
      return test();
    };
    const shot = async (name) => {
      if (!w.__probeShot) return;
      w.__probeShot(name);
      await until(() => w.__probeShotDone === name, 10000);
    };
    if (!(await until(() => w.__moons, 90000))) throw new Error('no __moons after 90 s');
    const m = w.__moons;
    await wait(1500);
    ${body}
  })()`;
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.result.exceptionDetails) {
    console.log('FAILED', result.result.exceptionDetails.exception?.description ?? result.result.exceptionDetails.text);
    code = 1;
  } else console.log(JSON.stringify(result.result.result.value, null, 1));
} catch (err) {
  console.error(`moons-probe: ${err instanceof Error ? err.message : String(err)}`);
  code = 1;
} finally {
  await browser?.close();
}
process.exit(code);
