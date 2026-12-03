# Implementation Tasks — TeletextReborn 1984

- [x] **Task 1: Establish ETS 300 706 Frame Constants & Types (`shared/teletextEngine.ts`)**
  - Define `FRAME_COLS = 40`, `FRAME_ROWS = 24`, `TOTAL_CELLS = 960`, Level 1.5 attributes (`alpha*`, `doubleHeight`, `flashing`, `conceal`, `boxOverlay`).
  - Implement blank frame allocator, row writer with strict column clipping, and header clock formatter (`HH:MM/SS`).

- [x] **Task 2: Implement 2×3 Mosaic Graphics & Double-Height Helpers (`shared/teletextEngine.ts`)**
  - Implement `encodeMosaicMask(tl, tr, ml, mr, bl, br)` and `renderMosaicBarChart()` for `P400` FinOps & latency charts.
  - Ensure `doubleHeight` rows automatically clear/mark `r + 1` as `doubleHeightBottom`.

- [x] **Task 3: Implement JSON-to-40×24 Frame Compiler (`compileTelemetryToTeletext`)**
  - Support arbitrary JSON payloads, extract key telemetry fields (`service`, `severity`, `status`, `latency`, `cost`, `message`), wrap lines cleanly to `<= 40` chars, and emit byte-verified `TeletextFrame`.

- [x] **Task 4: Build Live Ops Magazine Pages (`shared/magazinePages.ts`)**
  - Implement `P100` Index, `P200` Incident War-Room (with interactive ACK), `P300` CI/CD Pipeline, `P400` FinOps Mosaic, `P500` Compiler Sandbox, and `P888` Live Subtitle Overlay (`boxOverlay`).
  - Support `P100`–`P899` routing with fallback "PAGE NOT IN CAROUSEL" diagnostic page for unassigned numbers.

- [x] **Task 5: Build Broadcast Monitor Studio UI (`web/`)**
  - Apply `unslop` craft principles: `#080A0C` monitor bezel, `#0E1116` frame well, `#000000` 40×24 CRT screen, crisp `IBM Plex Mono`, authentic Teletext primary colors, Fastext R/G/Y/B footer buttons, keyboard `0–9` & `R/G/Y/B` navigation, CRT scanline toggle, Conceal Reveal toggle, and live War-Room ACK / Compiler Sandbox controls.

- [x] **Task 6: Unit Tests & Visual/Browser QA (`tests/teletextEngine.test.ts`)**
  - Write `>= 42` deterministic unit tests covering 40×24 grid invariants, Level 1.5 attributes, mosaic bitmasks, page router (`100`–`899`), Fastext links, JSON compiler wrapping & truncation, and `P888` `boxOverlay` mode.
  - Verify `npx.cmd tsc --noEmit`, `npx.cmd vitest run`, `npm.cmd run build`, Playwright Chrome QA (`0` errors), and HD `1280×720` demo capture.
