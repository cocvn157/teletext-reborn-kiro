import { describe, expect, it } from 'vitest';
import {
  FRAME_COLS,
  FRAME_ROWS,
  MAX_PAGE,
  MIN_PAGE,
  TELETEXT_CONTROL_CODES,
  TELETEXT_HEX_PALETTE,
  TOTAL_CELLS,
  compileTelemetryToTeletext,
  computeFrameChecksum,
  createBlankCell,
  createEmptyGrid,
  decodeMosaicMask,
  drawHorizontalRule,
  encodeMosaicMask,
  fillRowBackground,
  finalizeFrame,
  formatHeaderClock,
  formatHeaderDate,
  isValidPageNumber,
  mosaicMaskToChar,
  parsePageInput,
  renderMosaicBarChart,
  sanitizeTeletextChar,
  verifyFrameBytes,
  wrapTextToWidth,
  writeBroadcastHeader,
  writeControlStreamRow,
  writeFastextBar,
  writeMosaicCell,
  writeRowText,
} from '../shared/teletextEngine';
import {
  MAGAZINE_DIRECTORY,
  buildCompilerSandboxPage,
  buildFinOpsMosaicPage,
  buildIndexPage,
  buildPipelinePage,
  buildSubtitleOverlayPage,
  buildUnassignedPage,
  buildWarRoomPage,
  createInitialOpsState,
  routePage,
} from '../shared/magazinePages';

describe('ETS 300 706 Teletext Core Grid & Invariants', () => {
  it('enforces exact 40x24 dimensions and 960 total cells', () => {
    expect(FRAME_COLS).toBe(40);
    expect(FRAME_ROWS).toBe(24);
    expect(TOTAL_CELLS).toBe(960);
    const grid = createEmptyGrid();
    expect(grid.length).toBe(24);
    expect(grid.every((row) => row.length === 40)).toBe(true);
  });

  it('creates blank cells with default attributes', () => {
    const cell = createBlankCell();
    expect(cell.char).toBe(' ');
    expect(cell.fg).toBe('white');
    expect(cell.bg).toBe('black');
    expect(cell.doubleHeight).toBe(false);
    expect(cell.doubleHeightBottom).toBe(false);
    expect(cell.flashing).toBe(false);
    expect(cell.conceal).toBe(false);
    expect(cell.boxOverlay).toBe(false);
    expect(cell.mosaic).toBe(false);
    expect(cell.mosaicMask).toBe(0);
  });

  it('exposes all Teletext Level 1.5 control codes', () => {
    expect(TELETEXT_CONTROL_CODES.alphaRed).toBe(0x01);
    expect(TELETEXT_CONTROL_CODES.alphaGreen).toBe(0x02);
    expect(TELETEXT_CONTROL_CODES.alphaYellow).toBe(0x03);
    expect(TELETEXT_CONTROL_CODES.alphaBlue).toBe(0x04);
    expect(TELETEXT_CONTROL_CODES.alphaMagenta).toBe(0x05);
    expect(TELETEXT_CONTROL_CODES.alphaCyan).toBe(0x06);
    expect(TELETEXT_CONTROL_CODES.alphaWhite).toBe(0x07);
    expect(TELETEXT_CONTROL_CODES.flashing).toBe(0x08);
    expect(TELETEXT_CONTROL_CODES.boxOverlay).toBe(0x0b);
    expect(TELETEXT_CONTROL_CODES.doubleHeight).toBe(0x0d);
    expect(TELETEXT_CONTROL_CODES.conceal).toBe(0x18);
  });

  it('defines authentic Teletext RGB hex palette', () => {
    expect(TELETEXT_HEX_PALETTE.yellow).toBe('#FFFF00');
    expect(TELETEXT_HEX_PALETTE.cyan).toBe('#00FFFF');
    expect(TELETEXT_HEX_PALETTE.green).toBe('#00FF00');
    expect(TELETEXT_HEX_PALETTE.red).toBe('#FF3333');
    expect(TELETEXT_HEX_PALETTE.black).toBe('#000000');
  });

  it('sanitizes non-ASCII characters safely', () => {
    expect(sanitizeTeletextChar('A')).toBe('A');
    expect(sanitizeTeletextChar('~')).toBe('~');
    expect(sanitizeTeletextChar('\n')).toBe(' ');
    expect(sanitizeTeletextChar('')).toBe(' ');
    expect(sanitizeTeletextChar('\u2588')).toBe('\u2588');
  });

  it('clips writeRowText strictly at column 40', () => {
    const grid = createEmptyGrid();
    const longStr = 'X'.repeat(65);
    writeRowText(grid, 5, 10, longStr, { fg: 'cyan' });
    expect(grid[5].length).toBe(40);
    expect(grid[5][9].char).toBe(' ');
    expect(grid[5][10].char).toBe('X');
    expect(grid[5][39].char).toBe('X');
  });

  it('ignores out-of-bounds row writes safely', () => {
    const grid = createEmptyGrid();
    writeRowText(grid, -1, 0, 'OUT');
    writeRowText(grid, 24, 0, 'OUT');
    expect(grid.length).toBe(24);
  });

  it('marks row+1 as doubleHeightBottom when doubleHeight is written', () => {
    const grid = createEmptyGrid();
    writeRowText(grid, 1, 2, 'HELLO', { fg: 'yellow', bg: 'blue', doubleHeight: true });
    expect(grid[1][2].doubleHeight).toBe(true);
    expect(grid[1][2].char).toBe('H');
    expect(grid[2][2].doubleHeightBottom).toBe(true);
    expect(grid[2][6].doubleHeightBottom).toBe(true);
  });

  it('does not overflow doubleHeight onto row 24 when placed at row 23', () => {
    const grid = createEmptyGrid();
    writeRowText(grid, 23, 0, 'BOTTOM', { doubleHeight: true });
    expect(grid[23][0].doubleHeight).toBe(false);
    expect(grid.length).toBe(24);
  });

  it('fills row background and horizontal rule accurately', () => {
    const grid = createEmptyGrid();
    fillRowBackground(grid, 3, 'blue', 'yellow', true);
    expect(grid[3].every((c) => c.bg === 'blue' && c.fg === 'yellow' && c.boxOverlay)).toBe(true);
    drawHorizontalRule(grid, 4, 'green', 'black', '=');
    expect(grid[4].every((c) => c.char === '=' && c.fg === 'green')).toBe(true);
  });

  it('parses Level 1.5 serial control stream tokens with spacing cells', () => {
    const grid = createEmptyGrid();
    writeControlStreamRow(grid, 6, [
      { attr: 'alphaYellow', text: 'ALERT:' },
      { attr: 'alphaRed' },
      { attr: 'flashing', text: 'SEV-1' },
      { attr: 'steady' },
      { attr: 'conceal', text: 'SECRET' },
    ]);
    // Col 0 is control spacing cell, cols 1..6 are ALERT:
    expect(grid[6][0].char).toBe(' ');
    expect(grid[6][1].char).toBe('A');
    expect(grid[6][1].fg).toBe('yellow');
    // After ALERT: (col 7 = alphaRed, col 8 = flashing), SEV-1 starts at col 9
    expect(grid[6][9].char).toBe('S');
    expect(grid[6][9].fg).toBe('red');
    expect(grid[6][9].flashing).toBe(true);
    // Secret starts after steady + conceal cells
    const secretStart = grid[6].findIndex((c) => c.conceal && c.char === 'S');
    expect(secretStart).toBeGreaterThan(13);
  });
});

describe('Header Clock, Fastext, and Page Router', () => {
  it('formats header clock as HH:MM/SS', () => {
    const d = new Date(2026, 11, 3, 9, 4, 7);
    expect(formatHeaderClock(d)).toBe('09:04/07');
  });

  it('formats header date as DDD DD MMM', () => {
    const d = new Date(2026, 11, 3, 9, 4, 7);
    expect(formatHeaderDate(d)).toBe('Thu 03 Dec');
  });

  it('writes Row 0 broadcast header strictly in 40 columns', () => {
    const grid = createEmptyGrid();
    const d = new Date(2026, 11, 3, 14, 22, 55);
    writeBroadcastHeader(grid, 200, 'OPSFAX', d);
    const rowText = grid[0].map((c) => c.char).join('');
    expect(rowText.length).toBe(40);
    expect(rowText.startsWith('P200 OPSFAX 200')).toBe(true);
    expect(rowText).toContain('14:22/55');
  });

  it('renders partial 3-digit typing buffer in header', () => {
    const grid = createEmptyGrid();
    writeBroadcastHeader(grid, 100, 'OPSFAX', new Date(), '20');
    const rowText = grid[0].map((c) => c.char).join('');
    expect(rowText.startsWith('P20_')).toBe(true);
  });

  it('writes Row 23 Fastext 4-key navigation bar across 40 columns', () => {
    const grid = createEmptyGrid();
    writeFastextBar(grid, {
      red: { label: 'WARRM', page: 200 },
      green: { label: 'CICD', page: 300 },
      yellow: { label: 'FINOPS', page: 400 },
      blue: { label: 'SUBS', page: 888 },
    });
    expect(grid[23][0].fg).toBe('red');
    expect(grid[23][10].fg).toBe('green');
    expect(grid[23][20].fg).toBe('yellow');
    expect(grid[23][30].fg).toBe('blue');
    const barText = grid[23].map((c) => c.char).join('');
    expect(barText).toContain('WARRM 200');
    expect(barText).toContain('SUBS 888');
  });

  it('validates page numbers in 100..899 range', () => {
    expect(MIN_PAGE).toBe(100);
    expect(MAX_PAGE).toBe(899);
    expect(isValidPageNumber(100)).toBe(true);
    expect(isValidPageNumber(899)).toBe(true);
    expect(isValidPageNumber(888)).toBe(true);
    expect(isValidPageNumber(99)).toBe(false);
    expect(isValidPageNumber(900)).toBe(false);
    expect(isValidPageNumber(200.5)).toBe(false);
  });

  it('parses 3-digit numeric page input strings', () => {
    expect(parsePageInput('200')).toBe(200);
    expect(parsePageInput('P400')).toBe(400);
    expect(parsePageInput('888')).toBe(888);
    expect(parsePageInput('099')).toBeNull();
    expect(parsePageInput('12')).toBeNull();
    expect(parsePageInput('900')).toBeNull();
  });
});

describe('2x3 Mosaic Block Graphics', () => {
  it('encodes and decodes 6-bit 2x3 mosaic masks accurately', () => {
    const mask = encodeMosaicMask(true, false, true, true, false, true);
    expect(mask).toBe(1 + 4 + 8 + 32);
    const decoded = decodeMosaicMask(mask);
    expect(decoded).toEqual([
      [true, false],
      [true, true],
      [false, true],
    ]);
  });

  it('maps full, empty, and half mosaic masks to deterministic characters', () => {
    expect(mosaicMaskToChar(0x00)).toBe(' ');
    expect(mosaicMaskToChar(0x3f)).toBe('\u2588');
    expect(mosaicMaskToChar(0x0f)).toBe('\u2580');
    expect(mosaicMaskToChar(0x3c)).toBe('\u2584');
  });

  it('writes mosaic cells onto the grid', () => {
    const grid = createEmptyGrid();
    writeMosaicCell(grid, 10, 15, 0x3f, 'yellow');
    expect(grid[10][15].mosaic).toBe(true);
    expect(grid[10][15].mosaicMask).toBe(0x3f);
    expect(grid[10][15].fg).toBe('yellow');
  });

  it('renders multi-row 2x3 mosaic bar charts within bounds', () => {
    const grid = createEmptyGrid();
    renderMosaicBarChart(
      grid,
      5,
      4,
      10,
      4,
      [10, 20, 40, 80, 100, 60, 30, 90],
      (v) => (v > 75 ? 'red' : 'green'),
    );
    const mosaicCells = grid
      .slice(5, 9)
      .flatMap((row) => row.slice(4, 14))
      .filter((cell) => cell.mosaic);
    expect(mosaicCells.length).toBe(40);
    expect(mosaicCells.some((c) => c.mosaicMask > 0)).toBe(true);
    expect(mosaicCells.some((c) => c.fg === 'red')).toBe(true);
  });
});

describe('JSON-to-40x24 Frame Compiler & Byte Verification', () => {
  it('wraps long text strictly at 40 columns without breaking words unnecessarily', () => {
    const lines = wrapTextToWidth(
      'Upstream Redis cluster slot migration timeout on shard-04 during failover',
      40,
    );
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.every((l) => l.length <= 40)).toBe(true);
  });

  it('hard-splits single oversized tokens exceeding 40 columns', () => {
    const token = 'A'.repeat(95);
    const lines = wrapTextToWidth(token, 40);
    expect(lines).toEqual(['A'.repeat(40), 'A'.repeat(40), 'A'.repeat(15)]);
  });

  it('compiles valid JSON object into verified 960-byte 40x24 frame', () => {
    const res = compileTelemetryToTeletext({
      service: 'auth-edge',
      severity: 'SEV-1',
      region: 'us-east-1',
      error_rate: '12.5%',
      details: 'Connection reset by peer across all worker pods in availability zone A',
    });
    expect(res.verification.valid).toBe(true);
    expect(res.verification.rowCount).toBe(24);
    expect(res.verification.colCountsOk).toBe(true);
    expect(res.verification.totalCells).toBe(960);
    expect(res.verification.packetBytes).toBe(960);
    expect(res.wrappedBodyLines.every((l) => l.length <= 40)).toBe(true);
  });

  it('truncates oversized JSON payloads cleanly with +N MORE banner', () => {
    const bigPayload: Record<string, string> = {};
    for (let i = 0; i < 30; i++) {
      bigPayload[`metric_${i}`] = `value_${i}_ok`;
    }
    const res = compileTelemetryToTeletext(bigPayload);
    expect(res.verification.valid).toBe(true);
    expect(res.truncatedLines).toBeGreaterThan(0);
    expect(res.wrappedBodyLines[res.wrappedBodyLines.length - 1]).toContain('MORE LINES TRUNCATED');
  });

  it('handles malformed JSON string gracefully without throwing', () => {
    const res = compileTelemetryToTeletext('{ bad json');
    expect(res.verification.valid).toBe(true);
    expect(res.wrappedBodyLines.some((l) => l.includes('JSON PARSE ERROR'))).toBe(true);
  });

  it('compiles arrays and nested objects cleanly', () => {
    const res = compileTelemetryToTeletext([
      { node: 'n1', status: 'HEALTHY' },
      { node: 'n2', status: 'DEGRADED' },
    ]);
    expect(res.verification.valid).toBe(true);
    expect(res.wrappedBodyLines.some((l) => l.includes('[0].NODE'))).toBe(true);
    expect(res.wrappedBodyLines.some((l) => l.includes('[1].STATUS'))).toBe(true);
  });

  it('detects tampered frame checksum or row dimensions in verifyFrameBytes', () => {
    const state = createInitialOpsState(new Date(2026, 11, 3, 12, 0, 0));
    const frame = buildIndexPage(state);
    expect(verifyFrameBytes(frame).valid).toBe(true);

    // Tamper cell without recomputing checksum
    frame.rows[5][5].char = 'Z';
    const tampered = verifyFrameBytes(frame);
    expect(tampered.valid).toBe(false);
    expect(tampered.errors.some((e) => e.includes('Checksum mismatch'))).toBe(true);
  });

  it('computes deterministic checksums for identical frames', () => {
    const gridA = createEmptyGrid();
    const gridB = createEmptyGrid();
    writeRowText(gridA, 5, 0, 'TEST', { fg: 'cyan' });
    writeRowText(gridB, 5, 0, 'TEST', { fg: 'cyan' });
    expect(computeFrameChecksum(gridA)).toBe(computeFrameChecksum(gridB));
  });

  it('finalizes frame with 960 packetBytes and valid Fastext bar', () => {
    const grid = createEmptyGrid();
    const frame = finalizeFrame({
      page: 100,
      title: 'Test',
      grid,
      fastext: {
        red: { label: 'R', page: 200 },
        green: { label: 'G', page: 300 },
        yellow: { label: 'Y', page: 400 },
        blue: { label: 'B', page: 888 },
      },
    });
    expect(frame.packetBytes).toBe(960);
    expect(verifyFrameBytes(frame).valid).toBe(true);
  });
});

describe('Magazine Pages (P100..P899)', () => {
  const fixedNow = new Date(2026, 11, 3, 15, 30, 45);

  it('builds P100 Main Broadcast Index with valid 40x24 verification', () => {
    const state = createInitialOpsState(fixedNow);
    const frame = buildIndexPage(state);
    expect(frame.page).toBe(100);
    expect(verifyFrameBytes(frame).valid).toBe(true);
    const flat = frame.rows.map((r) => r.map((c) => c.char).join('')).join('\n');
    expect(flat).toContain('CEEFAX OPSFAX 1984');
    expect(flat).toContain('P200');
  });

  it('builds P200 Incident War-Room with flashing SEV-1 when unacknowledged', () => {
    const state = createInitialOpsState(fixedNow);
    const frame = buildWarRoomPage(state);
    expect(frame.page).toBe(200);
    expect(verifyFrameBytes(frame).valid).toBe(true);
    const hasFlashing = frame.rows.some((r) => r.some((c) => c.flashing));
    expect(hasFlashing).toBe(true);
  });

  it('clears flashing SEV-1 alarm on P200 when all incidents are acknowledged', () => {
    const state = createInitialOpsState(fixedNow);
    state.incidents = state.incidents.map((i) => ({ ...i, acknowledged: true, ackBy: 'SRE' }));
    const frame = buildWarRoomPage(state);
    expect(verifyFrameBytes(frame).valid).toBe(true);
    const flat = frame.rows.map((r) => r.map((c) => c.char).join('')).join('\n');
    expect(flat).toContain('WAR-ROOM: INCIDENTS ACK');
  });

  it('includes concealed on-call PIN cells on P200', () => {
    const state = createInitialOpsState(fixedNow);
    const frame = buildWarRoomPage(state);
    const concealed = frame.rows[18].filter((c) => c.conceal);
    expect(concealed.length).toBeGreaterThan(0);
  });

  it('scrolls the P200 ticker cleanly across ticks', () => {
    const s1 = createInitialOpsState(fixedNow);
    const s2 = createInitialOpsState(fixedNow);
    s2.tick = 5;
    const f1 = buildWarRoomPage(s1);
    const f2 = buildWarRoomPage(s2);
    const line1 = f1.rows[20].map((c) => c.char).join('');
    const line2 = f2.rows[20].map((c) => c.char).join('');
    expect(line1).not.toBe(line2);
  });

  it('builds P300 CI/CD & Rollback Pipeline magazine', () => {
    const state = createInitialOpsState(fixedNow);
    const frame = buildPipelinePage(state);
    expect(frame.page).toBe(300);
    expect(verifyFrameBytes(frame).valid).toBe(true);
    const flat = frame.rows.map((r) => r.map((c) => c.char).join('')).join('\n');
    expect(flat).toContain('CI/CD & ROLLBACK PIPE');
    expect(flat).toContain('ROLLBACK');
  });

  it('builds P400 FinOps Mosaic Monitor with 2x3 mosaic cells', () => {
    const state = createInitialOpsState(fixedNow);
    const frame = buildFinOpsMosaicPage(state);
    expect(frame.page).toBe(400);
    expect(verifyFrameBytes(frame).valid).toBe(true);
    const mosaicCount = frame.rows.flat().filter((c) => c.mosaic).length;
    expect(mosaicCount).toBeGreaterThan(100);
  });

  it('builds P500 Compiler Sandbox page from state.customJsonInput', () => {
    const state = createInitialOpsState(fixedNow);
    const frame = buildCompilerSandboxPage(state);
    expect(frame.page).toBe(500);
    expect(verifyFrameBytes(frame).valid).toBe(true);
  });

  it('builds P888 Live Alert Subtitle Overlay with boxOverlay mode active', () => {
    const state = createInitialOpsState(fixedNow);
    const frame = buildSubtitleOverlayPage(state);
    expect(frame.page).toBe(888);
    expect(frame.boxMode).toBe(true);
    expect(verifyFrameBytes(frame).valid).toBe(true);
    const boxCells = frame.rows.flat().filter((c) => c.boxOverlay);
    expect(boxCells.length).toBeGreaterThan(0);
  });

  it('builds unassigned carousel page for arbitrary valid page numbers', () => {
    const state = createInitialOpsState(fixedNow);
    const frame = buildUnassignedPage(742, state);
    expect(frame.page).toBe(742);
    expect(verifyFrameBytes(frame).valid).toBe(true);
    const flat = frame.rows.map((r) => r.map((c) => c.char).join('')).join('\n');
    expect(flat).toContain('PAGE P742 NOT ASSIGNED');
  });

  it('routes P100..P899 deterministically and falls back out-of-range to P100', () => {
    const state = createInitialOpsState(fixedNow);
    expect(routePage(100, state).page).toBe(100);
    expect(routePage(200, state).page).toBe(200);
    expect(routePage(300, state).page).toBe(300);
    expect(routePage(400, state).page).toBe(400);
    expect(routePage(500, state).page).toBe(500);
    expect(routePage(888, state).page).toBe(888);
    expect(routePage(345, state).page).toBe(345);
    expect(routePage(50, state).page).toBe(100);
    expect(MAGAZINE_DIRECTORY.length).toBe(6);
  });
});
