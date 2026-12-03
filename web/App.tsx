import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FastextKey,
  parsePageInput,
  verifyFrameBytes,
} from '../shared/teletextEngine';
import {
  LiveOpsState,
  createInitialOpsState,
  routePage,
} from '../shared/magazinePages';
import { TeletextScreen } from './components/TeletextScreen';
import { RemoteDeck } from './components/RemoteDeck';

export function App() {
  const [opsState, setOpsState] = useState<LiveOpsState>(() => createInitialOpsState());
  const [currentPage, setCurrentPage] = useState<number>(100);
  const [pageBuffer, setPageBuffer] = useState<string>('');
  const [scanlines, setScanlines] = useState<boolean>(true);
  const [revealConceal, setRevealConceal] = useState<boolean>(false);
  const [clockLive, setClockLive] = useState<boolean>(true);

  // Rolling 1-second VBI broadcast header clock & ticker
  useEffect(() => {
    if (!clockLive) return;
    const timer = window.setInterval(() => {
      setOpsState((prev) => ({
        ...prev,
        now: new Date(),
        tick: prev.tick + 1,
      }));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [clockLive]);

  const jumpToPage = useCallback((page: number) => {
    setCurrentPage(page);
    setPageBuffer('');
  }, []);

  const handleDigitPress = useCallback(
    (digit: string) => {
      const next = (pageBuffer + digit).slice(0, 3);
      if (next.length < 3) {
        setPageBuffer(next);
        return;
      }
      const parsed = parsePageInput(next);
      setPageBuffer('');
      if (parsed !== null) {
        setCurrentPage(parsed);
      }
    },
    [pageBuffer],
  );

  const frame = useMemo(
    () =>
      routePage(currentPage, {
        ...opsState,
        pageBuffer: pageBuffer.length > 0 ? pageBuffer : undefined,
      }),
    [currentPage, opsState, pageBuffer],
  );

  const verification = useMemo(() => verifyFrameBytes(frame), [frame]);

  const handleFastextPress = useCallback(
    (key: FastextKey) => {
      jumpToPage(frame.fastext[key].page);
    },
    [frame.fastext, jumpToPage],
  );

  const handleAckIncidents = useCallback(() => {
    setOpsState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((inc) => ({
        ...inc,
        acknowledged: true,
        ackBy: inc.ackBy ?? 'NOC-OP',
      })),
    }));
  }, []);

  const handleTriggerIncident = useCallback(() => {
    setOpsState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((inc, idx) =>
        idx === 0
          ? {
              ...inc,
              acknowledged: false,
              ackBy: undefined,
            }
          : inc,
      ),
    }));
  }, []);

  // Keyboard shortcuts: 0-9 channel entry, R/G/Y/B Fastext, A acknowledge, C conceal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.tagName === 'INPUT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigitPress(e.key);
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'r') {
        e.preventDefault();
        handleFastextPress('red');
      } else if (lower === 'g') {
        e.preventDefault();
        handleFastextPress('green');
      } else if (lower === 'y') {
        e.preventDefault();
        handleFastextPress('yellow');
      } else if (lower === 'b') {
        e.preventDefault();
        handleFastextPress('blue');
      } else if (lower === 'c') {
        e.preventDefault();
        setRevealConceal((v) => !v);
      } else if (lower === 'a') {
        e.preventDefault();
        handleAckIncidents();
      } else if (e.key === 'Escape' || e.key === 'Backspace') {
        setPageBuffer('');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigitPress, handleFastextPress, handleAckIncidents]);

  const unackCount = opsState.incidents.filter((i) => !i.acknowledged).length;

  return (
    <div className="min-h-screen bg-[#080A0C] text-[#F3F4F6]">
      {/* Quiet Broadcast Studio Header */}
      <header className="border-b border-white/[0.08] bg-[#0B0E12]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#000000] border border-white/15 font-teletext text-xs font-semibold text-[#FFFF00]">
              TX
            </span>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-medium text-[#F3F4F6] truncate">
                TeletextReborn 1984
              </h1>
              <p className="text-xs text-[#9CA3AF] hidden sm:block">
                ETS 300 706 Level 1.5 broadcast operations terminal
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-teletext text-xs text-[#00FF00] bg-[#11161D] border border-white/[0.08] rounded-md px-2.5 py-1">
              P{frame.page} · 40×24 · {verification.packetBytes}B
            </span>
            <span className="font-teletext text-xs text-[#9CA3AF] bg-[#11161D] border border-white/[0.08] rounded-md px-2.5 py-1 hidden md:inline-block">
              CRC {frame.checksumHex}
            </span>
          </div>
        </div>
      </header>

      {/* Main Studio Rack */}
      <main className="max-w-[1380px] mx-auto px-4 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        {/* Left: CRT Monitor Bezel & Frame Well */}
        <section className="rounded-2xl bg-[#0E1116] border border-white/[0.08] p-3 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs text-[#9CA3AF] px-1">
            <div className="flex items-center gap-2">
              <span
                className={`inline-block w-2 h-2 rounded-full ${
                  unackCount > 0 ? 'bg-[#FF3333]' : 'bg-[#00FF00]'
                }`}
              />
              <span className="font-medium text-[#D1D5DB]">
                VBI Decoder Monitor · {frame.title}
              </span>
            </div>
            <span className="font-teletext text-[11px]">
              {verification.valid ? 'ETS 300 706 VERIFIED' : 'FRAME ERROR'}
            </span>
          </div>

          <TeletextScreen
            frame={frame}
            scanlines={scanlines}
            revealConceal={revealConceal}
            onSelectFastext={handleFastextPress}
          />

          {/* Quiet Keycap Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 pt-1 text-xs text-[#9CA3AF]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <kbd className="font-teletext px-1.5 py-0.5 rounded bg-[#161B22] border border-white/10 text-[11px] text-[#F3F4F6]">
                  0–9
                </kbd>
                <span>Channel jump</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="font-teletext px-1.5 py-0.5 rounded bg-[#161B22] border border-white/10 text-[11px] text-[#F3F4F6]">
                  R G Y B
                </kbd>
                <span>Fastext</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="font-teletext px-1.5 py-0.5 rounded bg-[#161B22] border border-white/10 text-[11px] text-[#F3F4F6]">
                  A
                </kbd>
                <span>Ack SEV</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <kbd className="font-teletext px-1.5 py-0.5 rounded bg-[#161B22] border border-white/10 text-[11px] text-[#F3F4F6]">
                  C
                </kbd>
                <span>Reveal conceal</span>
              </span>
            </div>
            <span className="font-teletext text-[11px] text-[#6B7280]">
              Kiroween 2026 · Resurrection
            </span>
          </div>
        </section>

        {/* Right: Remote Tuner & Live Ops Deck */}
        <RemoteDeck
          currentPage={currentPage}
          pageBuffer={pageBuffer}
          fastext={frame.fastext}
          scanlines={scanlines}
          revealConceal={revealConceal}
          clockLive={clockLive}
          unackCount={unackCount}
          customJsonInput={opsState.customJsonInput}
          subtitleText={opsState.subtitleText}
          onDigitPress={handleDigitPress}
          onClearBuffer={() => setPageBuffer('')}
          onJumpPage={jumpToPage}
          onFastextPress={handleFastextPress}
          onToggleScanlines={() => setScanlines((v) => !v)}
          onToggleRevealConceal={() => setRevealConceal((v) => !v)}
          onToggleClockLive={() => setClockLive((v) => !v)}
          onAckIncidents={handleAckIncidents}
          onTriggerIncident={handleTriggerIncident}
          onCustomJsonChange={(json) =>
            setOpsState((prev) => ({ ...prev, customJsonInput: json }))
          }
          onSubtitleChange={(text) =>
            setOpsState((prev) => ({ ...prev, subtitleText: text }))
          }
        />
      </main>
    </div>
  );
}

export default App;
