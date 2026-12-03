/**
 * TeletextReborn 1984 — Live Ops & Developer Telemetry Magazine Pages
 * Implements P100 (Index), P200 (Incident War-Room), P300 (CI/CD & Rollback),
 * P400 (FinOps 2x3 Mosaic Sparklines), P500 (JSON Compiler), P888 (Live Subtitle Box Overlay),
 * plus P100..P899 magazine router.
 */

import {
  FRAME_COLS,
  FastextLinks,
  TeletextFrame,
  compileTelemetryToTeletext,
  createEmptyGrid,
  drawHorizontalRule,
  fillRowBackground,
  finalizeFrame,
  isValidPageNumber,
  renderMosaicBarChart,
  writeControlStreamRow,
  writeRowText,
} from './teletextEngine';

export interface IncidentItem {
  id: string;
  severity: 'SEV-1' | 'SEV-2' | 'SEV-3';
  service: string;
  region: string;
  summary: string;
  p99Ms: number;
  errorRate: string;
  acknowledged: boolean;
  ackBy?: string;
}

export interface PipelineRun {
  repo: string;
  branch: string;
  commit: string;
  stage: 'DEPLOYED' | 'CANARY' | 'ROLLBACK' | 'FAIL';
  durationSec: number;
  canaryPct: number;
}

export interface LiveOpsState {
  now: Date;
  incidents: IncidentItem[];
  pipelines: PipelineRun[];
  hourlyCostUsd: number[];
  p99LatencyMs: number[];
  customJsonInput: string;
  subtitleText: string;
  subtitleSpeaker: string;
  tick: number;
  pageBuffer?: string;
}

export const DEFAULT_CUSTOM_TELEMETRY_JSON = JSON.stringify(
  {
    service: 'checkout-edge-gw',
    severity: 'SEV-1',
    region: 'ap-southeast-1',
    error_rate: '14.8%',
    p99_latency: '1840ms',
    root_cause: 'Upstream Redis cluster slot migration timeout on shard-04',
    action: 'Drain canary-b and promote read-replica fallback immediately',
  },
  null,
  2,
);

export function createInitialOpsState(now: Date = new Date()): LiveOpsState {
  return {
    now,
    tick: 0,
    customJsonInput: DEFAULT_CUSTOM_TELEMETRY_JSON,
    subtitleSpeaker: 'INCIDENT-BRIDGE',
    subtitleText: 'SEV-1 CHECKOUT-EDGE-GW: FAILOVER TO US-EAST-2 COMPLETED (0 PACKET LOSS)',
    incidents: [
      {
        id: 'INC-4091',
        severity: 'SEV-1',
        service: 'checkout-edge-gw',
        region: 'ap-se-1',
        summary: 'TLS handshake pool exhaustion on ingress-04',
        p99Ms: 1840,
        errorRate: '14.8%',
        acknowledged: false,
      },
      {
        id: 'INC-4088',
        severity: 'SEV-2',
        service: 'billing-ledger',
        region: 'eu-west-1',
        summary: 'Replica lag > 4200ms during batch close',
        p99Ms: 620,
        errorRate: '1.9%',
        acknowledged: true,
        ackBy: 'NOC-TRUNG',
      },
      {
        id: 'INC-4083',
        severity: 'SEV-3',
        service: 'asset-cdn-edge',
        region: 'us-east-1',
        summary: 'Cache miss spike on /v2/manifests',
        p99Ms: 195,
        errorRate: '0.4%',
        acknowledged: true,
        ackBy: 'AUTO-SRE',
      },
    ],
    pipelines: [
      {
        repo: 'core/payment-router',
        branch: 'main',
        commit: '9f4c2a1',
        stage: 'CANARY',
        durationSec: 112,
        canaryPct: 25,
      },
      {
        repo: 'core/checkout-gw',
        branch: 'hotfix/tls',
        commit: '3b81e07',
        stage: 'ROLLBACK',
        durationSec: 48,
        canaryPct: 0,
      },
      {
        repo: 'data/telemetry-vbi',
        branch: 'main',
        commit: '77a01d4',
        stage: 'DEPLOYED',
        durationSec: 94,
        canaryPct: 100,
      },
      {
        repo: 'edge/auth-verifier',
        branch: 'release/4.2',
        commit: 'd12e88b',
        stage: 'FAIL',
        durationSec: 63,
        canaryPct: 0,
      },
    ],
    hourlyCostUsd: [118, 122, 126, 134, 149, 178, 210, 245, 228, 195, 172, 160, 154, 148, 152, 168, 190, 214, 186, 162],
    p99LatencyMs: [42, 45, 44, 51, 68, 92, 140, 215, 380, 520, 410, 290, 190, 135, 118, 110, 98, 86, 74, 65],
  };
}

export interface MagazineDirectoryEntry {
  page: number;
  code: string;
  label: string;
  category: string;
}

export const MAGAZINE_DIRECTORY: MagazineDirectoryEntry[] = [
  { page: 100, code: 'P100', label: 'Broadcast Main Index', category: 'INDEX' },
  { page: 200, code: 'P200', label: 'Incident War-Room', category: 'ALERTS' },
  { page: 300, code: 'P300', label: 'CI/CD & Rollback', category: 'DEPLOY' },
  { page: 400, code: 'P400', label: 'FinOps Mosaic Charts', category: 'FINOPS' },
  { page: 500, code: 'P500', label: 'JSON-to-40x24 Compiler', category: 'SANDBOX' },
  { page: 888, code: 'P888', label: 'Live Alert Subtitles', category: 'OVERLAY' },
];

const DEFAULT_FASTEXT: FastextLinks = {
  red: { label: 'WARRM', page: 200 },
  green: { label: 'CICD', page: 300 },
  yellow: { label: 'FINOPS', page: 400 },
  blue: { label: 'SUBS', page: 888 },
};

/**
 * P100 — Main Broadcast Index
 */
export function buildIndexPage(state: LiveOpsState): TeletextFrame {
  const grid = createEmptyGrid();

  fillRowBackground(grid, 1, 'blue', 'yellow');
  fillRowBackground(grid, 2, 'blue', 'yellow');
  writeRowText(grid, 1, 2, 'CEEFAX OPSFAX 1984', { fg: 'yellow', bg: 'blue', doubleHeight: true });

  writeRowText(grid, 3, 0, 'ETS 300 706 TELEMETRY BROADCAST TERMINAL', { fg: 'cyan' });
  drawHorizontalRule(grid, 4, 'blue', 'black', '=');

  const openSev1 = state.incidents.filter((i) => !i.acknowledged).length;
  writeControlStreamRow(grid, 5, [
    { attr: 'alphaYellow', text: 'LIVE CAROUSEL STATUS:' },
    { attr: openSev1 > 0 ? 'alphaRed' : 'alphaGreen' },
    { attr: openSev1 > 0 ? 'flashing' : 'steady', text: openSev1 > 0 ? `${openSev1} UNACK SEV` : 'ALL ACK' },
  ]);

  writeRowText(grid, 7, 0, 'MAGAZINE DIRECTORY (TYPE 3 DIGITS)', { fg: 'yellow' });
  writeRowText(grid, 8, 0, '----------------------------------------', { fg: 'blue' });

  const entries: Array<{ p: string; title: string; meta: string; fg: 'red' | 'green' | 'yellow' | 'cyan' | 'white' }> = [
    { p: '100', title: 'MAIN BROADCAST INDEX', meta: 'DIRECTORY', fg: 'white' },
    { p: '200', title: 'INCIDENT WAR-ROOM FEED', meta: `${state.incidents.length} ACTIVE`, fg: openSev1 > 0 ? 'red' : 'green' },
    { p: '300', title: 'CI/CD & ROLLBACK PIPE', meta: `${state.pipelines.length} RUNS`, fg: 'green' },
    { p: '400', title: 'FINOPS 2x3 MOSAIC CHART', meta: '$162/HR', fg: 'yellow' },
    { p: '500', title: 'JSON TELETEXT COMPILER', meta: 'SANDBOX', fg: 'cyan' },
    { p: '888', title: 'LIVE SUBTITLE OVERLAY', meta: 'BOX MODE', fg: 'magenta' as 'cyan' },
  ];

  entries.forEach((entry, idx) => {
    const row = 9 + idx * 2;
    writeRowText(grid, row, 0, `P${entry.p}`, { fg: 'yellow' });
    writeRowText(grid, row, 5, entry.title.padEnd(24, '.'), { fg: 'white' });
    writeRowText(grid, row, 30, entry.meta.padStart(10, ' '), { fg: entry.fg });
  });

  writeRowText(grid, 21, 0, 'KEYS: [0-9] JUMP  [R/G/Y/B] FASTEXT', { fg: 'cyan' });
  writeRowText(grid, 22, 0, 'FRAME: 40x24  960 BYTES  VBI PACKET OK', { fg: 'green' });

  return finalizeFrame({
    page: 100,
    title: 'Main Broadcast Index',
    grid,
    fastext: DEFAULT_FASTEXT,
    serviceTag: 'OPSFAX',
    now: state.now,
    pageBuffer: state.pageBuffer,
  });
}

/**
 * P200 — Live Incident War-Room Feed (SEV-1 ticker + ACK state)
 */
export function buildWarRoomPage(state: LiveOpsState): TeletextFrame {
  const grid = createEmptyGrid();
  const fastext: FastextLinks = {
    red: { label: 'INDEX', page: 100 },
    green: { label: 'CICD', page: 300 },
    yellow: { label: 'FINOPS', page: 400 },
    blue: { label: 'COMPIL', page: 500 },
  };

  const unackCount = state.incidents.filter((i) => !i.acknowledged).length;
  fillRowBackground(grid, 1, unackCount > 0 ? 'red' : 'green', unackCount > 0 ? 'white' : 'black');
  fillRowBackground(grid, 2, unackCount > 0 ? 'red' : 'green', unackCount > 0 ? 'white' : 'black');
  writeRowText(
    grid,
    1,
    1,
    unackCount > 0 ? 'WAR-ROOM: SEV-1 ACTIVE' : 'WAR-ROOM: INCIDENTS ACK',
    {
      fg: unackCount > 0 ? 'white' : 'black',
      bg: unackCount > 0 ? 'red' : 'green',
      doubleHeight: true,
      flashing: unackCount > 0,
    },
  );

  writeRowText(grid, 3, 0, 'ID       SEV   SERVICE          STATE', { fg: 'cyan' });
  drawHorizontalRule(grid, 4, 'cyan', 'black', '-');

  let cursorRow = 5;
  state.incidents.slice(0, 3).forEach((inc) => {
    const stateLabel = inc.acknowledged ? `ACK:${inc.ackBy ?? 'OK'}` : 'UNACK!';
    const sevColor = inc.severity === 'SEV-1' ? 'red' : inc.severity === 'SEV-2' ? 'yellow' : 'cyan';
    writeRowText(grid, cursorRow, 0, inc.id.padEnd(8, ' '), { fg: 'white' });
    writeRowText(grid, cursorRow, 9, inc.severity.padEnd(6, ' '), { fg: sevColor });
    writeRowText(grid, cursorRow, 15, inc.service.slice(0, 16).padEnd(16, ' '), { fg: 'yellow' });
    writeRowText(grid, cursorRow, 32, stateLabel.slice(0, 8).padStart(8, ' '), {
      fg: inc.acknowledged ? 'green' : 'red',
      flashing: !inc.acknowledged,
    });

    writeRowText(grid, cursorRow + 1, 1, inc.summary.slice(0, 39), { fg: 'white' });
    writeRowText(
      grid,
      cursorRow + 2,
      1,
      `REG:${inc.region}  P99:${inc.p99Ms}ms  ERR:${inc.errorRate}`.slice(0, 39),
      { fg: 'cyan' },
    );
    drawHorizontalRule(grid, cursorRow + 3, 'blue', 'black', '.');
    cursorRow += 4;
  });

  // Concealed escalation key demo (Level 1.5 conceal attribute)
  writeControlStreamRow(grid, 18, [
    { attr: 'alphaYellow', text: 'ON-CALL PIN:' },
    { attr: 'conceal', text: 'BRIDGE-8841-PROD' },
  ]);

  // Rolling ticker on row 20
  const primary = state.incidents[0];
  const tickerMsg = primary
    ? `>> ${primary.id} ${primary.service.toUpperCase()} ERR=${primary.errorRate} P99=${primary.p99Ms}MS   `
    : '>> NO ACTIVE INCIDENTS   ';
  const offset = state.tick % tickerMsg.length;
  const scrolled = (tickerMsg + tickerMsg).slice(offset, offset + FRAME_COLS);
  writeRowText(grid, 20, 0, scrolled, { fg: unackCount > 0 ? 'yellow' : 'green', bg: 'black' });

  writeRowText(grid, 22, 0, 'ACTION: PRESS [ACK] OR KEY [A] TO ACK', { fg: 'cyan' });

  return finalizeFrame({
    page: 200,
    title: 'Incident War-Room',
    grid,
    fastext,
    serviceTag: 'WARRM',
    now: state.now,
    pageBuffer: state.pageBuffer,
  });
}

/**
 * P300 — CI/CD & Rollback Pipeline Magazine
 */
export function buildPipelinePage(state: LiveOpsState): TeletextFrame {
  const grid = createEmptyGrid();
  const fastext: FastextLinks = {
    red: { label: 'WARRM', page: 200 },
    green: { label: 'INDEX', page: 100 },
    yellow: { label: 'FINOPS', page: 400 },
    blue: { label: 'COMPIL', page: 500 },
  };

  fillRowBackground(grid, 1, 'green', 'black');
  fillRowBackground(grid, 2, 'green', 'black');
  writeRowText(grid, 1, 2, 'CI/CD & ROLLBACK PIPE', { fg: 'black', bg: 'green', doubleHeight: true });

  writeRowText(grid, 3, 0, 'REPOSITORY         SHA     STAGE   CAN%', { fg: 'cyan' });
  drawHorizontalRule(grid, 4, 'green', 'black', '=');

  state.pipelines.slice(0, 4).forEach((run, idx) => {
    const row = 5 + idx * 3;
    const stageColor =
      run.stage === 'DEPLOYED'
        ? 'green'
        : run.stage === 'CANARY'
          ? 'yellow'
          : run.stage === 'ROLLBACK'
            ? 'cyan'
            : 'red';

    writeRowText(grid, row, 0, run.repo.slice(0, 18).padEnd(19, ' '), { fg: 'white' });
    writeRowText(grid, row, 19, run.commit.slice(0, 7).padEnd(8, ' '), { fg: 'yellow' });
    writeRowText(grid, row, 27, run.stage.padEnd(9, ' '), { fg: stageColor, flashing: run.stage === 'FAIL' });
    writeRowText(grid, row, 36, `${run.canaryPct}%`.padStart(4, ' '), { fg: stageColor });

    const barUnits = Math.round((run.canaryPct / 100) * 20);
    const progress = `[${'#'.repeat(barUnits)}${'-'.repeat(20 - barUnits)}] ${run.durationSec}s`;
    writeRowText(grid, row + 1, 1, `BR:${run.branch.slice(0, 11).padEnd(12, ' ')}${progress}`.slice(0, 39), {
      fg: 'cyan',
    });
    drawHorizontalRule(grid, row + 2, 'blue', 'black', '.');
  });

  writeRowText(grid, 18, 0, 'AUTO-ROLLBACK GUARD: ENABLED (<2% ERR)', { fg: 'green' });
  writeRowText(grid, 19, 0, 'LAST GATE: verify-teletext-grid PASS', { fg: 'white' });
  writeRowText(grid, 21, 0, 'TRIGGER: [R] WAR-ROOM  [Y] FINOPS', { fg: 'yellow' });
  writeRowText(grid, 22, 0, 'PIPELINE CAROUSEL SYNC: 960B FRAME OK', { fg: 'cyan' });

  return finalizeFrame({
    page: 300,
    title: 'CI/CD & Rollback Pipeline',
    grid,
    fastext,
    serviceTag: 'CICD',
    now: state.now,
    pageBuffer: state.pageBuffer,
  });
}

/**
 * P400 — FinOps Cloud Cost & Latency Sparkline Mosaic (2x3 block-mosaic graphics!)
 */
export function buildFinOpsMosaicPage(state: LiveOpsState): TeletextFrame {
  const grid = createEmptyGrid();
  const fastext: FastextLinks = {
    red: { label: 'WARRM', page: 200 },
    green: { label: 'CICD', page: 300 },
    yellow: { label: 'INDEX', page: 100 },
    blue: { label: 'COMPIL', page: 500 },
  };

  fillRowBackground(grid, 1, 'yellow', 'black');
  fillRowBackground(grid, 2, 'yellow', 'black');
  writeRowText(grid, 1, 2, 'FINOPS MOSAIC MONITOR', { fg: 'black', bg: 'yellow', doubleHeight: true });

  const latestCost = state.hourlyCostUsd[state.hourlyCostUsd.length - 1] ?? 0;
  const peakCost = Math.max(...state.hourlyCostUsd, 0);
  writeRowText(grid, 3, 0, `CLOUD BURN $/HR (NOW:$${latestCost} PEAK:$${peakCost})`, { fg: 'yellow' });

  // 2x3 Mosaic Bar Chart 1 (rows 4..9, cols 4..39 -> 36 cols = 72 sub-pixel bars!)
  writeRowText(grid, 4, 0, '250', { fg: 'cyan' });
  writeRowText(grid, 6, 0, '150', { fg: 'cyan' });
  writeRowText(grid, 9, 0, ' 50', { fg: 'cyan' });
  renderMosaicBarChart(
    grid,
    4,
    4,
    36,
    6,
    state.hourlyCostUsd,
    (v) => (v > 210 ? 'red' : v > 175 ? 'yellow' : 'green'),
  );
  drawHorizontalRule(grid, 10, 'blue', 'black', '-');

  const latestLat = state.p99LatencyMs[state.p99LatencyMs.length - 1] ?? 0;
  const peakLat = Math.max(...state.p99LatencyMs, 0);
  writeRowText(grid, 11, 0, `API P99 LATENCY MS (NOW:${latestLat} PEAK:${peakLat})`, { fg: 'cyan' });

  // 2x3 Mosaic Bar Chart 2 (rows 12..17, cols 4..39)
  writeRowText(grid, 12, 0, '500', { fg: 'cyan' });
  writeRowText(grid, 14, 0, '250', { fg: 'cyan' });
  writeRowText(grid, 17, 0, ' 40', { fg: 'cyan' });
  renderMosaicBarChart(
    grid,
    12,
    4,
    36,
    6,
    state.p99LatencyMs,
    (v) => (v > 300 ? 'red' : v > 150 ? 'yellow' : 'cyan'),
  );
  drawHorizontalRule(grid, 18, 'blue', 'black', '-');

  writeRowText(grid, 19, 0, 'COMPUTE: 58%  EGRESS: 24%  STORAGE: 18%', { fg: 'white' });
  writeRowText(grid, 20, 0, 'MOSAIC MODE: ETS 300 706 2x3 SEXTANTS', { fg: 'green' });
  writeRowText(grid, 22, 0, 'BUDGET GUARD: $4,200/MO (ON TRACK)', { fg: 'yellow' });

  return finalizeFrame({
    page: 400,
    title: 'FinOps Mosaic Monitor',
    grid,
    fastext,
    serviceTag: 'FINOPS',
    now: state.now,
    pageBuffer: state.pageBuffer,
  });
}

/**
 * P500 — Custom JSON/Alert -> Teletext Compiler Sandbox
 */
export function buildCompilerSandboxPage(state: LiveOpsState): TeletextFrame {
  const compiled = compileTelemetryToTeletext(state.customJsonInput, {
    page: 500,
    serviceName: 'JSON COMPILER SANDBOX',
    now: state.now,
    fastext: {
      red: { label: 'INDEX', page: 100 },
      green: { label: 'WARRM', page: 200 },
      yellow: { label: 'FINOPS', page: 400 },
      blue: { label: 'SUBS', page: 888 },
    },
  });
  return compiled.frame;
}

/**
 * P888 — Live Alert Subtitle Overlay (boxOverlay mode)
 */
export function buildSubtitleOverlayPage(state: LiveOpsState): TeletextFrame {
  const grid = createEmptyGrid();
  const fastext: FastextLinks = {
    red: { label: 'INDEX', page: 100 },
    green: { label: 'WARRM', page: 200 },
    yellow: { label: 'CICD', page: 300 },
    blue: { label: 'COMPIL', page: 500 },
  };

  // Rows 1..15 remain transparent/video-pass-through style except header note
  writeRowText(grid, 2, 1, 'P888 LIVE SUBTITLE / ALERT BOX OVERLAY', { fg: 'cyan' });
  writeRowText(grid, 3, 1, 'ETS 300 706 BOX ATTRIBUTE (0x0B) ACTIVE', { fg: 'white' });

  // Active boxed subtitle region on rows 17..21
  fillRowBackground(grid, 17, 'blue', 'yellow', true);
  writeRowText(grid, 17, 1, `[${state.subtitleSpeaker.toUpperCase().slice(0, 36)}]`, {
    fg: 'yellow',
    bg: 'blue',
    boxOverlay: true,
  });

  const wrapped = state.subtitleText
    .toUpperCase()
    .match(/.{1,38}(\s|$)/g)
    ?.map((s) => s.trim()) ?? [state.subtitleText.toUpperCase().slice(0, 38)];

  for (let i = 0; i < 3; i++) {
    const rowIdx = 18 + i;
    fillRowBackground(grid, rowIdx, 'black', 'white', true);
    const line = wrapped[i] ?? '';
    if (line.length > 0) {
      writeRowText(grid, rowIdx, 1, line.slice(0, 38), {
        fg: i === 0 ? 'white' : 'cyan',
        bg: 'black',
        boxOverlay: true,
      });
    }
  }

  writeRowText(grid, 22, 1, 'BOX OVERLAY: 4 ROWS LOCKED TO VBI', { fg: 'green', boxOverlay: true });

  return finalizeFrame({
    page: 888,
    title: 'Live Alert Subtitles',
    grid,
    fastext,
    boxMode: true,
    serviceTag: 'SUB888',
    now: state.now,
    pageBuffer: state.pageBuffer,
  });
}

/**
 * Fallback frame for unassigned pages in P100..P899 range.
 */
export function buildUnassignedPage(page: number, state: LiveOpsState): TeletextFrame {
  const grid = createEmptyGrid();
  fillRowBackground(grid, 1, 'red', 'yellow');
  fillRowBackground(grid, 2, 'red', 'yellow');
  writeRowText(grid, 1, 2, `PAGE P${page} NOT ASSIGNED`, {
    fg: 'yellow',
    bg: 'red',
    doubleHeight: true,
  });
  writeRowText(grid, 5, 0, `MAGAZINE ${Math.floor(page / 100)} CAROUSEL SCANNING...`, { fg: 'cyan' });
  writeRowText(grid, 7, 0, 'ACTIVE TELEMETRY PAGES:', { fg: 'yellow' });
  MAGAZINE_DIRECTORY.forEach((entry, idx) => {
    writeRowText(
      grid,
      9 + idx * 2,
      2,
      `${entry.code}  ${entry.label.toUpperCase().padEnd(24, ' ')} [${entry.category}]`,
      { fg: 'white' },
    );
  });
  writeRowText(grid, 22, 0, 'USE [0-9] OR FASTEXT KEYS BELOW', { fg: 'green' });

  return finalizeFrame({
    page,
    title: `Unassigned P${page}`,
    grid,
    fastext: DEFAULT_FASTEXT,
    serviceTag: 'OPSFAX',
    now: state.now,
    pageBuffer: state.pageBuffer,
  });
}

/**
 * Main P100..P899 Magazine Page Router.
 */
export function routePage(page: number, state: LiveOpsState): TeletextFrame {
  const target = isValidPageNumber(page) ? page : 100;
  switch (target) {
    case 100:
      return buildIndexPage(state);
    case 200:
      return buildWarRoomPage(state);
    case 300:
      return buildPipelinePage(state);
    case 400:
      return buildFinOpsMosaicPage(state);
    case 500:
      return buildCompilerSandboxPage(state);
    case 888:
      return buildSubtitleOverlayPage(state);
    default:
      return buildUnassignedPage(target, state);
  }
}
