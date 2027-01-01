---
name: continue
description: Start a session - read the handover (doc/steps/current.md, tasks.md) and suggest the next steps, without building anything. Use when the owner says /continue, "pick it up", "where were we" or "what's next".
argument-hint: "[a task or thread to focus on, if the owner already knows]"
---

# Continue

Goal: after a handover, pick up the previous task. **Don't survey the project for unfinished work.** If `current.md` names an ongoing task, suggest its next step and stop there: no alternatives list, no scan of `tasks.md`. Only when nothing is ongoing, or the task waits on the owner, offer 2–3 other options. **Read-only: build nothing, edit nothing, start no server** until the owner chooses.

## 1. Read (as little as possible)

- `doc/steps/current.md` in full. It is the handover.
- `doc/tasks.md`: only the lines for the `SC-n` that `current.md` names for the ongoing task (Grep). Skip *Next up* unless nothing is ongoing.
- `git status --short` and `git log -3 --oneline`, to compare the real state with what `current.md` says (uncommitted files, last commit). Note any mismatch.
- Open the plan `current.md` points to **only** if the task's pass or go isn't clear from `current.md`. Don't open code, the decision log or other docs.
- Note the weekly-budget figure from the hook's latest message; if past 50%, say so and stop (rule 7 of the keeping-cheap list).

## 2. Suggest (short)

Report in chat, at most ~10 lines:

1. **Where we are:** one or two lines (last commit, uncommitted work, what was verified and what wasn't).
2. **Recommended next step:** the task from *Next session: start here*, with its plan link and pass, and whether it still needs the owner's go. Say why it's first. If it waits on the owner (a decision, a Blender edit, a review), say what, and name the next task that doesn't.
3. **Alternatives:** only if nothing is ongoing or it waits on the owner: 2–3 options, one line each with the `SC-n`. Otherwise leave this out.
4. **Flags:** anything that needs the owner before starting: a `.blend` change to announce (rule 4), a big task to split into passes (rule 5), a stale-state mismatch, a failing check recorded in *How to verify*, the budget.
5. **Ready to go:** the first command or check it would run (e.g. `npm run probe -- tools/<file>.js`) and the dev-server link if there's something to look at.

End by asking which to take, or say "say go to start with <recommended>".

If an argument was given, focus the suggestion on that task or thread, and still flag anything blocking it.

## Rules

- Follow `CLAUDE.md`: a plan before building (rule 4), never edit `doc/story/`, commit only when asked.
- Don't rewrite `current.md` or `tasks.md` here; that's `/handover`'s job.
- If `current.md` is missing, empty or clearly out of date against git, say so and suggest reading `doc/README.md` and the latest plan instead of guessing.
