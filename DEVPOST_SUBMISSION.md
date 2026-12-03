# Devpost Submission — TeletextReborn 1984 (`teletext-reborn-kiro`)

## Project Metadata
- **Project Name:** TeletextReborn 1984
- **Track / Category:** Resurrection (`$5,000` Category + Grand Prize eligible)
- **Live App URL:** https://cocvn157.github.io/teletext-reborn-kiro/
- **GitHub Repository:** https://github.com/cocvn157/teletext-reborn-kiro
- **Demo Video (1280×720 H.264 MP4):** https://cdn.jsdelivr.net/gh/cocvn157/teletext-reborn-kiro@media/teletext-reborn-demo.mp4
- **License:** MIT (`2026 Luu Quoc Trung (@cocvn157)`)
- **Action Required Before Submitting on Devpost:** Attach your personal **Kiro User ID** in the Devpost submission form.

---

## Inspiration (Resurrection Pitch)
In 1984, BBC Ceefax and the ETS 300 706 Teletext standard delivered live news, financial tickers, weather maps, and closed captions inside analog TV Vertical Blanking Intervals using just **40 columns × 24 rows (960 bytes)** per frame. Meanwhile, modern DevOps and SRE dashboards require megabytes of JavaScript and sprawling multi-panel UIs just to tell an engineer whether checkout is down.

**TeletextReborn 1984** resurrects authentic 1984 Teletext broadcast engineering for modern cloud operations—proving that a strict 960-byte hardware grid forces maximum operational clarity.

## What It Does
- **ETS 300 706 40×24 Frame Engine:** Enforces exact `40×24` cell bounds, `Row 0` rolling `HH:MM/SS` broadcast clock, `Row 23` Fastext Red/Green/Yellow/Blue navigation, and Level 1.5 control attributes (`alphaRed..alphaWhite`, `doubleHeight`, `flashing`, `conceal`, `boxOverlay`).
- **6 Live Ops Broadcast Magazines (`P100`–`P888`):**
  - `P100` Main Broadcast Index
  - `P200` Incident War-Room with flashing `SEV-1` alarm, concealed on-call bridge PIN (`C` to reveal), rolling ticker, and live ACK (`A`)
  - `P300` CI/CD & Rollback Pipeline tracker
  - `P400` FinOps Cloud Burn & P99 Latency charts rendered with authentic **`2×3` Teletext block-mosaic graphics** (`72` sub-pixel bars per chart!)
  - `P500` Live JSON-to-40×24 Telemetry Compiler Sandbox with strict line wrapping and FNV-1a checksum verification
  - `P888` Live Alert Subtitle Overlay (`boxOverlay` mode)

## How We Built It with Kiro (`.kiro/` Breakdown)
The `.kiro/` directory drove the architecture from requirements through automated verification:
- **Specs (`.kiro/specs/teletext-engine/`):**
  - `requirements.md` — Formalized EARS acceptance criteria for the 40×24 matrix, Level 1.5 attributes, `P100`–`P899` router, and `compileTelemetryToTeletext()`.
  - `design.md` — Separated pure Node-testable frame logic (`shared/`) from the CRT broadcast terminal UI (`web/`), documenting `doubleHeight` row-pair reservations and `2×3` mosaic bitmask layouts.
  - `tasks.md` — Sequenced implementation and verification milestones.
- **Steering (`.kiro/steering/`):**
  - `product.md` — Enforced keyboard-first `0–9` / `R G Y B` navigation and zero-AI-slop hardware monitor craft.
  - `tech.md` — Locked TypeScript strictness, ETS 300 706 RGB primary hex tokens, and `960`-byte packet invariants.
- **Agent Hook (`.kiro/hooks/verify-teletext-grid.kiro.hook`):**
  - Automatically runs `npx.cmd tsc --noEmit && npx.cmd vitest run` on edits to `shared/`, `web/`, or `tests/` to guarantee the 40×24 invariants never regress.

## Challenges & Accomplishments
- Rendering `doubleHeight` Teletext rows and `2×3` sub-pixel mosaic bars inside a responsive `40×24` monospace CRT grid with zero horizontal overflow on mobile (`390px`) and crisp `IBM Plex Mono` alignment on desktop.
- Verified with **42 passing Vitest unit tests**, zero TypeScript errors, and headless Chrome Playwright QA (`CONSOLE_ERR=0`, `PAGE_ERR=0`, `BROKEN_IMG=0`, `MOBILE_OVERFLOW=False`).
