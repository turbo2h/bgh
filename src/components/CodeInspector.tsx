import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';

interface CodeInspectorProps {
  tocContent: string;
  luaContent: string;
  onDownloadFile: (filename: string, content: string) => void;
}

type ActiveFile = 'lua' | 'toc';

export function CodeInspector({ tocContent, luaContent, onDownloadFile }: CodeInspectorProps) {
  const [activeFile, setActiveFile] = useState<ActiveFile>('lua');
  const [copied, setCopied] = useState(false);

  const currentFilename = activeFile === 'lua' ? 'BGSelfHighlight.lua' : 'BGSelfHighlight.toc';
  const currentContent = activeFile === 'lua' ? luaContent : tocContent;
  const lineCount = currentContent.trimEnd().split('\n').length;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(currentContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <section aria-label="Исходный код аддона" className="bg-[#111827] border border-slate-800 rounded-lg overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-800 bg-[#0F1522]">
        <div className="flex items-center gap-1 p-1 bg-[#0B0F17] border border-slate-800 rounded-md">
          <button
            type="button"
            onClick={() => setActiveFile('lua')}
            className={`px-3 py-1 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeFile === 'lua'
                ? 'bg-slate-800 text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            BGSelfHighlight.lua
          </button>
          <button
            type="button"
            onClick={() => setActiveFile('toc')}
            className={`px-3 py-1 text-xs font-mono font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeFile === 'toc'
                ? 'bg-slate-800 text-slate-100'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            BGSelfHighlight.toc
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400 tabular-nums hidden sm:inline">
            {lineCount} строк · {new Blob([currentContent]).size} байт
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Скопировано</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span>Копировать</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onDownloadFile(currentFilename, currentContent)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-400" />
            <span>Скачать файл</span>
          </button>
        </div>
      </div>

      <div className="max-h-[420px] overflow-auto custom-scroll bg-[#0B0F17] p-4">
        <pre className="text-xs leading-relaxed font-mono text-slate-300 whitespace-pre">
          <code>{currentContent}</code>
        </pre>
      </div>
    </section>
  );
}
