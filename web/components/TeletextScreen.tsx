import React from 'react';
import {
  FastextKey,
  TELETEXT_HEX_PALETTE,
  TeletextCell,
  TeletextFrame,
  decodeMosaicMask,
} from '../../shared/teletextEngine';

interface TeletextScreenProps {
  frame: TeletextFrame;
  scanlines: boolean;
  revealConceal: boolean;
  onSelectFastext: (key: FastextKey) => void;
}

const FASTEXT_ORDER: FastextKey[] = ['red', 'green', 'yellow', 'blue'];

function MosaicGlyph({ mask, fg, bg }: { mask: number; fg: string; bg: string }) {
  const bits = decodeMosaicMask(mask);
  return (
    <svg
      viewBox="0 0 2 3"
      preserveAspectRatio="none"
      shapeRendering="crispEdges"
      className="block w-full h-full"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="2" height="3" fill={bg} />
      {bits.map((rowBits, r) =>
        rowBits.map((on, c) =>
          on ? (
            <rect
              key={`${r}-${c}`}
              x={c}
              y={r}
              width="1.04"
              height="1.04"
              fill={fg}
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

export const TeletextScreen: React.FC<TeletextScreenProps> = ({
  frame,
  scanlines,
  revealConceal,
  onSelectFastext,
}) => {
  const renderCell = (cell: TeletextCell, rowIndex: number, colIndex: number) => {
    const fgHex = TELETEXT_HEX_PALETTE[cell.fg];
    const bgHex = TELETEXT_HEX_PALETTE[cell.bg];

    // In P888 Box Overlay mode, unboxed body rows simulate broadcast video underlay
    const dimmedForBox = frame.boxMode && rowIndex > 0 && rowIndex < 23 && !cell.boxOverlay && cell.char === ' ';
    const effectiveBg = dimmedForBox ? '#0B0F14' : bgHex;

    if (cell.doubleHeightBottom) {
      return (
        <span
          key={colIndex}
          className="inline-block align-top select-none"
          style={{
            width: '1ch',
            height: '1.22em',
            backgroundColor: effectiveBg,
          }}
        >
          {' '}
        </span>
      );
    }

    if (cell.mosaic) {
      return (
        <span
          key={colIndex}
          className="inline-block align-top select-none"
          style={{
            width: '1ch',
            height: '1.22em',
            backgroundColor: effectiveBg,
          }}
        >
          <MosaicGlyph mask={cell.mosaicMask} fg={fgHex} bg={effectiveBg} />
        </span>
      );
    }

    const hiddenByConceal = cell.conceal && !revealConceal;
    const displayChar = hiddenByConceal ? ' ' : cell.char;

    return (
      <span
        key={colIndex}
        className={`inline-block align-top text-center whitespace-pre leading-[1.22] ${
          cell.flashing ? 'teletext-flash' : ''
        }`}
        style={{
          width: '1ch',
          height: '1.22em',
          color: fgHex,
          backgroundColor: effectiveBg,
          transform: cell.doubleHeight ? 'scaleY(2)' : undefined,
          transformOrigin: cell.doubleHeight ? 'top center' : undefined,
          zIndex: cell.doubleHeight ? 2 : undefined,
          position: cell.doubleHeight ? 'relative' : undefined,
        }}
      >
        {displayChar}
      </span>
    );
  };

  return (
    <div className="relative bg-[#000000] rounded-lg border border-white/10 p-2.5 sm:p-3.5 overflow-hidden">
      {/* 40x24 Character Matrix */}
      <div
        className="font-teletext mx-auto w-fit select-text"
        style={{
          fontSize: 'clamp(11px, min(2.05vw, 2.35vh), 18px)',
          lineHeight: 1.22,
        }}
        role="region"
        aria-label={`Teletext Page ${frame.page}: ${frame.title}`}
      >
        {frame.rows.map((row, rowIndex) => {
          const isFastextRow = rowIndex === 23;
          if (!isFastextRow) {
            return (
              <div key={rowIndex} className="whitespace-pre h-[1.22em]">
                {row.map((cell, colIndex) => renderCell(cell, rowIndex, colIndex))}
              </div>
            );
          }

          // Row 23: Interactive 4-segment Fastext footer inside the 40-col grid
          return (
            <div key={rowIndex} className="whitespace-pre h-[1.22em]">
              {FASTEXT_ORDER.map((fkey, segmentIdx) => {
                const start = segmentIdx * 10;
                const slice = row.slice(start, start + 10);
                return (
                  <button
                    key={fkey}
                    type="button"
                    onClick={() => onSelectFastext(fkey)}
                    title={`Fastext ${fkey.toUpperCase()} -> P${frame.fastext[fkey].page}`}
                    className="inline-block align-top p-0 m-0 border-0 bg-transparent cursor-pointer hover:brightness-125 focus:outline-none focus-visible:ring-1 focus-visible:ring-white/60"
                  >
                    {slice.map((cell, offset) => renderCell(cell, rowIndex, start + offset))}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Optional CRT Scanlines */}
      {scanlines && (
        <div
          className="crt-scanlines pointer-events-none absolute inset-0 z-10"
          aria-hidden="true"
        />
      )}
    </div>
  );
};
