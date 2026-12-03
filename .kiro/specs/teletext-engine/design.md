# Design — TeletextReborn 1984 (`teletext-engine`)

## 1. Architecture Overview
TeletextReborn separates the deterministic **ETS 300 706 Frame Engine** (`shared/`) from the **Broadcast Monitor UI** (`web/`), allowing headless packet compilation, strict unit verification in Node/Vitest, and zero-flicker 60fps React rendering.

```
Telemetry JSON / Ops State
         │
         ▼
shared/teletextEngine.ts
  ├── Frame Grid Builder (40 cols × 24 rows, Row 0 header, Row 23 Fastext)
  ├── Level 1.5 Attribute State Machine (colors, doubleHeight, flashing, conceal, boxOverlay)
  ├── 2×3 Mosaic Encoder (6-bit pixel mask -> Sextant/Block glyph)
  └── compileTelemetryToTeletext() -> Wrapped & Byte-Verified Frame
         │
         ▼
shared/magazinePages.ts
  ├── P100 Main Broadcast Index
  ├── P200 Incident War-Room (SEV-1 ticker + ACK state)
  ├── P300 CI/CD & Rollback Pipeline Magazine
  ├── P400 FinOps Cost & Latency Mosaic Charts
  ├── P500 JSON-to-Teletext Compiler Sandbox
  └── P888 Live Alert Subtitle Overlay (boxOverlay)
         │
         ▼
web/App.tsx + web/components/TeletextScreen.tsx
  ├── Deep broadcast monitor bezel (#080A0C) & frame well (#0E1116)
  ├── Pure black (#000000) 40×24 CRT matrix in IBM Plex Mono
  ├── Numeric 3-digit channel jumper (0–9) + Fastext R/G/Y/B keys
  └── Optional CRT scanline & reveal-conceal switches
```

## 2. Core Data Structures
- `TeletextColor`: `'black' | 'red' | 'green' | 'yellow' | 'blue' | 'magenta' | 'cyan' | 'white'`
- `TeletextCell`: `{ char: string; fg: TeletextColor; bg: TeletextColor; doubleHeight?: boolean; doubleHeightBottom?: boolean; flashing?: boolean; conceal?: boolean; boxOverlay?: boolean; mosaic?: boolean; }`
- `FastextLinks`: `{ red: { label: string; page: number }; green: ...; yellow: ...; blue: ... }`
- `TeletextFrame`: `{ page: number; subpage: number; title: string; rows: TeletextCell[][]; fastext: FastextLinks; boxMode: boolean; packetBytes: number; checksumHex: string; }`

## 3. Hardware Invariants
1. **Double-Height Span (`doubleHeight`)**: Setting double-height on row `r` automatically reserves row `r + 1` as `doubleHeightBottom: true` so the CRT renderer stretches the top row cleanly over 2 vertical rows without overlapping text.
2. **Packet Byte Verification**: Every frame computes an explicit 40×24 cell count (`960`), 7-bit + parity VBI packet count (`24 packets × 40 bytes = 960 bytes`), and FNV-1a/CRC-style hex checksum for deterministic frame diffing.
3. **2×3 Mosaic Block Rendering**: Each cell represents a 2-column × 3-row bitmask (`bits 0..5`: TL, TR, ML, MR, BL, BR), enabling authentic 80×72 sub-pixel bar charts and latency sparklines on `P400`.
