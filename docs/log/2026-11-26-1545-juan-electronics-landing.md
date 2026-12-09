---
person: Juan
branch: juan/studio-overhaul
session: 63f77811-f261-4cd7-9179-2c4cc9371147
started: 2026-11-26 15:45
status: closed
---

# Temporary removal and context archive of Tridi Electronics (`/electronics`)

## Goal

Prototype the 3D visual landing for `/electronics` and then remove it from the navigation and public routes until the real electrical engine is built and a physical case is documented, keeping all of Pastor's context (Orbe) and Juan's visual standards saved in the repo.

## What was done

- **Context permanently archived in the repo:**
  - Created [`docs/plan-vertical-electronics.md`](../plan-vertical-electronics.md) and indexed it in [`docs/README.md`](../README.md) with the vision and links of the **Orbe** reference sent by Pastor (`orbefab.com/orbe`, `github.com/orbefab/orbe`, LinkedIn), the existing base in `physics/components/catalog.json`, the requirements of the future electrical solver and the exact UI/UX checklist agreed with Juan.
  - Saved Pastor's original screenshot in [`docs/referencias/ref-orbe-electronics.jpg`](../referencias/ref-orbe-electronics.jpg).
- **Clean removal of Electronics from the public UI (`web/`):**
  - Removed `electronics` from `VERTICALS` and `VERTICAL_COPY` in `web/src/navigation.js` (it disappears automatically from the desktop/mobile topbar, `.hero-platforms`, the closing section and the footer) and from `web/src/strings-navigation.js`.
  - Removed the `/electronics` route from `ROUTES` and `LANDING_ROUTES` in `web/src/router.js`, removed its entry from `web/scripts/check-i18n.mjs` and deleted the `web/src/landing/electronics/` folder.

## What worked

- `npm --prefix web run check` and `npm --prefix web run build` green, with no active mentions of Electronics in navigation or routes.

## Decisions

- Publish only the 3 verticals with real documented cases (**Humanoids**, **Rovers** and **Industrial**). Bring **Electronics** back when the electrical solver exists (voltage, current per branch and limit alerts) and there is at least one documented physical case.

## Next

- Continue the review and `scripts/ship.sh` on the 3 active verticals in `juan/studio-overhaul`.
