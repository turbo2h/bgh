import { useMemo, useRef, useState } from 'react';
import { Download, FolderOpen, RotateCcw, Terminal } from 'lucide-react';
import { CodeInspector } from './components/CodeInspector';
import { ScoreboardPreview } from './components/ScoreboardPreview';
import {
  BACKDROP_PRESETS,
  buildZipBlob,
  COLOR_PRESETS,
  generateLuaContent,
  generateTocContent,
  LSM_FONT_SUGGESTIONS,
  resolvePreviewColor,
  type AddonConfig,
  type FontOutlineMode,
} from './utils/addonGenerator';

const DEFAULT_CONFIG: AddonConfig = {
  enabled: true,
  styleMode: 'gradient',
  colorPreset: 'gold',
  customHex: '#F5B82E',
  alpha: 0.55,
  backdropHex: '#0D121A',
  backdropAlpha: 1.0,
  fontName: 'По умолчанию',
  fontSize: 12,
  fontOutline: 'OUTLINE',
  showBorder: true,
  showLeftBar: true,
  showMarker: true,
  pinSelfAlways: true,
  showScoreboardButton: true,
};

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const [config, setConfig] = useState<AddonConfig>(DEFAULT_CONFIG);
  const optionsPanelRef = useRef<HTMLElement | null>(null);

  const tocContent = useMemo(() => generateTocContent(), []);
  const luaContent = useMemo(() => generateLuaContent(config), [config]);
  const activeColor = useMemo(() => resolvePreviewColor(config), [config]);

  const handleDownloadZip = () => {
    const zipBlob = buildZipBlob([
      { name: 'BGSelfHighlight/BGSelfHighlight.toc', content: tocContent },
      { name: 'BGSelfHighlight/BGSelfHighlight.lua', content: luaContent },
    ]);
    triggerDownload(zipBlob, 'BGSelfHighlight.zip');
  };

  const handleDownloadSingleFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    triggerDownload(blob, filename);
  };

  const handleReset = () => {
    setConfig(DEFAULT_CONFIG);
  };

  const handleFocusOptions = () => {
    optionsPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <div className="min-h-screen bg-[#0B0F17] text-[#E6ECF5] flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#0B0F17]/95 backdrop-blur-sm border-b border-slate-800">
        <div className="max-w-[1360px] mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 font-display"
          >
            BGSelfHighlight
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            <a
              href="#preview"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Предпросмотр
            </a>
            <a
              href="#code"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Код аддона
            </a>
            <a
              href="#install"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Установка
            </a>
            <a
              href="#commands"
              className="hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Окно опций и команды
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleDownloadZip}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0B0F17] bg-[#E5A93C] hover:bg-[#F0B84E] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Скачать .zip</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-[1360px] w-full mx-auto px-6 py-8 space-y-10">
        {/* Intro Header */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-800/80 pb-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs text-slate-400">
              WoW Forever 1.60.1 · Interface 16001 · Camelot · LibSharedMedia-3.0
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-100 text-balance">
              Подсветка и закрепление строки в окне БГ и финальном счёте
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Работает в обоих окнах:{' '}
              <code className="text-slate-200 bg-slate-800/80 px-1.5 py-0.5 rounded text-xs">
                PVPMatchScoreboard
              </code>{' '}
              (в бою) и{' '}
              <code className="text-slate-200 bg-slate-800/80 px-1.5 py-0.5 rounded text-xs">
                PVPMatchResults
              </code>{' '}
              (финал БГ). Закреплённая строка выводится поверх тени{' '}
              <code className="text-slate-200 bg-slate-800/80 px-1.5 py-0.5 rounded text-xs">
                ScrollBox.Shadows
              </code>
              , поддерживает выбор шрифта через LSM и цвета подложки.
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-400 tabular-nums shrink-0">
            <span>Бой + Финал БГ</span>
            <span aria-hidden="true">·</span>
            <span>Шрифты LSM</span>
            <span aria-hidden="true">·</span>
            <span>Цвет подложки</span>
          </div>
        </section>

        {/* Main Workspace: Configurator Sidebar + Live Preview */}
        <section id="preview" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Configurator */}
          <aside
            ref={optionsPanelRef}
            className="lg:col-span-4 bg-[#111827] border border-slate-800 rounded-lg p-5 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-sm font-semibold text-slate-100">Окно опций (пресеты)</h2>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Сбросить</span>
              </button>
            </div>

            {/* Primary behavior toggles */}
            <div className="space-y-3">
              {(
                [
                  {
                    key: 'enabled',
                    label: 'Включить подсветку на БГ',
                    desc: 'В таблице во время БГ и в финальном счёте',
                  },
                  {
                    key: 'pinSelfAlways',
                    label: 'Всегда показывать себя внизу списка',
                    desc: 'Выводит непрозрачную строку поверх тени ScrollBox.Shadows',
                  },
                  {
                    key: 'showScoreboardButton',
                    label: 'Кнопка «Подсветка» на окне БГ',
                    desc: 'На окнах PVPMatchScoreboard и PVPMatchResults',
                  },
                ] as const
              ).map((item) => {
                const checked = config[item.key];
                return (
                  <label
                    key={item.key}
                    className="flex items-start justify-between gap-3 cursor-pointer group"
                  >
                    <span className="space-y-0.5">
                      <span className="block text-xs font-medium text-slate-200 group-hover:text-white">
                        {item.label}
                      </span>
                      <span className="block text-[11px] text-slate-500">{item.desc}</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, [item.key]: e.target.checked }))
                      }
                      className="mt-0.5 h-4 w-4 rounded border-slate-700 bg-[#0B0F17] accent-[#E5A93C] cursor-pointer shrink-0"
                    />
                  </label>
                );
              })}
            </div>

            {/* Style Mode + Highlight Color */}
            <div className="space-y-3 border-t border-slate-800 pt-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-300">Цвет и стиль подсветки</label>
                <span className="text-xs font-mono text-slate-400 uppercase tabular-nums">
                  {config.colorPreset === 'class' ? 'UnitClass' : activeColor.hex}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B0F17] border border-slate-800 rounded-md">
                {(
                  [
                    { id: 'gradient', label: 'Градиент' },
                    { id: 'solid', label: 'Сплошной' },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, styleMode: mode.id }))}
                    className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                      config.styleMode === mode.id
                        ? 'bg-slate-800 text-slate-100'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {COLOR_PRESETS.map((preset) => {
                  const isActive = config.colorPreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, colorPreset: preset.id }))}
                      className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded border text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-slate-800 border-slate-600 text-slate-100'
                          : 'bg-[#0B0F17] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-xs shrink-0"
                        style={{ backgroundColor: preset.hex }}
                      />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  );
                })}

                <label
                  className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded border transition-colors cursor-pointer ${
                    config.colorPreset === 'custom'
                      ? 'bg-slate-800 border-slate-600 text-slate-100'
                      : 'bg-[#0B0F17] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                  }`}
                >
                  <input
                    type="color"
                    value={config.customHex}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        colorPreset: 'custom',
                        customHex: e.target.value,
                      }))
                    }
                    className="w-3.5 h-3.5 bg-transparent border-0 p-0 cursor-pointer shrink-0"
                  />
                  <span className="truncate">Свой цвет</span>
                </label>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="alpha-range" className="text-xs text-slate-400">
                    Плотность заливки
                  </label>
                  <span className="text-xs font-mono text-slate-400 tabular-nums">
                    {Math.round(config.alpha * 100)}%
                  </span>
                </div>
                <input
                  id="alpha-range"
                  type="range"
                  min={0.25}
                  max={0.9}
                  step={0.02}
                  value={config.alpha}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, alpha: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-[#E5A93C] cursor-pointer"
                />
              </div>
            </div>

            {/* Backdrop Color & Alpha */}
            <div className="space-y-3 border-t border-slate-800 pt-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-300">Подложка фона строки</label>
                <span className="text-xs font-mono text-slate-400 uppercase tabular-nums">
                  {config.backdropHex}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {BACKDROP_PRESETS.map((bp) => {
                  const isActive = config.backdropHex.toLowerCase() === bp.hex.toLowerCase();
                  return (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, backdropHex: bp.hex }))}
                      className={`flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded border text-left transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-slate-800 border-slate-600 text-slate-100'
                          : 'bg-[#0B0F17] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-xs border border-slate-700 shrink-0"
                        style={{ backgroundColor: bp.hex }}
                      />
                      <span className="truncate">{bp.label}</span>
                    </button>
                  );
                })}
                <label className="flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded border bg-[#0B0F17] border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700 transition-colors cursor-pointer">
                  <input
                    type="color"
                    value={config.backdropHex}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, backdropHex: e.target.value }))
                    }
                    className="w-3.5 h-3.5 bg-transparent border-0 p-0 cursor-pointer shrink-0"
                  />
                  <span className="truncate">Свой фон</span>
                </label>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="backdrop-alpha-range" className="text-xs text-slate-400">
                    Непрозрачность подложки
                  </label>
                  <span className="text-xs font-mono text-slate-400 tabular-nums">
                    {Math.round(config.backdropAlpha * 100)}%
                  </span>
                </div>
                <input
                  id="backdrop-alpha-range"
                  type="range"
                  min={0.4}
                  max={1.0}
                  step={0.02}
                  value={config.backdropAlpha}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, backdropAlpha: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-[#E5A93C] cursor-pointer"
                />
              </div>
            </div>

            {/* LSM Font Settings */}
            <div className="space-y-3 border-t border-slate-800 pt-4">
              <div className="flex items-center justify-between">
                <label htmlFor="lsm-font-input" className="text-xs font-medium text-slate-300">
                  Шрифт (LibSharedMedia-3.0)
                </label>
                <span className="text-[11px] text-slate-500">полный список в /bgh</span>
              </div>

              <input
                id="lsm-font-input"
                type="text"
                list="lsm-fonts-list"
                value={config.fontName}
                onChange={(e) => setConfig((prev) => ({ ...prev, fontName: e.target.value }))}
                placeholder="По умолчанию или имя из LSM"
                className="w-full px-3 py-1.5 text-xs bg-[#0B0F17] border border-slate-800 rounded text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-slate-600"
              />
              <datalist id="lsm-fonts-list">
                {LSM_FONT_SUGGESTIONS.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>

              <div className="grid grid-cols-3 gap-1 p-1 bg-[#0B0F17] border border-slate-800 rounded-md">
                {(
                  [
                    { value: '', label: 'Без контура' },
                    { value: 'OUTLINE', label: 'Тонкий' },
                    { value: 'THICKOUTLINE', label: 'Толстый' },
                  ] as { value: FontOutlineMode; label: string }[]
                ).map((mode) => (
                  <button
                    key={mode.label}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, fontOutline: mode.value }))}
                    className={`py-1.5 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      config.fontOutline === mode.value
                        ? 'bg-slate-800 text-slate-100'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="font-size-range" className="text-xs text-slate-400">
                    Размер шрифта
                  </label>
                  <span className="text-xs font-mono text-slate-400 tabular-nums">
                    {config.fontSize} px
                  </span>
                </div>
                <input
                  id="font-size-range"
                  type="range"
                  min={10}
                  max={18}
                  step={1}
                  value={config.fontSize}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, fontSize: parseInt(e.target.value, 10) }))
                  }
                  className="w-full accent-[#E5A93C] cursor-pointer"
                />
              </div>
            </div>

            {/* Row Decoration Toggles */}
            <div className="space-y-3 border-t border-slate-800 pt-4">
              <span className="block text-xs font-medium text-slate-300">Элементы рамки</span>

              {(
                [
                  {
                    key: 'showBorder',
                    label: 'Верхняя и нижняя линии',
                    desc: 'Чёткая рамка 1px по краям строки',
                  },
                  {
                    key: 'showLeftBar',
                    label: 'Боковой акцент слева (4px)',
                    desc: 'Яркая полоса в начале строки',
                  },
                  {
                    key: 'showMarker',
                    label: 'Символ «>» перед ником',
                    desc: 'Дополнительный ориентир для глаз',
                  },
                ] as const
              ).map((item) => {
                const checked = config[item.key];
                return (
                  <label
                    key={item.key}
                    className="flex items-start justify-between gap-3 cursor-pointer group"
                  >
                    <span className="space-y-0.5">
                      <span className="block text-xs font-medium text-slate-200 group-hover:text-white">
                        {item.label}
                      </span>
                      <span className="block text-[11px] text-slate-500">{item.desc}</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, [item.key]: e.target.checked }))
                      }
                      className="mt-0.5 h-4 w-4 rounded border-slate-700 bg-[#0B0F17] accent-[#E5A93C] cursor-pointer shrink-0"
                    />
                  </label>
                );
              })}
            </div>
          </aside>

          {/* Right Live Preview */}
          <div className="lg:col-span-8 space-y-4">
            <ScoreboardPreview config={config} onOpenOptionsHint={handleFocusOptions} />
            <p className="text-xs text-slate-400">
              Закреплённая строка крепится к внешнему окну (PVPMatchScoreboard / PVPMatchResults) с высоким FrameLevel, поэтому нижнее затенение ScrollBox.Shadows больше не делает её полупрозрачной. В самой игре вы можете выбирать любой шрифт из LibSharedMedia-3.0 прямо в выпадающем списке окна /bgh.
            </p>
          </div>
        </section>

        {/* Code Section */}
        <section id="code" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-100">Исходные файлы аддона</h2>
            <p className="text-xs text-slate-400">
              Все настройки сохраняются в игре в SavedVariables (BGSelfHighlightDB)
            </p>
          </div>
          <CodeInspector
            tocContent={tocContent}
            luaContent={luaContent}
            onDownloadFile={handleDownloadSingleFile}
          />
        </section>

        {/* Installation & Commands */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div
            id="install"
            className="bg-[#111827] border border-slate-800 rounded-lg p-5 space-y-4"
          >
            <div className="flex items-center gap-2 text-slate-100">
              <FolderOpen className="w-4 h-4 text-[#E5A93C]" />
              <h2 className="text-sm font-semibold">Установка в WoW Forever</h2>
            </div>

            <ol className="space-y-3 text-xs text-slate-300 leading-relaxed list-decimal list-inside">
              <li>
                Нажмите <span className="text-slate-100 font-medium">«Скачать .zip»</span> в шапке
                и распакуйте папку{' '}
                <code className="font-mono text-[#F6C86E] bg-slate-800/80 px-1.5 py-0.5 rounded">
                  BGSelfHighlight
                </code>
                .
              </li>
              <li>
                Скопируйте её с заменой в{' '}
                <code className="font-mono text-slate-200 bg-slate-800/80 px-1.5 py-0.5 rounded">
                  Interface/AddOns/BGSelfHighlight/
                </code>
                .
              </li>
              <li>
                Перезапустите клиент или введите{' '}
                <code className="font-mono text-slate-200 bg-slate-800/80 px-1.5 py-0.5 rounded">
                  /reload
                </code>{' '}
                в чате. Если установлен ElvUI, Details, WeakAuras или SharedMedia — в окне{' '}
                <code className="font-mono text-slate-200 bg-slate-800/80 px-1.5 py-0.5 rounded">
                  /bgh
                </code>{' '}
                автоматически появятся все ваши шрифты LSM.
              </li>
            </ol>
          </div>

          <div
            id="commands"
            className="bg-[#111827] border border-slate-800 rounded-lg p-5 space-y-4"
          >
            <div className="flex items-center gap-2 text-slate-100">
              <Terminal className="w-4 h-4 text-[#E5A93C]" />
              <h2 className="text-sm font-semibold">Окно опций и команды в игре</h2>
            </div>

            <div className="divide-y divide-slate-800/80 text-xs">
              <div className="py-2 flex items-center justify-between gap-4">
                <code className="font-mono text-[#F6C86E]">/bgh или /bgme</code>
                <span className="text-slate-400 text-right">Открыть окно всех настроек</span>
              </div>
              <div className="py-2 flex items-center justify-between gap-4">
                <code className="font-mono text-[#F6C86E]">Кнопка «Подсветка»</code>
                <span className="text-slate-400 text-right">И в таблице БГ, и в финальном счёте</span>
              </div>
              <div className="py-2 flex items-center justify-between gap-4">
                <code className="font-mono text-[#F6C86E]">Шрифт (LSM)</code>
                <span className="text-slate-400 text-right">Выпадающий список + размер и контур</span>
              </div>
              <div className="py-2 flex items-center justify-between gap-4">
                <code className="font-mono text-[#F6C86E]">Подложка фона</code>
                <span className="text-slate-400 text-right">Пресеты, палитра и непрозрачность</span>
              </div>
              <div className="py-2 flex items-center justify-between gap-4">
                <code className="font-mono text-[#F6C86E]">/bgh pin</code>
                <span className="text-slate-400 text-right">Вкл/выкл закрепление себя внизу</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-5 px-6 text-center text-xs text-slate-500">
        BGSelfHighlight · PVPMatchScoreboard + PVPMatchResults · LibSharedMedia-3.0
      </footer>
    </div>
  );
}
