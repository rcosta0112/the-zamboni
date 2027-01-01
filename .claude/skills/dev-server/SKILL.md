---
name: dev-server
description: Make sure the 0.0.2 dev server is running (http://localhost:5202/); start it if not. Use when the owner says /dev-server, "start the server", "run the dev server", or before looking at something in the browser.
argument-hint: "[0.0.1]  (optional: the frozen version, port 5201)"
---

# Dev server

Default: current version **0.0.2**, port **5202**, command `npm run dev` (in `app/`). With argument `0.0.1`: port **5201**, `npm run dev:0.0.1`.

## Steps

1. **Check if it's up** (PowerShell):
   `try { (Invoke-WebRequest http://localhost:5202/ -UseBasicParsing -TimeoutSec 3).StatusCode } catch { 'down' }`
   - Answers (any status code) → it's running. **Don't start a second one.** Go to step 4.
2. **Not running → start it** from `app/`, in the background (Bash `run_in_background`): `cd app && npm run dev`. Never with `&`, never in the foreground.
3. **Wait until it answers** (re-run the step 1 check a few times, ~2 s apart, up to ~30 s). If the background output shows an error (port taken by something else, missing `node_modules` → `npm install`, a crash), show the error and stop; don't work around it.
4. **Report** in one or two lines: already running / started, and the link **http://localhost:5202/** (5201 for 0.0.1).

## Flag, don't fix

Say so in the report, briefly, when you notice:
- The port answers but the page isn't the expected prototype (another program on the port).
- The server was already running: it may be **stale** after edits to `vite.config.ts`, `package.json` or a re-exported file, so say whether a restart is needed (CLAUDE.md rule 8). Only restart if the owner asks, and stop only a server this session started (by its task id).
- Console or build errors in the dev server output.
- `npm install` looks needed (`app/node_modules` missing).
