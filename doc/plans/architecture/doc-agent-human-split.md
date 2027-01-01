# Docs split: agent version and human version

**Status:** draft, for review (branch `doc-agent-human-split`). Modelled on Reading Time's docs (`~/Desktop/Reading Time/doc/`).

## Goal

Every doc has two versions: an **agent version** (all the info and context the agent needs, as few tokens as possible; the **source of truth**) and a **human version** (short, to the point, a summary of the agent one). The folders mirror each other, so links between versions are rarely needed. `handover.md` and the context docs are rewritten between sessions so sessions stay short.

## Scope

- In: layout, rules, `CLAUDE.md`, the `/handover` and new `/continue` skills, slimming the big docs.
- Out: the content of `doc/story/` (the owner's; never edited, see CLAUDE.md rule 1), and any rewriting of the owner's text.

## Rules

- Agent version wins any disagreement; the human one is refreshed from it and says so (source and date).
- **Not blindly.** A doc that needs no twin (short already, or the owner's alone) gets none. Anything that doesn't fit is **flagged** to the owner, not forced.
- Human versions are summaries only; no decisions live only there.
- Context docs state what is true *now*; history goes to the decision log, plans and git.

## Constraints from the docs

- `doc/story/` untouched (rule 1). `doc/plans/` are not final documentation (plans README). Decisions stay in `decision-log.md` with its index. Conflicts with `CLAUDE.md` (reading order, `current.md`, `tasks.md`) are flagged and the file updated on approval.

## The work (a stop to assess after each pass)

1. **Survey and design, no doc edits.** Measure every doc in `doc/` (size, audience, state vs history). List the edge cases (`story/`, `decision-log.md`, `architecture/`, `plans/`, `steps/`). Propose the mirrored layout and which docs get a twin. *Owner reviews.*
2. **Structure and rules.** Create the agent tier and the human tier, a README stating the rules above, update `CLAUDE.md`'s reading order. Move files only; no rewriting.
3. **Skills.** Rewrite `/handover`: updates the agent context docs and `handover.md` (size-capped), refreshes the human summaries, rewrites `tasks.md`. Add `/continue`: reads `handover.md` and the context docs and suggests the next steps. `doc/steps/current.md` becomes `handover.md` (owner, same standard as the other projects).
4. **Slimming, one doc at a time.** Split history from state in the big docs, add indexes, write the human summaries. Order set after pass 1's measurements.

## Options

- Where `decision-log.md` and `architecture/` go (shared, or agent tier only). Recommendation after the survey.

## Done when

`/handover` then a fresh session's `/continue` picks the work up reading only `handover.md` and the context docs; human versions exist for the docs that need them, each dated against its source; `CLAUDE.md` matches the layout.

## Open questions

1. Human overview/roadmap page, like Reading Time's, or is `tasks.md` enough?
2. Size caps for the context docs (`current.md` has 60 lines).

## After

`doc/README.md`, `CLAUDE.md`, the skills, `doc/plans/README.md` index updated.
