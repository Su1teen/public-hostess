# Public Hostess — Project Rules

## Verification commands

- **Typecheck:** `npm run typecheck` (`tsc -b`)
- **Build:** `npm run build` (`tsc -b && vite build`)
- **Dev:** `npm run dev`

## Visual & Architecture Rules

- Single perfected daylight system: Warm Alabaster (`#FAF9F6`), Clarity City (UI + Display) + JetBrains Mono (telemetry), Liquid Glass, localized Obsidian × Champagne Gold (`#0D0E11` / `#E5B95C`) physical objects for Hostess Elite passes & Evening Drop QR tickets.
- All modal sheets (`DropSheet`, `EventSheet`, `LoyaltyCardModal`, `PosterStudioSheet`) must render through `AppPortal` into `#app-frame` at `z-[120]` so they always sit cleanly above `BottomNav` (`z-50`).
- Mapbox container stays isolated at `z-0` (`isolate z-0`) so map pins and friend avatars never bleed over bottom sheets or sticky headers.

## Design Reference Sources (Always Use)

When designing, auditing, or upgrading UI/UX, motion, or layouts for Public Hostess, always consult these free live reference libraries (alongside installed design skills like `impeccable` and `ui-ux-pro-max`):

- **60fps.design** — curated mobile UI animations & micro-interactions (sheet physics, card stacks, tab bars, transitions).
- **Screenlane.com** / **Refero.design** — searchable real mobile & web app UI screens and user flows.
- **Godly.website** — art direction, editorial posters, and kinetic typography.
