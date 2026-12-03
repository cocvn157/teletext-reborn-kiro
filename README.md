# TeletextReborn 1984 (`teletext-reborn-kiro`)

**Category:** Kiroween 2026 — **Resurrection**  
**Live Terminal:** https://cocvn157.github.io/teletext-reborn-kiro/  
**Demo Video (HD 1280×720):** https://cdn.jsdelivr.net/gh/cocvn157/teletext-reborn-kiro@media/teletext-reborn-demo.mp4

> Resurrecting the 1984 BBC Ceefax / ETS 300 706 Level 1.5 Teletext broadcast protocol as a zero-clutter, 40×24-cell live operations, CI/CD, FinOps, and incident war-room telemetry terminal.

---

## Why Resurrect Teletext in 2026?

Modern observability dashboards bury on-call engineers under heavy megabyte JavaScript bundles, sluggish SVG charts, and endless notification noise. In 1984, broadcast engineers solved real-time information density inside analog TV Vertical Blanking Intervals (VBI) with a strict **`40 columns × 24 rows` (`960` bytes)** frame budget, instant 3-digit channel jumping, and 4-key Fastext links.

**TeletextReborn 1984** brings that exact hardware discipline back to modern developer operations:

1. **Authentic ETS 300 706 / Ceefax Core (`shared/teletextEngine.ts`):**
   - Strict `40×24` (`960` cells) frame matrix with `Row 0` rolling `headerClock` (`HH:MM/SS`), `Rows 1–22` body, and `Row 23` Fastext 4-key navigation bar.
   - Teletext Level 1.5 control attributes: `alphaRed`, `alphaGreen`, `alphaYellow`, `alphaBlue`, `alphaCyan`, `alphaMagenta`, `alphaWhite`, `doubleHeight`, `flashing`, `conceal`, and `boxOverlay` (`0x0B`).
   - True **`2×3` Teletext mosaic block graphics** (6-bit pixel masks rendered crisply inside each character cell) for sub-pixel charts.
   - **JSON-to-40×24 Frame Compiler** (`compileTelemetryToTeletext`) with strict line wrapping, overflow truncation indicators, and FNV-1a byte verification (`verifyFrameBytes`).
2. **Live Ops & Telemetry Broadcast Magazines (`shared/magazinePages.ts`):**
   - `P100` — Main Broadcast Index & live carousel status
   - `P200` — Live Incident War-Room (`SEV-1` flashing alerts, rolling ticker, concealed on-call bridge PIN, and interactive ACK state)
   - `P300` — CI/CD & Rollback Pipeline Magazine
   - `P400` — FinOps Cloud Cost (`$/hr`) & API P99 Latency `2×3` Mosaic Sparklines
   - `P500` — Live JSON-to-Teletext Compiler Sandbox with preset payloads & real-time byte verification
   - `P888` — Live Alert Subtitle Overlay (`boxOverlay` mode)
3. **Kiro Spec-Driven Development (`.kiro/`):**
   - `.kiro/specs/teletext-engine/{requirements,design,tasks}.md`
   - `.kiro/steering/{product,tech}.md`
   - `.kiro/hooks/verify-teletext-grid.kiro.hook`

---

## Keyboard Controls

| Key | Action |
| --- | --- |
| `0`–`9` | Type 3-digit magazine page (`100`–`899`) to jump instantly |
| `R` / `G` / `Y` / `B` | Trigger Red / Green / Yellow / Blue Fastext link |
| `A` | Acknowledge active SEV incidents (`P200`) |
| `C` | Reveal/hide Level 1.5 `conceal` fields |
| `Esc` / `Backspace` | Clear partial 3-digit channel buffer |

---

## Local Development & Verification

```bash
npm install
npx tsc --noEmit
npx vitest run
npm run build
npm run preview
```

## License

MIT License © 2026 [Luu Quoc Trung (@cocvn157)](https://github.com/cocvn157)
