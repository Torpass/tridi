# How we work (branches and commits)

There are 4 of us working in parallel, almost always with AI agents. This workflow has a single goal: **nobody should have to catch up by hand with what the others pushed.**

## The idea in 5 rules

1. **`main` always works.** Nobody works directly on `main`.
2. **Each person has their own work branch**: `<name>/<topic>` (`pastor/fisica`, `juan/datos`, `cesar/ui`, `ale/docs`). It is not one branch per prompt or per feature: it is your space, and it resets itself every time you ship.
3. **You ship often and in small pieces**: every time something works (ideally every 30 to 60 minutes) you run `scripts/ship.sh`. That puts it into `main` with a squash, and your branch ends up equal to `main` so you can keep going.
4. **Before each prompt, your branch catches up by itself.** A Claude Code hook (`scripts/sync-main.sh`) fetches what is new on `main`, rebases your branch on top of it, and tells the agent which commits arrived from the team. If there is a conflict, it touches nothing and warns the agent so it can resolve it.
5. **Everyone owns their folder.** You can touch someone else's code when needed, but in a small, separate change, and you tell the group.

With this, if Juan ships 10 things in 20 minutes, Ale does nothing: on her next prompt she already has them underneath.

## The cycle, step by step

```bash
# Once, when you start
git switch -c pastor/fisica

# You work (with the agent or by hand) and commit whenever you want
git add -A && git commit -m "feat(physics): add rigid bodies for the arena"

# When something works: to main
scripts/ship.sh
# or with your own title for the squash:
scripts/ship.sh "feat(physics): rigid bodies and collisions"
```

`ship.sh` does, in order: rebases onto `origin/main`, pushes your branch, opens the PR, merges it with squash, deletes the remote branch and leaves your local branch equal to `main`. You keep working on the same branch without doing anything else.

If you change topic, change the name: `git switch -c pastor/ragdoll` right after a `ship`.

## Deploy

Every merge to `main` deploys automatically to production at **[`https://trytridi.com`](https://trytridi.com)** through GitHub Actions and Cloudflare Pages (`.github/workflows/deploy.yml`). The technical details live in [`docs/infra-and-security.md`](docs/infra-and-security.md).

## Who owns what

Each area lives in its own folder so two people almost never edit the same file.

| Person | Area | Folder |
| --- | --- | --- |
| Pastor | Physics, robot, retargeting and 3D render | `physics/` |
| Juan | Data: video and camera → `PoseClip`; video server | `data/` |
| Pastor and Juan | Policy training | `training/` |
| Juan (before: César, who left the team in Nov 2026) | The web app | `web/` |
| Ale | Strategy, pitch, YC | `docs/`, `yc/` |

## What we share: the contract

What joins the parts together (message format, types, the data schema) lives in **a single place** (`docs/contract.md` and its types file once it exists).

- Changing the contract is its **own** small commit, and it is shipped with `ship.sh` **before** the code that uses it.
- Tell the group: "I changed the contract: X". Whoever depends on it gets it on their next prompt.
- If you are working on top of something another person has not shipped yet, ask them to `ship` what they have, even if it is incomplete, as long as it does not break `main`. That is better than copying their branch.

## When there is a conflict

The hook does not rebase if there is a conflict: it leaves everything as it was and warns the agent. To resolve it:

```bash
git rebase origin/main
# you fix the conflicting files, keeping both sides
git add -A && git rebase --continue
```

With agents it is enough to tell it "resolve the conflict with main keeping the other person's change". If the conflict is in someone else's folder, ask them before deciding.

## If `ship.sh` fails

It stops at the first error and deletes nothing. You fix what it says and run it again: it resumes where it stopped (if the PR already exists, it does not open another one).

- **Conflict while rebasing:** resolve it the same way as above and run `ship.sh` again.
- **`gh` not logged in:** `gh auth login`.
- **The merge fails** (for example, because `main` changed in that same second): run `ship.sh` again.

## Commits

- **In English, with [conventional commits](https://www.conventionalcommits.org/)**: `feat:`, `fix:`, `docs:`, `refactor:`, `chore:`, with the area in parentheses: `feat(physics): ...`, `fix(data): ...`, `docs(pitch): ...`.
- Texts for the team and the documentation are also in English.
- Every magic number carries its reason in a comment or in the README.

## Session log: the history with context

Besides the commits, every work session leaves a file in [`docs/log/`](docs/log) with what we were after, what was done, what worked, what did not and what comes next. The agent creates it on the first prompt of the session and updates it after each prompt (a hook reminds it which file is its own). On top of that:

- [`docs/ROADMAP.md`](docs/ROADMAP.md): product vision and task board per person (`J-*`, `P-*`, `C-*`, `A-*`).
- [`docs/status.md`](docs/status.md): where each part is now; each person edits only their own section.
- [`docs/README.md`](docs/README.md): index of all the documentation in `docs/`.

Rules and template in [`docs/log/README.md`](docs/log/README.md).

## Set up your machine (once)

The easy way: open Claude Code in your code folder and ask for `/tridi setup` (the skill lives in `.claude/skills/tridi/`; if you have not cloned yet, ask Claude to follow the steps below). After that, `/tridi status` catches you up.

By hand:


1. Install `gh`, the GitHub CLI. On macOS: `brew install gh`. On Windows or Linux: [cli.github.com](https://cli.github.com).
2. Log in: `gh auth login` → GitHub.com → SSH → sign in with the browser.
3. Accept the invitation to `juanevillam/tridi` at [github.com/notifications](https://github.com/notifications).
4. Clone and set up:

```bash
git clone git@github.com:juanevillam/tridi.git
cd tridi
scripts/setup.sh
git switch -c <name>/<topic>
```

Open Claude Code in `tridi/` and agree to trust the folder, so the hooks run. If you have `platanus-ideas/` next to it (the earlier research, private), the hook keeps it up to date too.

`setup.sh` checks that `gh` is ready and turns on, in your clone:

- a hook that **blocks direct pushes to `main`** (protecting the branch on GitHub in a private repo requires GitHub Pro, so we guard it this way);
- `pull.rebase`, so pulls do not create merge commits;
- `rerere`, so git remembers how you resolved a conflict and does not ask you again.
