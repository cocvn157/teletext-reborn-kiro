# Product Steering — TeletextReborn 1984

## Vision
Modern observability dashboards drown incident responders in heavy JavaScript bundles, multi-megabyte charts, and visual noise. **TeletextReborn 1984** resurrects the 1984 BBC Ceefax / ETS 300 706 Teletext broadcast protocol (originally designed to transmit real-time news, weather, and subtitles in 40×24 fixed character frames inside analog TV Vertical Blanking Intervals) as a hyper-dense, zero-clutter SRE & Developer Telemetry Terminal.

## Core Design Principles
1. **Constraint Breeds Clarity:** Every frame is strictly `40 columns × 24 rows` (`960` bytes). If a metric or incident cannot fit in 40×24 Teletext cells, the signal is refined—never shrunk into unreadable 8px text.
2. **Instant Keyboard-First Broadcast Routing:** Operators jump directly via 3-digit magazine numbers (`P100`–`P899`) or single-letter Fastext keys (`R`, `G`, `Y`, `B`), just like a 1984 Sony Trinitron remote.
3. **Zero AI-Slop Aesthetics:** No neon purple gradients, no decorative glowing orbs, no emoji clutter. Pure broadcast studio monitor hardware (`#080A0C` bezel, `#0E1116` frame well, `#000000` CRT screen) with crisp `IBM Plex Mono` and authentic Teletext Level 1.5 primaries.
4. **Live-Ops Utility:** Every magazine carries real operational semantics—SEV-1 ACK state (`P200`), CI/CD rollback status (`P300`), FinOps `2×3` mosaic sparklines (`P400`), live JSON-to-Teletext frame compilation (`P500`), and `P888` alert subtitle overlay (`boxOverlay`).
