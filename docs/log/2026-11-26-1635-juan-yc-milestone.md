# 2026-11-26 16:35 — YC W27 milestone with subtitled videos

- **Person:** Juan (`@juanevillam`)
- **Branch:** `juan/studio-overhaul`
- **Session:** `4c7c60ee-bce2-426c-9935-8e2361df7148`

## What was done

- Reviewed and transcribed (locally with `whisper-cli`) the 5 files in `~/Downloads/yc-application/` to curate the public media for the new YC W27 milestone:
  - **Included (4 assets in `web/public/media/`):**
    - `yc-founder-video.mp4` (`8,4 MB`, 1080×720 H.264 `faststart`, 57 s — official video sent to YC W27, it already had English subtitles).
    - `yc-blackout-rig.mp4` (`3,9 MB`, 576×1024 H.264 `faststart`, 22 s — mounting the LED bar on the ceiling lamp during the blackout, with English subtitles burned in the style of `luigi-hardware.mp4`).
    - `yc-chandelier-light.mp4` (`2,1 MB`, 576×1024 H.264 `faststart`, 11 s — close-up of the charger + power bank + LED bar + lamp rig, with burned-in English subtitles).
    - `yc-setup.jpg` (`101 KB` — photo of the setup with the MacBook on a folding table and a wireless receiver).
  - **Discarded:** `PXL_20261103_023547581.mp4` (77 MB, informal video eating pizza / inside joke, not fit for the public web).
- Reordered the 3 tabs from newest to oldest in `web/src/screens/milestones.js`:
  1. `7 Nov 2026` — Primer Sim-to-Real físico (`sim-to-real`)
  2. `2 Nov 2026` — Aplicación a YC W27 (`yc-w27`)
  3. `23–25 Oct 2026` — Platanus Hack 26 Caracas (`platanus-hack`)

## Decisions

- Since `ffmpeg` on this Mac has no `libass`/`drawtext`, transparent PNG cards were rendered with Pillow (`data/.venv`) and `HelveticaNeue.ttc` and composited with `overlay=enable='between(t,...)'` to replicate the subtitle style of `luigi-hardware.mp4` and `platanus-mentor.mp4`.
- Kept the private boundary of `yc/`: zero private answers or equity in the public copy; the CTA points to `/live`.

## Next step

- Review visually in `/milestones` and, if Juan prefers strict chronological order (`Oct 23–25 → Nov 2 → Nov 7`), swap `m2` and `m3`.
