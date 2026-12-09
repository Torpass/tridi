---
person: Juan
branch: juan/movimiento-vivo
session: 191d6a4c-cdba-4ea0-8295-b3114403cef7
started: 2026-10-24 17:51
status: closed
---

# The landing walk plays in reverse when scrolling up

## Goal

When scrolling up on the landing, the Capture walk should play in reverse, with the robot walking backward, so that going up the page reads as rewinding the story.

## What was done

- `web/src/screens/home.js` (César's folder): the walk now has its own clock (`walk`, `updateWalk`, `updateScrollDir`).
  - Scrolling down, everything stays the same: the video drives the clock and the robot and skeleton follow it.
  - Scrolling up, the video stays paused and jumps backward frame by frame. The robot and skeleton use that same time, and at 0 it goes back to the end of the clip.
  - If you enter Capture from below, the walk starts at the end of the clip and not at 0.
- `DIR_PX = 0.5 px`: smaller movements do not change the direction. That is what Lenis moves when it slows down, and without the threshold the direction would change at the end of every scroll.

## What worked

- `vite build` passes.

## What did not work

- Not tested in the browser: the dev server on 5174 belongs to another chat and this session's browser cannot reach it.

## Decisions

- The video goes backward with seeks and not with a negative `playbackRate`, because browsers do not play video in reverse. One seek at a time (`video.seeking`): asking for one every frame left the video behind and stuck.

## Next

- Test it in the browser, especially that the video does not get stuck when going backward on the phone.
- Going backward, when passing from 0 to the end of the clip, the robot jumps without smoothing. Going forward it is smoothed (`sampleLoopStart` in `physics/src/index.js`).
- Tell César: the change is in `web/`.
