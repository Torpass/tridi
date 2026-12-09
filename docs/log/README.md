# Session log

The git history, but with context: for each work session (a conversation with an agent, or a while working by hand) there is one file with what we were after, what was done, what worked, what did not and what comes next. This way any of the 4, or their agent, knows in a minute what happened while they were away.

## Rules

- **One file per session**, not per prompt. It is created on the first prompt that changes something and **is updated after every prompt** of that same session.
- **Name:** `YYYY-MM-DD-HHMM-<person>-<topic>.md` (for example `2026-10-24-0130-pastor-colisiones.md`). The time and the person avoid clashes among the 4.
- **Each person writes only their own files.** Nobody edits someone else's session log: if something in another session was wrong, say so in yours.
- The `session:` line holds the Claude Code session id (the hook gives it to the agent on every prompt). This way the agent finds its file even if the conversation is compacted. If you work by hand, put `manual`.
- It is committed with the work and reaches `main` through `scripts/ship.sh`.
- Short and concrete: what helps someone else continue, not a narrative. Numbers, with their reason.
- When the session ends: `status: closed`, and if something in the overall status changed, update your section in [`../status.md`](../status.md).

## Template

```markdown
---
person: Pastor
branch: pastor/fisica
session: <session id, or "manual">
started: 2026-10-24 01:30
status: in progress
---

# <Topic in a few words>

## Goal

What this session set out to achieve.

## What was done

- Concrete change, with the file or the commit.

## What worked

- What ended up working and how it was checked.

## What did not work

- What was tried and failed, and why. It saves someone else from trying it again.

## Decisions

- Decision and its reason. If it affects others, it also goes to [`../decisiones/`](../decisiones).

## Next

- What is pending, and who needs it.
```
