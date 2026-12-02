import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Eye, EyeOff, SlidersHorizontal } from 'lucide-react';
import { MOCK_SCOREBOARD_ROWS, type ScoreboardRow } from '../data/mockScoreboard';
import { hexToRgbNormalized, resolvePreviewColor, type AddonConfig } from '../utils/addonGenerator';

interface ScoreboardPreviewProps {
  config: AddonConfig;
  onOpenOptionsHint?: () => void;
}

type FactionTab = 'all' | 'alliance' | 'horde';
type ScoreboardMode = 'active' | 'results';

export function ScoreboardPreview({ config, onOpenOptionsHint }: ScoreboardPreviewProps) {
  const [boardMode, setBoardMode] = useState<ScoreboardMode>('active');
  const [factionTab, setFactionTab] = useState<FactionTab>('all');
  const [highlightEnabled, setHighlightEnabled] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selfVisibleInScroll, setSelfVisibleInScroll] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const selfRowRef = useRef<HTMLTableRowElement | null>(null);

  const filteredRows = useMemo(() => {
    return MOCK_SCOREBOARD_ROWS.filter((row) => {
      if (factionTab !== 'all' && row.faction !== factionTab) return false;
      if (searchQuery.trim() !== '') {
        return row.name.toLowerCase().includes(searchQuery.trim().toLowerCase());
      }
      return true;
    });
  }, [factionTab, searchQuery]);

  const selfRowData = useMemo(
    () => filteredRows.find((row) => row.isSelf) ?? null,
    [filteredRows],
  );

  const checkSelfVisibility = useCallback(() => {
    const container = scrollContainerRef.current;
    const selfRow = selfRowRef.current;
    if (!container || !selfRow) {
      setSelfVisibleInScroll(false);
      return;
    }

    const cRect = container.getBoundingClientRect();
    const rRect = selfRow.getBoundingClientRect();
    const headerHeight = 30;
    const visibleTop = cRect.top + headerHeight;
    const rowMid = (rRect.top + rRect.bottom) / 2;
    const isVisible = rowMid >= visibleTop && rowMid <= cRect.bottom - 22;
    setSelfVisibleInScroll(isVisible);
  }, []);

  useEffect(() => {
    checkSelfVisibility();
  }, [filteredRows, checkSelfVisibility]);

  const { hex } = resolvePreviewColor(config);

  const handleScrollToSelfPreview = () => {
    if (factionTab === 'alliance') {
      setFactionTab('all');
      setTimeout(() => {
        selfRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 40);
      return;
    }
    selfRowRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const renderHighlightStyle = (isSelf: boolean | undefined, minAlpha = 0): CSSProperties | undefined => {
    if (!isSelf || !highlightEnabled || !config.enabled) return undefined;
    const r = parseInt(hex.slice(1, 3), 16) || 245;
    const g = parseInt(hex.slice(3, 5), 16) || 184;
    const b = parseInt(hex.slice(5, 7), 16) || 46;

    const bgRgb = hexToRgbNormalized(config.backdropHex);
    const bR = Math.round(bgRgb.r * 255);
    const bG = Math.round(bgRgb.g * 255);
    const bB = Math.round(bgRgb.b * 255);

    const effectiveAlpha = Math.max(minAlpha, config.alpha);
    const endAlpha = Math.max(0.28, Number((effectiveAlpha * 0.5).toFixed(2)));
    const fgLayer =
      config.styleMode === 'gradient'
        ? `linear-gradient(90deg, rgba(${r}, ${g}, ${b}, ${effectiveAlpha}) 0%, rgba(${r}, ${g}, ${b}, ${endAlpha}) 100%)`
        : `linear-gradient(90deg, rgba(${r}, ${g}, ${b}, ${effectiveAlpha}) 0%, rgba(${r}, ${g}, ${b}, ${effectiveAlpha}) 100%)`;

    const backdropLayer = `linear-gradient(90deg, rgba(${bR}, ${bG}, ${bB}, ${config.backdropAlpha}) 0%, rgba(${bR}, ${bG}, ${bB}, ${config.backdropAlpha}) 100%)`;

    return {
      backgroundImage: `${fgLayer}, ${backdropLayer}`,
      boxShadow: config.showBorder
        ? `inset 0 1px 0 rgba(${r}, ${g}, ${b}, 0.95), inset 0 -1px 0 rgba(${r}, ${g}, ${b}, 0.95)`
        : undefined,
    };
  };

  const getSelfTextStyle = (isHighlighted: boolean, color?: string): CSSProperties => {
    if (!isHighlighted) {
      return color ? { color } : {};
    }
    const textShadow =
      config.fontOutline === 'THICKOUTLINE'
        ? '0 0 2px #000, 1px 1px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000'
        : config.fontOutline === 'OUTLINE'
          ? '1px 1px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000'
          : '1px 1px 0 rgba(0,0,0,0.85)';

    return {
      color,
      fontSize: `${config.fontSize}px`,
      textShadow,
    };
  };

  const renderCells = (row: ScoreboardRow, isHighlighted: boolean) => (
    <>
      <td className="py-1.5 pl-4 pr-2 whitespace-nowrap relative">
        {isHighlighted && config.showLeftBar && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-0 bottom-0 w-[4px]"
            style={{ backgroundColor: hex }}
          />
        )}
        <span className="inline-flex items-center gap-1.5">
          {isHighlighted && config.showMarker && (
            <span className="font-mono font-bold text-[11px]" style={{ color: hex }}>
              &gt;
            </span>
          )}
          <span
            className="inline-block w-2 h-2 rounded-xs shrink-0"
            style={{ backgroundColor: row.classColor }}
            title={row.className}
          />
          <span
            className={row.isSelf ? 'font-semibold' : 'font-normal'}
            style={getSelfTextStyle(isHighlighted, row.classColor)}
          >
            {row.name}
          </span>
        </span>
      </td>
      <td
        className="py-1.5 px-2 text-right tabular-nums text-[#E4D59E]"
        style={getSelfTextStyle(isHighlighted)}
      >
        {row.killingBlows}
      </td>
      <td
        className="py-1.5 px-2 text-right tabular-nums text-[#E4D59E]"
        style={getSelfTextStyle(isHighlighted)}
      >
        {row.honorableKills}
      </td>
      <td
        className="py-1.5 px-2 text-right tabular-nums text-[#E4D59E]"
        style={getSelfTextStyle(isHighlighted)}
      >
        {row.deaths}
      </td>
      <td
        className="py-1.5 px-2 text-right tabular-nums text-[#E4D59E]"
        style={getSelfTextStyle(isHighlighted)}
      >
        {row.damage}
      </td>
      <td
        className="py-1.5 px-2 text-right tabular-nums text-[#E4D59E]"
        style={getSelfTextStyle(isHighlighted)}
      >
        {row.healing}
      </td>
      <td
        className="py-1.5 px-2 text-right tabular-nums text-[#E4D59E] hidden sm:table-cell"
        style={getSelfTextStyle(isHighlighted)}
      >
        {row.graveyardsAssaulted}
      </td>
      <td
        className="py-1.5 pl-2 pr-4 text-right tabular-nums text-[#E4D59E]"
        style={getSelfTextStyle(isHighlighted)}
      >
        {row.honor}
      </td>
    </>
  );

  const showPinnedFooter =
    Boolean(selfRowData) &&
    config.enabled &&
    config.pinSelfAlways &&
    highlightEnabled &&
    !selfVisibleInScroll;

  return (
    <section
      aria-label="Предпросмотр окна БГ"
      className="bg-[#111827] border border-slate-800 rounded-lg overflow-hidden"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-[#0F1522]">
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="text-sm font-semibold text-slate-100 whitespace-nowrap">
            {boardMode === 'active' ? 'Альтеракская долина' : 'Альянс побеждает (Финал)'}
          </h2>
          <div className="flex items-center gap-1 p-0.5 bg-[#0B0F17] border border-slate-800 rounded">
            <button
              type="button"
              onClick={() => setBoardMode('active')}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                boardMode === 'active'
                  ? 'bg-slate-800 text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              В бою
            </button>
            <button
              type="button"
              onClick={() => setBoardMode('results')}
              className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                boardMode === 'results'
                  ? 'bg-slate-800 text-slate-100'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Финал БГ
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Фильтр по нику..."
            aria-label="Фильтр по нику"
            className="w-36 px-2.5 py-1.5 text-xs bg-[#0B0F17] border border-slate-800 rounded text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-slate-600"
          />
          {config.showScoreboardButton && (
            <button
              type="button"
              onClick={onOpenOptionsHint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span>Подсветка</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setHighlightEnabled((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              highlightEnabled
                ? 'bg-[#E5A93C]/15 text-[#F6C86E] border-[#E5A93C]/40 hover:bg-[#E5A93C]/25'
                : 'bg-slate-800/60 text-slate-400 border-slate-700 hover:text-slate-200'
            }`}
          >
            {highlightEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{highlightEnabled ? 'С аддоном' : 'Без аддона'}</span>
          </button>
        </div>
      </div>

      {/* Simulated WoW Scoreboard Table */}
      <div className="bg-[#232D1B]/85 text-xs relative">
        <div
          ref={scrollContainerRef}
          onScroll={checkSelfVisibility}
          className="h-[290px] overflow-y-auto custom-scroll relative"
        >
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-[#1B2314] text-[#D7C48B] border-b border-black/40">
              <tr>
                <th className="py-2 pl-4 pr-2 font-medium whitespace-nowrap">Имя</th>
                <th className="py-2 px-2 font-medium text-right whitespace-nowrap">Смерт. удары</th>
                <th className="py-2 px-2 font-medium text-right whitespace-nowrap">Убийства</th>
                <th className="py-2 px-2 font-medium text-right whitespace-nowrap">Смерти</th>
                <th className="py-2 px-2 font-medium text-right whitespace-nowrap">Урон</th>
                <th className="py-2 px-2 font-medium text-right whitespace-nowrap">Исцеление</th>
                <th className="py-2 px-2 font-medium text-right whitespace-nowrap hidden sm:table-cell">
                  Штурм кл.
                </th>
                <th className="py-2 pl-2 pr-4 font-medium text-right whitespace-nowrap">Очки чести</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/25">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    Игрок с таким именем не найден в текущей выборке.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const isHighlighted = Boolean(row.isSelf && highlightEnabled && config.enabled);
                  return (
                    <tr
                      key={row.id}
                      ref={row.isSelf ? selfRowRef : undefined}
                      style={renderHighlightStyle(row.isSelf)}
                      className={`relative transition-colors ${
                        row.faction === 'horde'
                          ? 'bg-[#3D1D1A]/30 hover:bg-[#3D1D1A]/45'
                          : 'bg-[#19283C]/30 hover:bg-[#19283C]/45'
                      }`}
                    >
                      {renderCells(row, isHighlighted)}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Sticky Opaque Pinned Self Row above ScrollBox.Shadows */}
        {showPinnedFooter && selfRowData && (
          <div
            onClick={handleScrollToSelfPreview}
            title="Нажмите в превью, чтобы прокрутить к вашей строке"
            style={{ borderTop: `2px solid ${hex}` }}
            className="cursor-pointer relative z-20"
          >
            <table className="w-full border-collapse text-left">
              <tbody>
                <tr style={renderHighlightStyle(true, 0.45)} className="relative">
                  {renderCells(selfRowData, true)}
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Bottom faction tabs matching the WoW scoreboard */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#0F1522] border-t border-slate-800">
          <div className="flex items-center gap-1 p-1 bg-[#0B0F17] border border-slate-800 rounded-md">
            {(
              [
                { id: 'all', label: 'Все' },
                { id: 'alliance', label: 'Альянс (40)' },
                { id: 'horde', label: 'Орда (40)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFactionTab(tab.id)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  factionTab === tab.id
                    ? 'bg-slate-800 text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-400">
            {boardMode === 'results'
              ? 'Окно PVPMatchResults.content.scrollBox'
              : 'Окно PVPMatchScoreboard.Content.ScrollBox'}
          </span>
        </div>
      </div>
    </section>
  );
}
