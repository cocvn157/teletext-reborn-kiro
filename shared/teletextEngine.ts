/**
 * TeletextReborn 1984 — ETS 300 706 / BBC Ceefax Level 1.5 Frame Engine
 * Strict 40 columns x 24 rows character matrix (960 cells) with control attributes,
 * 2x3 mosaic graphics, Fastext routing, rolling header clock, and JSON frame compiler.
 */

export const FRAME_COLS = 40;
export const FRAME_ROWS = 24;
export const TOTAL_CELLS = FRAME_COLS * FRAME_ROWS; // 960
export const MIN_PAGE = 100;
export const MAX_PAGE = 899;

export type TeletextColor =
  | 'black'
  | 'red'
  | 'green'
  | 'yellow'
  | 'blue'
  | 'magenta'
  | 'cyan'
  | 'white';

export type TeletextControlAttribute =
  | 'alphaBlack'
  | 'alphaRed'
  | 'alphaGreen'
  | 'alphaYellow'
  | 'alphaBlue'
  | 'alphaMagenta'
  | 'alphaCyan'
  | 'alphaWhite'
  | 'doubleHeight'
  | 'normalHeight'
  | 'flashing'
  | 'steady'
  | 'conceal'
  | 'boxOverlay'
  | 'endBox';

export const TELETEXT_CONTROL_CODES: Record<TeletextControlAttribute, number> = {
  alphaBlack: 0x00,
  alphaRed: 0x01,
  alphaGreen: 0x02,
  alphaYellow: 0x03,
  alphaBlue: 0x04,
  alphaMagenta: 0x05,
  alphaCyan: 0x06,
  alphaWhite: 0x07,
  flashing: 0x08,
  steady: 0x09,
  endBox: 0x0a,
  boxOverlay: 0x0b,
  normalHeight: 0x0c,
  doubleHeight: 0x0d,
  conceal: 0x18,
};

export const TELETEXT_HEX_PALETTE: Record<TeletextColor, string> = {
  black: '#000000',
  red: '#FF3333',
  green: '#00FF00',
  yellow: '#FFFF00',
  blue: '#3366FF',
  magenta: '#FF00FF',
  cyan: '#00FFFF',
  white: '#FFFFFF',
};

export interface TeletextCell {
  char: string;
  fg: TeletextColor;
  bg: TeletextColor;
  doubleHeight: boolean;
  doubleHeightBottom: boolean;
  flashing: boolean;
  conceal: boolean;
  boxOverlay: boolean;
  mosaic: boolean;
  /** 6-bit 2x3 mosaic pixel mask (bit 0: TL, 1: TR, 2: ML, 3: MR, 4: BL, 5: BR) */
  mosaicMask: number;
}

export type FastextKey = 'red' | 'green' | 'yellow' | 'blue';

export interface FastextLink {
  label: string;
  page: number;
}

export type FastextLinks = Record<FastextKey, FastextLink>;

export interface TeletextFrame {
  page: number;
  subpage: number;
  title: string;
  rows: TeletextCell[][];
  fastext: FastextLinks;
  boxMode: boolean;
  packetBytes: number;
  checksumHex: string;
  truncatedLines: number;
}

export interface CellStyleOptions {
  fg?: TeletextColor;
  bg?: TeletextColor;
  doubleHeight?: boolean;
  flashing?: boolean;
  conceal?: boolean;
  boxOverlay?: boolean;
}

export interface FrameVerificationResult {
  valid: boolean;
  rowCount: number;
  colCountsOk: boolean;
  totalCells: number;
  packetBytes: number;
  checksumHex: string;
  errors: string[];
}

export interface CompilerOptions {
  page?: number;
  serviceName?: string;
  fastext?: Partial<FastextLinks>;
  now?: Date;
  boxMode?: boolean;
}

export interface CompiledTelemetryResult {
  frame: TeletextFrame;
  verification: FrameVerificationResult;
  wrappedBodyLines: string[];
  truncatedLines: number;
}

/**
 * Create a single default Teletext cell.
 */
export function createBlankCell(bg: TeletextColor = 'black', fg: TeletextColor = 'white'): TeletextCell {
  return {
    char: ' ',
    fg,
    bg,
    doubleHeight: false,
    doubleHeightBottom: false,
    flashing: false,
    conceal: false,
    boxOverlay: false,
    mosaic: false,
    mosaicMask: 0,
  };
}

/**
 * Allocate an empty 40x24 cell matrix.
 */
export function createEmptyGrid(): TeletextCell[][] {
  return Array.from({ length: FRAME_ROWS }, () =>
    Array.from({ length: FRAME_COLS }, () => createBlankCell()),
  );
}

/**
 * Normalize any character to single-width ASCII printable range (0x20..0x7E) or mosaic glyph.
 */
export function sanitizeTeletextChar(ch: string): string {
  if (!ch || ch.length === 0) return ' ';
  const code = ch.charCodeAt(0);
  if (code >= 0x20 && code <= 0x7e) return ch[0];
  // Allow block/sextant characters if already encoded
  if (code >= 0x2580 && code <= 0x259f) return ch[0];
  if (code >= 0x1fb00 && code <= 0x1fb3b) return ch[0];
  return ' ';
}

/**
 * Format authentic Ceefax / ETS 300 706 rolling header clock: "HH:MM/SS".
 */
export function formatHeaderClock(date: Date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}/${ss}`;
}

/**
 * Format 3-char date badge like "Thu 03 Dec".
 */
export function formatHeaderDate(date: Date = new Date()): string {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const dayName = days[date.getDay()];
  const dayNum = String(date.getDate()).padStart(2, '0');
  const monthName = months[date.getMonth()];
  return `${dayName} ${dayNum} ${monthName}`;
}

/**
 * Validate page number in 100..899 range.
 */
export function isValidPageNumber(page: number): boolean {
  return Number.isInteger(page) && page >= MIN_PAGE && page <= MAX_PAGE;
}

/**
 * Parse 3-digit channel buffer or string ("P200" or "200") into a valid page number.
 */
export function parsePageInput(raw: string): number | null {
  const digits = raw.replace(/[^0-9]/g, '');
  if (digits.length !== 3) return null;
  const num = Number.parseInt(digits, 10);
  return isValidPageNumber(num) ? num : null;
}

/**
 * Encode a 2x3 mosaic sub-pixel block into a 6-bit mask (0..63).
 * Bit layout:
 *  bit 0 (1):  top-left
 *  bit 1 (2):  top-right
 *  bit 2 (4):  mid-left
 *  bit 3 (8):  mid-right
 *  bit 4 (16): bottom-left
 *  bit 5 (32): bottom-right
 */
export function encodeMosaicMask(
  tl: boolean,
  tr: boolean,
  ml: boolean,
  mr: boolean,
  bl: boolean,
  br: boolean,
): number {
  return (
    (tl ? 1 : 0) |
    (tr ? 2 : 0) |
    (ml ? 4 : 0) |
    (mr ? 8 : 0) |
    (bl ? 16 : 0) |
    (br ? 32 : 0)
  );
}

/**
 * Decode a 6-bit mosaic mask into a 3x2 boolean matrix [row][col].
 */
export function decodeMosaicMask(mask: number): [[boolean, boolean], [boolean, boolean], [boolean, boolean]] {
  const m = mask & 0x3f;
  return [
    [(m & 1) !== 0, (m & 2) !== 0],
    [(m & 4) !== 0, (m & 8) !== 0],
    [(m & 16) !== 0, (m & 32) !== 0],
  ];
}

/**
 * Map a 6-bit mosaic mask to a deterministic printable character fallback for ASCII/checksum serialization.
 */
export function mosaicMaskToChar(mask: number): string {
  const m = mask & 0x3f;
  if (m === 0) return ' ';
  if (m === 0x3f) return '\u2588'; // Full block
  if (m === 0x0f) return '\u2580'; // Upper half
  if (m === 0x3c) return '\u2584'; // Lower half
  if (m === 0x15) return '\u258C'; // Left half
  if (m === 0x2a) return '\u2590'; // Right half
  return String.fromCharCode(0x2800 + m);
}

/**
 * Write a styled text run onto a single row, clipping strictly at column 40.
 * If `doubleHeight` is enabled, automatically reserves `rowIndex + 1` as `doubleHeightBottom`.
 */
export function writeRowText(
  grid: TeletextCell[][],
  rowIndex: number,
  startCol: number,
  text: string,
  style: CellStyleOptions = {},
): void {
  if (rowIndex < 0 || rowIndex >= FRAME_ROWS) return;
  const row = grid[rowIndex];
  const fg = style.fg ?? 'white';
  const bg = style.bg ?? 'black';
  const dh = Boolean(style.doubleHeight) && rowIndex + 1 < FRAME_ROWS;

  for (let i = 0; i < text.length; i++) {
    const col = startCol + i;
    if (col < 0) continue;
    if (col >= FRAME_COLS) break;
    row[col] = {
      char: sanitizeTeletextChar(text[i]),
      fg,
      bg,
      doubleHeight: dh,
      doubleHeightBottom: false,
      flashing: Boolean(style.flashing),
      conceal: Boolean(style.conceal),
      boxOverlay: Boolean(style.boxOverlay),
      mosaic: false,
      mosaicMask: 0,
    };
  }

  if (dh && rowIndex + 1 < FRAME_ROWS) {
    const bottomRow = grid[rowIndex + 1];
    for (let i = 0; i < text.length; i++) {
      const col = startCol + i;
      if (col < 0) continue;
      if (col >= FRAME_COLS) break;
      bottomRow[col] = {
        ...createBlankCell(bg, fg),
        doubleHeightBottom: true,
        boxOverlay: Boolean(style.boxOverlay),
      };
    }
  }
}

/**
 * Fill an entire row's background and foreground color.
 */
export function fillRowBackground(
  grid: TeletextCell[][],
  rowIndex: number,
  bg: TeletextColor,
  fg: TeletextColor = 'white',
  boxOverlay = false,
): void {
  if (rowIndex < 0 || rowIndex >= FRAME_ROWS) return;
  const row = grid[rowIndex];
  for (let c = 0; c < FRAME_COLS; c++) {
    row[c] = {
      ...createBlankCell(bg, fg),
      boxOverlay,
    };
  }
}

/**
 * Draw a horizontal rule across a row using standard Teletext block/dash glyph.
 */
export function drawHorizontalRule(
  grid: TeletextCell[][],
  rowIndex: number,
  fg: TeletextColor = 'cyan',
  bg: TeletextColor = 'black',
  char = '-',
): void {
  writeRowText(grid, rowIndex, 0, char.repeat(FRAME_COLS), { fg, bg });
}

/**
 * Write a sequence of Level 1.5 control tokens & text into a row (serial attribute stream).
 */
export function writeControlStreamRow(
  grid: TeletextCell[][],
  rowIndex: number,
  tokens: Array<{ attr?: TeletextControlAttribute; text?: string }>,
  baseBg: TeletextColor = 'black',
): void {
  if (rowIndex < 0 || rowIndex >= FRAME_ROWS) return;
  let col = 0;
  let fg: TeletextColor = 'white';
  let doubleHeight = false;
  let flashing = false;
  let conceal = false;
  let boxOverlay = false;

  for (const token of tokens) {
    if (token.attr) {
      switch (token.attr) {
        case 'alphaBlack': fg = 'black'; break;
        case 'alphaRed': fg = 'red'; break;
        case 'alphaGreen': fg = 'green'; break;
        case 'alphaYellow': fg = 'yellow'; break;
        case 'alphaBlue': fg = 'blue'; break;
        case 'alphaMagenta': fg = 'magenta'; break;
        case 'alphaCyan': fg = 'cyan'; break;
        case 'alphaWhite': fg = 'white'; break;
        case 'doubleHeight': doubleHeight = true; break;
        case 'normalHeight': doubleHeight = false; break;
        case 'flashing': flashing = true; break;
        case 'steady': flashing = false; break;
        case 'conceal': conceal = true; break;
        case 'boxOverlay': boxOverlay = true; break;
        case 'endBox': boxOverlay = false; break;
      }
      // Control attributes occupy 1 spacing cell in authentic Teletext Level 1.5
      if (col < FRAME_COLS) {
        grid[rowIndex][col] = createBlankCell(baseBg, fg);
        col += 1;
      }
    }
    if (token.text && col < FRAME_COLS) {
      const remaining = FRAME_COLS - col;
      const slice = token.text.slice(0, remaining);
      writeRowText(grid, rowIndex, col, slice, {
        fg,
        bg: baseBg,
        doubleHeight,
        flashing,
        conceal,
        boxOverlay,
      });
      col += slice.length;
    }
  }
}

/**
 * Render a 2x3 mosaic cell at (rowIndex, colIndex).
 */
export function writeMosaicCell(
  grid: TeletextCell[][],
  rowIndex: number,
  colIndex: number,
  mask: number,
  fg: TeletextColor,
  bg: TeletextColor = 'black',
): void {
  if (rowIndex < 0 || rowIndex >= FRAME_ROWS || colIndex < 0 || colIndex >= FRAME_COLS) return;
  const clamped = mask & 0x3f;
  grid[rowIndex][colIndex] = {
    char: mosaicMaskToChar(clamped),
    fg,
    bg,
    doubleHeight: false,
    doubleHeightBottom: false,
    flashing: false,
    conceal: false,
    boxOverlay: false,
    mosaic: true,
    mosaicMask: clamped,
  };
}

/**
 * Render a multi-row 2x3 Teletext mosaic bar/sparkline chart inside the 40x24 grid.
 * Each column contains 2 sub-columns (left and right bars) across `heightRows * 3` vertical sub-pixels!
 */
export function renderMosaicBarChart(
  grid: TeletextCell[][],
  startRow: number,
  startCol: number,
  widthCols: number,
  heightRows: number,
  values: number[],
  colorResolver: (value: number, index: number) => TeletextColor = () => 'cyan',
  bg: TeletextColor = 'black',
): void {
  if (values.length === 0 || heightRows <= 0 || widthCols <= 0) return;
  const maxVal = Math.max(...values, 1);
  const totalSubRows = heightRows * 3;
  const totalSubCols = widthCols * 2;

  // Map values across available sub-columns (up to widthCols * 2)
  const samples = Array.from({ length: totalSubCols }, (_, sIdx) => {
    const srcIdx = Math.min(
      values.length - 1,
      Math.floor((sIdx / totalSubCols) * values.length),
    );
    return values[srcIdx];
  });

  for (let c = 0; c < widthCols; c++) {
    const col = startCol + c;
    if (col < 0 || col >= FRAME_COLS) continue;
    const leftVal = samples[c * 2] ?? 0;
    const rightVal = samples[c * 2 + 1] ?? 0;
    const leftPx = Math.round((leftVal / maxVal) * totalSubRows);
    const rightPx = Math.round((rightVal / maxVal) * totalSubRows);
    const fg = colorResolver(Math.max(leftVal, rightVal), c);

    for (let r = 0; r < heightRows; r++) {
      const row = startRow + r;
      if (row < 1 || row >= FRAME_ROWS - 1) continue;
      // Sub-row indices from bottom = 0 up to totalSubRows - 1
      const subBottom = (heightRows - 1 - r) * 3;
      const tl = leftPx >= subBottom + 3;
      const ml = leftPx >= subBottom + 2;
      const bl = leftPx >= subBottom + 1;
      const tr = rightPx >= subBottom + 3;
      const mr = rightPx >= subBottom + 2;
      const br = rightPx >= subBottom + 1;
      const mask = encodeMosaicMask(tl, tr, ml, mr, bl, br);
      writeMosaicCell(grid, row, col, mask, fg, bg);
    }
  }
}

/**
 * Write Row 0 broadcast header strictly within 40 columns.
 * Format: "P200 OPSFAX 200  Thu 03 Dec  11:05/42" (40 cols)
 */
export function writeBroadcastHeader(
  grid: TeletextCell[][],
  page: number,
  serviceTag = 'OPSFAX',
  now: Date = new Date(),
  pageBuffer?: string,
): void {
  fillRowBackground(grid, 0, 'black', 'white');
  const pDisplay = pageBuffer && pageBuffer.length > 0
    ? `P${pageBuffer.padEnd(3, '_')}`
    : `P${page}`;
  const tag = serviceTag.toUpperCase().slice(0, 7);
  const left = `${pDisplay} ${tag} ${page}`.slice(0, 19);
  const dateStr = formatHeaderDate(now);
  const clockStr = formatHeaderClock(now);

  writeRowText(grid, 0, 0, left, { fg: 'white', bg: 'black' });
  writeRowText(grid, 0, 20, dateStr, { fg: 'cyan', bg: 'black' });
  writeRowText(grid, 0, 32, clockStr, { fg: 'yellow', bg: 'black' });
}

/**
 * Write Row 23 Fastext 4-button navigation bar (10 cols each, total 40 cols).
 */
export function writeFastextBar(grid: TeletextCell[][], fastext: FastextLinks): void {
  const row = FRAME_ROWS - 1;
  fillRowBackground(grid, row, 'black', 'white');
  const order: FastextKey[] = ['red', 'green', 'yellow', 'blue'];
  order.forEach((key, idx) => {
    const link = fastext[key];
    const startCol = idx * 10;
    const text = `${link.label.toUpperCase().slice(0, 6)} ${link.page}`.slice(0, 10).padEnd(10, ' ');
    const fg: TeletextColor = key;
    writeRowText(grid, row, startCol, text, { fg, bg: 'black' });
  });
}

/**
 * Compute deterministic 32-bit FNV-1a hex checksum over all 960 cells.
 */
export function computeFrameChecksum(rows: TeletextCell[][]): string {
  let hash = 0x811c9dc5;
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const cell = rows[r][c];
      const sig = `${cell.char}|${cell.fg}|${cell.bg}|${cell.doubleHeight ? 1 : 0}|${cell.flashing ? 1 : 0}|${cell.conceal ? 1 : 0}|${cell.boxOverlay ? 1 : 0}|${cell.mosaicMask}`;
      for (let i = 0; i < sig.length; i++) {
        hash ^= sig.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
      }
    }
  }
  return (hash >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

/**
 * Verify a TeletextFrame satisfies every ETS 300 706 40x24 invariant.
 */
export function verifyFrameBytes(frame: TeletextFrame): FrameVerificationResult {
  const errors: string[] = [];
  if (!isValidPageNumber(frame.page)) {
    errors.push(`Page ${frame.page} outside 100..899 range`);
  }
  if (frame.rows.length !== FRAME_ROWS) {
    errors.push(`Expected ${FRAME_ROWS} rows, got ${frame.rows.length}`);
  }
  let colCountsOk = true;
  let totalCells = 0;
  for (let r = 0; r < frame.rows.length; r++) {
    const len = frame.rows[r].length;
    totalCells += len;
    if (len !== FRAME_COLS) {
      colCountsOk = false;
      errors.push(`Row ${r} has ${len} cols, expected ${FRAME_COLS}`);
    }
  }
  if (totalCells !== TOTAL_CELLS) {
    errors.push(`Total cell count ${totalCells} !== ${TOTAL_CELLS}`);
  }
  const checksumHex = computeFrameChecksum(frame.rows);
  if (frame.checksumHex !== checksumHex) {
    errors.push(`Checksum mismatch: ${frame.checksumHex} !== ${checksumHex}`);
  }
  return {
    valid: errors.length === 0,
    rowCount: frame.rows.length,
    colCountsOk,
    totalCells,
    packetBytes: totalCells,
    checksumHex,
    errors,
  };
}

/**
 * Finalize a raw grid into an immutable, byte-verified TeletextFrame.
 */
export function finalizeFrame(params: {
  page: number;
  subpage?: number;
  title: string;
  grid: TeletextCell[][];
  fastext: FastextLinks;
  boxMode?: boolean;
  truncatedLines?: number;
  serviceTag?: string;
  now?: Date;
  pageBuffer?: string;
}): TeletextFrame {
  writeBroadcastHeader(params.grid, params.page, params.serviceTag ?? 'OPSFAX', params.now ?? new Date(), params.pageBuffer);
  writeFastextBar(params.grid, params.fastext);
  const checksumHex = computeFrameChecksum(params.grid);
  return {
    page: params.page,
    subpage: params.subpage ?? 1,
    title: params.title,
    rows: params.grid,
    fastext: params.fastext,
    boxMode: Boolean(params.boxMode),
    packetBytes: TOTAL_CELLS,
    checksumHex,
    truncatedLines: params.truncatedLines ?? 0,
  };
}

/**
 * Word-wrap arbitrary string lines strictly to maxWidth (default 40).
 */
export function wrapTextToWidth(text: string, maxWidth = FRAME_COLS): string[] {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\t/g, '  ');
  const rawLines = normalized.split('\n');
  const result: string[] = [];

  for (const rawLine of rawLines) {
    if (rawLine.length <= maxWidth) {
      result.push(rawLine);
      continue;
    }
    let current = '';
    const words = rawLine.split(/(\s+)/);
    for (const word of words) {
      if (word.length === 0) continue;
      if (current.length + word.length <= maxWidth) {
        current += word;
      } else if (word.trim().length === 0) {
        // Ignore trailing whitespace on wrap boundary
        continue;
      } else if (word.length > maxWidth) {
        if (current.trim().length > 0) {
          result.push(current.trimEnd());
          current = '';
        }
        // Hard-split oversized token
        for (let i = 0; i < word.length; i += maxWidth) {
          const chunk = word.slice(i, i + maxWidth);
          if (chunk.length === maxWidth) {
            result.push(chunk);
          } else {
            current = chunk;
          }
        }
      } else {
        if (current.length > 0) {
          result.push(current.trimEnd());
        }
        current = word.trimStart();
      }
    }
    if (current.length > 0) {
      result.push(current.trimEnd());
    }
  }
  return result.length > 0 ? result : [''];
}

interface FormattedTelemetryLine {
  text: string;
  fg: TeletextColor;
  bg?: TeletextColor;
  flashing?: boolean;
}

function flattenTelemetryRecord(
  value: unknown,
  prefix = '',
  out: Array<{ key: string; val: string }> = [],
): Array<{ key: string; val: string }> {
  if (value === null || value === undefined) {
    out.push({ key: prefix || 'value', val: String(value) });
    return out;
  }
  if (typeof value !== 'object') {
    out.push({ key: prefix || 'value', val: String(value) });
    return out;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      out.push({ key: prefix || 'items', val: '[]' });
      return out;
    }
    value.forEach((item, idx) => {
      const nextKey = prefix ? `${prefix}[${idx}]` : `[${idx}]`;
      flattenTelemetryRecord(item, nextKey, out);
    });
    return out;
  }
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) {
    out.push({ key: prefix || 'object', val: '{}' });
    return out;
  }
  for (const [k, v] of entries) {
    const nextKey = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      flattenTelemetryRecord(v, nextKey, out);
    } else if (Array.isArray(v)) {
      const primitiveOnly = v.every((el) => el === null || typeof el !== 'object');
      if (primitiveOnly) {
        out.push({ key: nextKey, val: v.join(', ') });
      } else {
        flattenTelemetryRecord(v, nextKey, out);
      }
    } else {
      out.push({ key: nextKey, val: String(v) });
    }
  }
  return out;
}

/**
 * Compile arbitrary JSON telemetry or alert payloads into a verified 40x24 TeletextFrame.
 */
export function compileTelemetryToTeletext(
  input: unknown,
  options: CompilerOptions = {},
): CompiledTelemetryResult {
  const page = options.page && isValidPageNumber(options.page) ? options.page : 500;
  const grid = createEmptyGrid();
  const fastext: FastextLinks = {
    red: options.fastext?.red ?? { label: 'INDEX', page: 100 },
    green: options.fastext?.green ?? { label: 'WARRM', page: 200 },
    yellow: options.fastext?.yellow ?? { label: 'FINOPS', page: 400 },
    blue: options.fastext?.blue ?? { label: 'SUBS', page: 888 },
  };

  let parsed: unknown = input;
  let parseError: string | null = null;
  if (typeof input === 'string') {
    try {
      parsed = JSON.parse(input);
    } catch (err) {
      parseError = err instanceof Error ? err.message : 'Invalid JSON payload';
    }
  }

  // Banner rows 1-2 (double height)
  const obj = typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)
    ? (parsed as Record<string, unknown>)
    : null;

  const rawSeverity = String(obj?.severity ?? obj?.level ?? obj?.status ?? 'LIVE').toUpperCase();
  const bannerFg: TeletextColor = rawSeverity.includes('SEV-1') || rawSeverity.includes('CRIT') || rawSeverity.includes('ERR') || parseError
    ? 'red'
    : rawSeverity.includes('WARN') || rawSeverity.includes('DEGRADED')
      ? 'yellow'
      : 'cyan';

  const serviceTitle = String(obj?.service ?? obj?.pipeline ?? options.serviceName ?? 'TELEMETRY COMPILER')
    .toUpperCase()
    .slice(0, 38);

  fillRowBackground(grid, 1, 'blue', 'yellow');
  fillRowBackground(grid, 2, 'blue', 'yellow');
  writeRowText(grid, 1, 1, serviceTitle, {
    fg: 'yellow',
    bg: 'blue',
    doubleHeight: true,
    boxOverlay: options.boxMode,
  });

  drawHorizontalRule(grid, 3, bannerFg, 'black', '=');

  const styledLines: FormattedTelemetryLine[] = [];
  if (parseError) {
    for (const line of wrapTextToWidth(`JSON PARSE ERROR: ${parseError}`, FRAME_COLS)) {
      styledLines.push({ text: line, fg: 'red', flashing: true });
    }
  } else {
    const pairs = flattenTelemetryRecord(parsed);
    for (const pair of pairs) {
      const kUpper = pair.key.toUpperCase();
      const rawLine = `${kUpper}: ${pair.val}`;
      let fg: TeletextColor = 'white';
      let flashing = false;
      if (/SEV-1|CRIT|FAIL|DOWN|ERROR|BREACH/i.test(rawLine)) {
        fg = 'red';
        flashing = /SEV-1|CRIT/i.test(rawLine);
      } else if (/WARN|DEGRADED|LATENCY|RETRY/i.test(rawLine)) {
        fg = 'yellow';
      } else if (/OK|PASS|HEALTHY|ACK|ACTIVE|DEPLOYED/i.test(rawLine)) {
        fg = 'green';
      } else if (/SERVICE|REGION|ENV|TIMESTAMP|TIME|ID/i.test(kUpper)) {
        fg = 'cyan';
      }

      const wrapped = wrapTextToWidth(rawLine, FRAME_COLS);
      for (const wLine of wrapped) {
        styledLines.push({ text: wLine, fg, flashing });
      }
    }
  }

  // Body area: rows 4..21 (18 rows). Reserve row 22 for packet summary bar.
  const maxBodyRows = 18;
  let truncatedLines = 0;
  let linesToRender = styledLines;

  if (styledLines.length > maxBodyRows) {
    truncatedLines = styledLines.length - (maxBodyRows - 1);
    linesToRender = [
      ...styledLines.slice(0, maxBodyRows - 1),
      {
        text: `... +${truncatedLines} MORE LINES TRUNCATED`,
        fg: 'yellow',
        bg: 'black',
      },
    ];
  }

  linesToRender.forEach((line, idx) => {
    const rowIdx = 4 + idx;
    writeRowText(grid, rowIdx, 0, line.text.padEnd(FRAME_COLS, ' '), {
      fg: line.fg,
      bg: line.bg ?? 'black',
      flashing: line.flashing,
      boxOverlay: options.boxMode,
    });
  });

  const wrappedBodyLines = linesToRender.map((l) => l.text);
  writeRowText(
    grid,
    22,
    0,
    `PKT:960B  40x24  SEV:${rawSeverity.slice(0, 7).padEnd(7, ' ')} WRAP:OK`.slice(0, FRAME_COLS),
    { fg: 'cyan', bg: 'black' },
  );

  const frame = finalizeFrame({
    page,
    title: serviceTitle,
    grid,
    fastext,
    boxMode: options.boxMode,
    truncatedLines,
    serviceTag: 'TXCOMP',
    now: options.now,
  });

  const verification = verifyFrameBytes(frame);
  return {
    frame,
    verification,
    wrappedBodyLines,
    truncatedLines,
  };
}
