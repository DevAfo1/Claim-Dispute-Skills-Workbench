import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, FileJson, FileText } from 'lucide-react';
import { REPO_FILES, type RepoFileEntry } from '../data/repoFiles';
import { copyToClipboard, downloadTextFile } from '../utils/download';

function FileIcon({ lang }: { lang: RepoFileEntry['language'] }) {
  if (lang === 'json') return <FileJson className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />;
  if (lang === 'typescript') return <FileCode2 className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />;
  return <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />;
}

export function RepoView() {
  const [selectedPath, setSelectedPath] = useState<string>('skills/deadline-tracker/deadline-rules.json');
  const [copied, setCopied] = useState(false);

  const selectedFile = useMemo(
    () => REPO_FILES.find((f) => f.path === selectedPath) ?? REPO_FILES[0],
    [selectedPath],
  );

  const groupedFolders = useMemo(() => {
    const map = new Map<string, RepoFileEntry[]>();
    for (const file of REPO_FILES) {
      const existing = map.get(file.folder) ?? [];
      existing.push(file);
      map.set(file.folder, existing);
    }
    return Array.from(map.entries());
  }, []);

  async function handleCopy() {
    const ok = await copyToClipboard(selectedFile.content);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Repository Scaffold
          </h1>
          <p className="text-sm text-slate-600">
            Inspect and download every file in <span className="font-mono">insurance-claim-dispute-skills</span> including skills, templates, fixtures, and expanded rules.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            downloadTextFile(
              'insurance-claim-dispute-skills-bundle.json',
              JSON.stringify(
                Object.fromEntries(REPO_FILES.map((f) => [f.path, f.content])),
                null,
                2,
              ),
              'application/json;charset=utf-8',
            )
          }
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3.5 py-2 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Export Full Bundle
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* File tree */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-3 space-y-4" aria-label="Repository files">
          {groupedFolders.map(([folder, files]) => (
            <div key={folder} className="space-y-1">
              <div className="px-2 text-xs font-semibold text-slate-500 font-mono">
                {folder === 'root' ? '/' : folder}
              </div>
              <ul className="space-y-0.5">
                {files.map((file) => {
                  const fileName = file.path.split('/').pop() ?? file.path;
                  const active = file.path === selectedFile.path;
                  return (
                    <li key={file.path}>
                      <button
                        type="button"
                        onClick={() => setSelectedPath(file.path)}
                        aria-current={active ? 'true' : undefined}
                        className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left text-xs font-mono transition-colors cursor-pointer ${
                          active
                            ? 'bg-teal-50 text-teal-800 font-medium'
                            : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <FileIcon lang={file.language} />
                        <span className="truncate">{fileName}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </aside>

        {/* File content viewer */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200">
            <div className="min-w-0 space-y-0.5">
              <div className="text-xs font-semibold font-mono text-slate-900 truncate">
                {selectedFile.path}
              </div>
              <div className="text-xs text-slate-500 truncate">{selectedFile.description}</div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {copied ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    selectedFile.path.split('/').pop() ?? 'file.txt',
                    selectedFile.content,
                    selectedFile.language === 'json'
                      ? 'application/json;charset=utf-8'
                      : 'text/plain;charset=utf-8',
                  )
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download
              </button>
            </div>
          </div>

          <pre className="max-h-[600px] overflow-auto p-4 text-xs font-mono leading-relaxed text-slate-800 whitespace-pre">
            {selectedFile.content}
          </pre>
        </section>
      </div>
    </div>
  );
}
