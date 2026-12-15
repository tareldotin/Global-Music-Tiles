# Global Music Tiles

A cross-platform futuristic neon rhythm game inspired by *Piano Tiles* / *Magic Tiles*, celebrating legally sourced world music across regions and languages.

## Tech Stack
- **React + TypeScript + Vite + Tailwind CSS** for the responsive neon dashboard, library, search, profile, and overlays.
- **Phaser 3 + Web Audio API** for smooth 60–120fps falling tiles, hold ribbons, chord connectors, multi-touch / keyboard (`D F J K`) controls, and zero-drift rhythm sync.
- **Zustand + IndexedDB (`idb`)** for offline saves, personal high scores, achievements, daily challenges, and local user-authorized audio tracks.
- **PWA + Capacitor Ready** (`vite-plugin-pwa` and `capacitor.config.json`) + **Supabase Ready** (`docs/supabase_schema.sql`).

## Quick Start
```bash
npm install
npm run dev
```

## Useful Scripts
- `npm run dev` — Start local development server
- `npm run build` — Type-check and build production bundle (`dist/`)
- `npm run test:run` — Run Vitest unit & beatmap integrity tests
- `npm run lint` — Run ESLint checks
- `npm run generate-tracks` — Re-synthesize the 8 original legal starter WAV tracks and synced JSON beatmaps

## Legal Audio Policy
- Built-in tracks are original synthesized world-music arrangements created specifically for this project (`licenseType: "Original"`).
- Players may import their own local `.mp3` / `.wav` / `.ogg` files via **Import Local Audio**; audio is decoded locally in-browser and stored only in the player's own IndexedDB (never uploaded or redistributed).

## Next Steps for Mobile Apps & Cloud (Phases 4–5)
1. **Android & iOS via Capacitor:**
   ```bash
   npm run build
   npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
   npx cap add android
   npx cap add ios
   npx cap sync
   ```
2. **Cloud Leaderboards via Supabase:**
   - Create a Supabase project, run `docs/supabase_schema.sql`, install `@supabase/supabase-js`, and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
