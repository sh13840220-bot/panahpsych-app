# PANAH App (`panahpsych-app`) — UI/UX Redesign Progress

> **Branch:** `feature/ui-ux-redesign` (from `main` @ `2f67e88`)  
> **Master Log:** `panahpsych-landing/UI_UX_REDESIGN_PROGRESS.md`

## Completed
- [x] Stage 0–2: Palette extraction (`src/styles/palette.css`), shared tokens (`src/styles/tokens.css`), RTL-safe `src/ui/` primitives, dev-only `preview.html` + `src/preview/stubClient.ts`.
- [x] Milestone 1: Branch renamed to `feature/ui-ux-redesign` and progress file created.
- [x] Milestone 5: Redesigned `App.tsx`, `Owner.tsx`, `Portal.tsx` (`StatusPill`), `portal.css`, `operations.css`, `visit-planner.css`, `account.css`, `OnlineSessionModal.tsx` (`aria-modal`, Escape), `AppointmentNotesModal.tsx`, `ui/Card.tsx`, `ui/Form.tsx`, `ui/Modal.tsx`, and wired `Portal` & `Operations` into `src/preview/main.tsx`. Verified `npm run lint` (PASS), `npm run build` (PASS, `dist/` clean), `persian_diff.mjs` (`941/941 IDENTICAL`).

## Pending
- [x] Milestone 7–8 & Pre-Release: Updated `AGENTS.md` with `AbarLow`/`AbarMid` & olive/earth tokens, confirmed all 12 unused legacy files untouched, passed `visitSchedule.ts` `planVisits` regression test, `npm run lint` (PASS), `npm run build` (PASS, `dist/` clean), `persian_diff.mjs` (`941/941 IDENTICAL`), `0` merge conflicts with `origin/main`, and pushed `feature/ui-ux-redesign` to GitHub (unmerged, undeployed).

## Modified Files
- `src/styles/palette.css`, `src/styles/tokens.css`, `src/index.css`
- `src/ui/*`
- `src/App.tsx`, `src/Owner.tsx`, `src/components/Portal.tsx`, `src/components/portal.css`, `src/components/operations.css`, `src/components/visit-planner.css`, `src/components/account.css`, `src/components/OnlineSessionModal.tsx`, `src/components/AppointmentNotesModal.tsx`
- `preview.html`, `src/preview/main.tsx`, `src/preview/fixtures.json`, `src/preview/stubClient.ts`
- `AGENTS.md`, `docs/redesign/PROGRESS.md`, `UI_UX_REDESIGN_PROGRESS.md`
