# Technical Steering — TeletextReborn 1984

## Tech Stack
- **Language:** TypeScript 5.8 (`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`)
- **Core Engine:** Pure TypeScript in `shared/teletextEngine.ts` and `shared/magazinePages.ts` (zero DOM dependencies so tests run natively in Node via Vitest)
- **Frontend:** React 19 + Vite 6 + Tailwind CSS v4 + `@fontsource/ibm-plex-mono` + `@fontsource/ibm-plex-sans` + `lucide-react`
- **Testing:** Vitest 3.1 (`tests/**/*.test.ts`), requiring `>= 42` passing assertions with zero skipped tests

## Strict Coding Invariants
- Never hardcode dimensions outside `FRAME_COLS = 40` and `FRAME_ROWS = 24`.
- All Teletext color tokens map strictly to authentic ETS 300 706 RGB primaries:
  - `black`: `#000000`
  - `red`: `#FF3333`
  - `green`: `#00FF00`
  - `yellow`: `#FFFF00`
  - `blue`: `#3366FF` (readable high-contrast broadcast blue) / `#0000FF` background well
  - `magenta`: `#FF00FF`
  - `cyan`: `#00FFFF`
  - `white`: `#FFFFFF`
- `compileTelemetryToTeletext()` must guarantee deterministic output: every row has length `40`, total rows equal `24`, and `packetBytes === 960`.
- On Windows PowerShell environments, always invoke `npm.cmd` and `npx.cmd` to avoid `PSSecurityException`.
