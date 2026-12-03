# Requirements — TeletextReborn 1984 Engine (`teletext-engine`)

## 1. Introduction
TeletextReborn 1984 resurrects the 1984 BBC Ceefax / ETS 300 706 Level 1.5 Teletext broadcast standard as a zero-overhead, high-signal developer operations and incident telemetry terminal. Every rendered screen strictly conforms to the hardware Teletext character cell matrix (`40 columns × 24 rows = 960 cells`).

## 2. Functional Requirements

### Requirement 1: Strict 40×24 Character Frame Matrix
- **User Story:** As a broadcast/SRE operator, I want every Teletext frame to occupy an exact 40-column by 24-row grid so that layout never overflows, wraps unpredictably, or drifts from authentic VBI (Vertical Blanking Interval) packets.
- **Acceptance Criteria:**
  1. `FRAME_COLS` SHALL equal `40` and `FRAME_ROWS` SHALL equal `24`.
  2. Row `0` SHALL be reserved for the broadcast header (`Pxxx` service tag, rolling page counter, and `headerClock` `HH:MM/SS`).
  3. Rows `1` through `22` SHALL carry body telemetry, double-height banners, or `2×3` mosaic charts.
  4. Row `23` SHALL be reserved for the Fastext 4-key navigation bar (Red, Green, Yellow, Blue).
  5. Every serialized frame packet SHALL verify `40 * 24 === 960` bytes/cells in UTF-8/7-bit parity payload validation.

### Requirement 2: Teletext Level 1.5 Control Attributes & Mosaic Graphics
- **User Story:** As a telemetry designer, I want authentic Teletext spacing/serial attributes and `2×3` mosaic block characters so that headers, alerts, and sparkline charts render like genuine 1984 Mullard SAA5050 CRT output.
- **Acceptance Criteria:**
  1. The engine SHALL support Teletext foreground colors: `alphaRed`, `alphaGreen`, `alphaYellow`, `alphaBlue`, `alphaCyan`, `alphaMagenta`, `alphaWhite`, and `alphaBlack`.
  2. The engine SHALL support `doubleHeight`, `flashing`, `conceal` (revealed on user toggle), and `boxOverlay` (used on `P888` live subtitle overlay).
  3. Mosaic mode SHALL encode `2×3` sub-pixel bitmasks (`0x00`–`0x3F`) into Unicode/block glyphs (`\u2800` / Sextant / separated block fallback) for `P400` FinOps cost & latency sparklines.

### Requirement 3: Magazine Page Router (`P100`–`P899`) & Fastext Links
- **User Story:** As an engineer during an incident, I want instant numeric 3-digit channel jumping (`100`–`899`) and single-key Fastext links (`R`/`G`/`Y`/`B`) without mouse hunting.
- **Acceptance Criteria:**
  1. Valid magazine page numbers SHALL span `100` through `899` (Magazines `1`–`8`).
  2. Built-in live ops pages SHALL include `P100` (Main Index), `P200` (Incident War-Room), `P300` (CI/CD & Rollback), `P400` (FinOps Sparkline Mosaic), `P500` (JSON-to-Teletext Compiler Sandbox), and `P888` (Live Alert Subtitle Overlay).
  3. Typing any 3 digits (`0–9`) SHALL buffer into the header (`P2__` -> `P20_` -> `P200`) and jump immediately upon the 3rd digit.
  4. Pressing `R`, `G`, `Y`, or `B` (or clicking the Fastext keys) SHALL jump to the page defined in the current page's Fastext link descriptor.

### Requirement 4: JSON-to-40×24 Frame Compiler (`compileTelemetryToTeletext`)
- **User Story:** As a platform engineer, I want to pipe arbitrary JSON incident alerts, CI events, or metrics into a compiler that outputs a valid, strictly wrapped 40×24 Teletext frame.
- **Acceptance Criteria:**
  1. `compileTelemetryToTeletext(input, options)` SHALL accept arbitrary JSON objects or arrays, extract severity/service/summary/metrics fields, and wrap lines strictly at `<= 40` columns (accounting for control attribute spacing).
  2. Oversized payloads SHALL truncate cleanly with explicit `+N MORE` continuation metadata rather than overflowing `24` rows.
  3. The compiler SHALL return byte verification metadata (`totalCells: 960`, `packetBytes: 960`, `truncatedLines`, `checksumHex`).
