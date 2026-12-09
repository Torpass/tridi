---
person: Ale
branch: ale/pitch
session: ce48d8e0-393f-4433-8ca2-04915fe77665
started: 2026-10-24 01:10
status: in progress
---

# The competition in the skill, and the ladder in the script

## Goal

Make the study of the other teams not depend on someone remembering to ask for it: have the `platanus-hack` skill always do it, at the start of every session and every half hour.

## What was done

- **"Competition study (always on)"** section in `.claude/skills/platanus-hack/SKILL.md`: the command for the pass, the rule of stopping on `SIN NOVEDADES` (no news), what to update when there is news, scheduling every half hour with CronCreate at an odd minute (`7,37 * * * *`), and the two warnings (a repo still on the template proves nothing; this does not go in the session log).
- The skill's `description` now also triggers with "actualiza la competencia" (update the competition) and with work inside platanus-ideas, not only inside this repo.
- User copy (`~/.claude/skills/platanus-hack/SKILL.md`) up to date.
- The study itself lives in platanus-ideas (private): passes 2 and 3 written and pushed there.

## What worked

- Tested the command exactly as the skill writes it, from this repo: `../platanus-ideas/docs/research/competencia/actualizar.sh` runs fine and detected 2 teams with changes.
- The automatic pass was scheduled and the user copy of the skill reloaded on its own (the new description is already active).
- The 01:16 automatic pass came out `SIN NOVEDADES` and wrote and committed nothing: the rule of stopping dead works.
- Shipped to `main` with `scripts/ship.sh`.

## What did not work

- The first version of the script lost its reference point: with a single state file, 60 automatic passes turned "changes since the last pass" into "changes since half an hour ago". It was fixed with two states (`.estado.tsv` and `.estado-documentado.tsv`) and a `--marcar` that is only run after finishing writing.

## What was done later (03:15)

- **Scoring with the real rubric** in both competition files: technical 25, impact 20, execution 20, ambition 20, originality 15, scoring only what exists in each team's repo and deploy. Today's top 3: Tridi 78, team 24 with 72 and team 25 with 69.
- Our scores, without makeup: technical 22/25 and execution 17/20 are the best; **impact 12/20 and originality 10/15** are the worst. Impact is the flank where four teams beat us.
- The skill and the automatic pass rescore on every round, also looking at our own repo and deploy before scoring us.

## Shipped and verified (11:50)

The 9 commits on `ale/pitch` reached `main` in `ca68a11`. Before and after, it was checked that they did not touch anyone else's work:

- **The 16 files in the ship are `docs/` (15) and the skill (1).** Zero files from `physics/`, `data/`, `web/` or `training/`: nothing from Pastor, Juan or César entered the merge.
- **`docs/status.md` only changed inside Ale's section.** The other three sections were left intact.
- **`scripts/check-submission.sh` passes on main** (exit 0): the submission files are still valid and there is no risk of "Submission Invalid".
- **`npm run check` passes on main**: physics, retargeting, policies, `check-worlds` and `check-scenes` green (the robot stays standing 2 s in all three places, loose objects rest at 0.0 cm from the floor, and bumping into a 2 kg box moves it 81 cm).
- **The deploy responds 200 in 0.64 s** and the mirror matches main.
- It was also verified that **nothing from the competition study leaked** into the public repo: zero mentions of rival teams or of the scoring files in `docs/pitch/`.

## Decisions

- **The skill names the routine but not the content.** This repo is public: the skill says the pass exists and how to run it; the rivals' profiles and the pitch recommendations stay in platanus-ideas. Ale asked for this explicitly, knowing the skill gets published.
- The scheduling lives in the Claude Code session, not in the system: if the session closes, it has to be requested again.

## What was done later (01:50)

- **Draft 3 of the script** ([`pitch/guion-3-minutos.md`](../pitch/guion-3-minutos.md)): the ladder block with the measured numbers from `training/README.md`, its checkpoint table and the math behind "tens of thousands of falls". Retimed: 151 s of speech + 24 s of screen = 175 s, with 5 s of margin (before: 143 + 29).
- The push block went from "it falls" to a **comparison**: the v2 policy withstands the four 250 N pushes, so we push the trained one (it holds) and the untrained one (it falls). Cue sheet updated.
- The line about physics steps per second came out of the script until Pastor confirms the number with a policy loaded: `physics/` runs at 2 ms, but the policy decides every 20 ms on `scene_mjx.xml`, which uses 4 ms steps.
- [`pitch/diferencia.md`](../pitch/diferencia.md): recommendation 1 is marked as done with the real numbers, and the sentence *"the robot learned to walk from your video"* was added to "what we can NOT say".

## Content decision

**The ladder is told as what it is: learning to stay standing and withstand pushes, not imitating the clip.** Draft 2 said "the robot tried to look like that video"; `training/env.py` trains something else (reward for being upright, height, pose and stillness) and today's imitation is kinematic retargeting. With a jury that questions an agent inside the repo, that sentence was a verifiable mistake.

## What was done later (11:40)

- **[`docs/videos-para-datos.txt`](../videos-para-datos.txt): 188 YouTube links** to feed the pipeline, grouped into 15 categories (profile animation references, rehabilitation and clinical gait, Parkinson's, gait analysis, jogging, jump rope, salsa, bachata, merengue, Just Dance, children's gross motor skills, functional exercise, tai chi, shadow boxing and zumba).
- Taken from real YouTube searches by reading `ytInitialData` from the browser, not from memory. **All 188 verified one by one with the `oembed` endpoint: none down.**
- The file starts with the six selection criteria that come from `data/README.md` and `physics/`: in profile (from the front the forward motion comes out ≈ 0), whole body with feet visible, still camera, a single person or several separated, 10-30 s clips, and slow movement rather than acrobatics.
- The first section is **animation references recorded on purpose from the side**, with a clean background and a single person: it is the easiest material for `data.extract` and that is why it goes first.

## Next

- ~~Decide the demo push.~~ Solved by the v2 policy: it withstands the four 250 N pushes, which is what the web button pushes. If we ever want the trained robot to fall live, we have to go up to 350 N (there it withstands 1.2 out of 4).
- **For César:** the view of the four checkpoints side by side in `web/`. Today `view.loadPolicy` runs one policy, not four. It is the most valuable shot of the pitch and the script already takes it for granted at 0:16.
- **For Pastor:** confirm the physics steps per second with a policy loaded, so we can say the number in the push block.
- Idea borrowed from team 25: a piece-by-piece status table in Tridi's `README.md`, because the jury and their agent come in through there.
