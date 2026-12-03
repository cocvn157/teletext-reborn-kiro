import React from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileCode2,
  Monitor,
  Radio,
  RotateCcw,
  Tv,
} from 'lucide-react';
import { FastextKey, FastextLinks } from '../../shared/teletextEngine';
import { MAGAZINE_DIRECTORY } from '../../shared/magazinePages';

interface RemoteDeckProps {
  currentPage: number;
  pageBuffer: string;
  fastext: FastextLinks;
  scanlines: boolean;
  revealConceal: boolean;
  clockLive: boolean;
  unackCount: number;
  customJsonInput: string;
  subtitleText: string;
  onDigitPress: (digit: string) => void;
  onClearBuffer: () => void;
  onJumpPage: (page: number) => void;
  onFastextPress: (key: FastextKey) => void;
  onToggleScanlines: () => void;
  onToggleRevealConceal: () => void;
  onToggleClockLive: () => void;
  onAckIncidents: () => void;
  onTriggerIncident: () => void;
  onCustomJsonChange: (json: string) => void;
  onSubtitleChange: (text: string) => void;
}

const PRESET_PAYLOADS: Array<{ label: string; json: string }> = [
  {
    label: 'SEV-1 Redis Timeout',
    json: JSON.stringify(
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
    ),
  },
  {
    label: 'CI Canary Rollback',
    json: JSON.stringify(
      {
        pipeline: 'core/payment-router',
        severity: 'WARN',
        commit: '9f4c2a1',
        canary_pct: '25%',
        status: 'ROLLBACK TRIGGERED',
        reason: 'HTTP 502 threshold exceeded 2.0% on eu-west-1 edge nodes',
      },
      null,
      2,
    ),
  },
  {
    label: 'FinOps Spot Spike',
    json: JSON.stringify(
      {
        service: 'gpu-inference-pool',
        severity: 'DEGRADED',
        hourly_burn: '$248/hr',
        budget_delta: '+31% vs baseline',
        recommendation: 'Shift batch embeddings from on-demand to spot-capacity',
      },
      null,
      2,
    ),
  },
];

export const RemoteDeck: React.FC<RemoteDeckProps> = ({
  currentPage,
  pageBuffer,
  fastext,
  scanlines,
  revealConceal,
  clockLive,
  unackCount,
  customJsonInput,
  subtitleText,
  onDigitPress,
  onClearBuffer,
  onJumpPage,
  onFastextPress,
  onToggleScanlines,
  onToggleRevealConceal,
  onToggleClockLive,
  onAckIncidents,
  onTriggerIncident,
  onCustomJsonChange,
  onSubtitleChange,
}) => {
  return (
    <aside className="flex flex-col gap-4">
      {/* Numeric Keypad & Fastext Tuner */}
      <section className="rounded-xl bg-[#0E1116] border border-white/[0.08] p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-sm font-medium text-[#F3F4F6]">
            <Tv className="w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
            <span>Channel Tuner</span>
          </div>
          <span className="font-teletext text-xs text-[#FFFF00] bg-[#161B22] border border-white/[0.08] rounded px-2 py-1">
            {pageBuffer ? `P${pageBuffer.padEnd(3, '_')}` : `P${currentPage}`}
          </span>
        </div>

        {/* 0-9 Keypad */}
        <div className="grid grid-cols-3 gap-2 mb-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => onDigitPress(digit)}
              className="font-teletext h-9 rounded-lg bg-[#161B22] hover:bg-[#1E252E] active:scale-[0.98] border border-white/[0.08] text-sm font-medium text-[#F3F4F6] transition-colors cursor-pointer"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={onClearBuffer}
            className="font-teletext h-9 rounded-lg bg-[#161B22] hover:bg-[#1E252E] border border-white/[0.08] text-xs text-[#9CA3AF] transition-colors cursor-pointer"
          >
            CLR
          </button>
          <button
            type="button"
            onClick={() => onDigitPress('0')}
            className="font-teletext h-9 rounded-lg bg-[#161B22] hover:bg-[#1E252E] active:scale-[0.98] border border-white/[0.08] text-sm font-medium text-[#F3F4F6] transition-colors cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => onJumpPage(100)}
            className="font-teletext h-9 rounded-lg bg-[#161B22] hover:bg-[#1E252E] border border-white/[0.08] text-xs text-[#00FFFF] transition-colors cursor-pointer"
          >
            P100
          </button>
        </div>

        {/* Fastext Hardware Keys */}
        <div className="grid grid-cols-4 gap-2">
          {(
            [
              { key: 'red', bg: 'bg-[#FF3333]', text: 'text-white', hotkey: 'R' },
              { key: 'green', bg: 'bg-[#00FF00]', text: 'text-black', hotkey: 'G' },
              { key: 'yellow', bg: 'bg-[#FFFF00]', text: 'text-black', hotkey: 'Y' },
              { key: 'blue', bg: 'bg-[#3366FF]', text: 'text-white', hotkey: 'B' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.key}
              type="button"
              onClick={() => onFastextPress(btn.key)}
              className={`rounded-lg px-2 py-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer hover:brightness-110 active:scale-[0.98] transition-[transform,filter] ${btn.bg} ${btn.text}`}
              title={`Key ${btn.hotkey}: Jump to P${fastext[btn.key].page}`}
            >
              <span className="font-teletext text-[11px] font-semibold leading-none">
                {fastext[btn.key].label}
              </span>
              <span className="font-teletext text-[10px] opacity-85 leading-none">
                P{fastext[btn.key].page}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Magazine Directory */}
      <section className="rounded-xl bg-[#0E1116] border border-white/[0.08] p-4">
        <div className="flex items-center gap-2 text-sm font-medium text-[#F3F4F6] mb-3">
          <Radio className="w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
          <span>Broadcast Magazines</span>
        </div>
        <div className="flex flex-col gap-1">
          {MAGAZINE_DIRECTORY.map((entry) => {
            const active = currentPage === entry.page;
            return (
              <button
                key={entry.page}
                type="button"
                onClick={() => onJumpPage(entry.page)}
                className={`h-9 px-3 rounded-lg flex items-center justify-between text-left transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#1D2430] border border-white/15 text-[#F3F4F6]'
                    : 'bg-transparent hover:bg-[#161B22] border border-transparent text-[#9CA3AF]'
                }`}
              >
                <span className="flex items-center gap-2.5 text-xs">
                  <span
                    className={`font-teletext font-medium ${
                      active ? 'text-[#FFFF00]' : 'text-[#00FFFF]'
                    }`}
                  >
                    {entry.code}
                  </span>
                  <span className={active ? 'text-[#F3F4F6]' : 'text-[#D1D5DB]'}>
                    {entry.label}
                  </span>
                </span>
                <span className="font-teletext text-[11px] text-[#6B7280]">
                  {entry.category}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* CRT Hardware Toggles & Live Ops Actions */}
      <section className="rounded-xl bg-[#0E1116] border border-white/[0.08] p-4 flex flex-col gap-3">
        <div className="flex items-center gap-2 text-sm font-medium text-[#F3F4F6]">
          <Monitor className="w-4 h-4 text-[#9CA3AF]" strokeWidth={1.5} />
          <span>Monitor Controls</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onToggleScanlines}
            className={`h-9 rounded-lg border text-xs font-medium px-2 transition-colors cursor-pointer ${
              scanlines
                ? 'bg-[#1D2430] border-white/20 text-[#F3F4F6]'
                : 'bg-[#161B22] border-white/[0.08] text-[#9CA3AF]'
            }`}
          >
            Scanlines {scanlines ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={onToggleRevealConceal}
            className={`h-9 rounded-lg border text-xs font-medium px-2 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              revealConceal
                ? 'bg-[#1D2430] border-white/20 text-[#FFFF00]'
                : 'bg-[#161B22] border-white/[0.08] text-[#9CA3AF]'
            }`}
            title="Key C: Reveal Teletext Level 1.5 concealed fields"
          >
            {revealConceal ? (
              <Eye className="w-3.5 h-3.5" strokeWidth={1.5} />
            ) : (
              <EyeOff className="w-3.5 h-3.5" strokeWidth={1.5} />
            )}
            <span>Conceal</span>
          </button>
          <button
            type="button"
            onClick={onToggleClockLive}
            className={`h-9 rounded-lg border text-xs font-medium px-2 transition-colors cursor-pointer ${
              clockLive
                ? 'bg-[#1D2430] border-white/20 text-[#00FF00]'
                : 'bg-[#161B22] border-white/[0.08] text-[#9CA3AF]'
            }`}
          >
            VBI {clockLive ? 'Live' : 'Hold'}
          </button>
        </div>

        {/* Incident War-Room Action Bar */}
        <div className="pt-2 border-t border-white/[0.08] flex gap-2">
          <button
            type="button"
            onClick={onAckIncidents}
            disabled={unackCount === 0}
            className="flex-1 h-9 rounded-lg bg-[#F3F4F6] hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed text-[#080A0C] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>{unackCount > 0 ? `Acknowledge SEV (${unackCount})` : 'All Incidents Ack'}</span>
          </button>
          <button
            type="button"
            onClick={onTriggerIncident}
            title="Re-trigger simulated SEV-1 incident"
            className="h-9 px-3 rounded-lg bg-[#161B22] hover:bg-[#1E252E] border border-white/[0.08] text-xs text-[#9CA3AF] hover:text-[#F3F4F6] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
            <span>Fault</span>
          </button>
        </div>
      </section>

      {/* Contextual Compiler / Subtitle Input */}
      {currentPage === 500 && (
        <section className="rounded-xl bg-[#0E1116] border border-white/[0.08] p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-medium text-[#F3F4F6]">
              <FileCode2 className="w-4 h-4 text-[#00FFFF]" strokeWidth={1.5} />
              <span>JSON Telemetry Input</span>
            </div>
            <span className="font-teletext text-[11px] text-[#9CA3AF]">P500 Live</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_PAYLOADS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => onCustomJsonChange(preset.json)}
                className="px-2 py-1 rounded bg-[#161B22] hover:bg-[#1E252E] border border-white/[0.08] text-[11px] text-[#D1D5DB] cursor-pointer transition-colors"
              >
                {preset.label}
              </button>
            ))}
          </div>
          <textarea
            value={customJsonInput}
            onChange={(e) => onCustomJsonChange(e.target.value)}
            rows={7}
            spellCheck={false}
            aria-label="JSON telemetry payload for Teletext compiler"
            className="font-teletext w-full rounded-lg bg-[#080A0C] border border-white/10 p-2.5 text-xs text-[#E5E7EB] focus:outline-none focus:border-[#00FFFF]/60 resize-y"
          />
        </section>
      )}

      {currentPage === 888 && (
        <section className="rounded-xl bg-[#0E1116] border border-white/[0.08] p-4 flex flex-col gap-2">
          <label
            htmlFor="p888-subtitle-input"
            className="text-sm font-medium text-[#F3F4F6]"
          >
            P888 Subtitle Box Feed
          </label>
          <input
            id="p888-subtitle-input"
            type="text"
            value={subtitleText}
            onChange={(e) => onSubtitleChange(e.target.value)}
            className="font-teletext h-9 w-full rounded-lg bg-[#080A0C] border border-white/10 px-3 text-xs text-[#F3F4F6] focus:outline-none focus:border-[#00FFFF]/60"
          />
        </section>
      )}
    </aside>
  );
};
