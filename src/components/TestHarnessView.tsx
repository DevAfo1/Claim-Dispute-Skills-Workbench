import { Fragment, useMemo, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Copy, Play } from 'lucide-react';
import type { HarnessRunResult, TestCaseResult } from '../dispute/types';
import { copyToClipboard } from '../utils/download';

interface TestHarnessViewProps {
  harnessResult: HarnessRunResult;
  onRunTests: () => void;
}

type SuiteFilter = 'all' | TestCaseResult['suite'];

const SUITE_LABELS: Record<SuiteFilter, string> = {
  all: 'All Suites',
  'eob-reader': 'eob-reader',
  'denial-classifier': 'denial-classifier',
  'deadline-tracker': 'deadline-tracker',
  'appeal-letter': 'appeal-letter',
  pipeline: 'pipeline',
};

export function TestHarnessView({ harnessResult, onRunTests }: TestHarnessViewProps) {
  const [suiteFilter, setSuiteFilter] = useState<SuiteFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedCli, setCopiedCli] = useState(false);

  const cliCommand = 'npx tsx --test src/dispute/dispute.test.ts';

  const filteredResults = useMemo(() => {
    if (suiteFilter === 'all') return harnessResult.results;
    return harnessResult.results.filter((r) => r.suite === suiteFilter);
  }, [harnessResult, suiteFilter]);

  async function handleCopyCli() {
    const ok = await copyToClipboard(cliCommand);
    if (ok) {
      setCopiedCli(true);
      window.setTimeout(() => setCopiedCli(false), 1800);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Deterministic Test Harness
          </h1>
          <p className="text-sm text-slate-600">
            Schema conformance, CARC/RARC classification, 50-state deadline integrity, and appeal letter checks — zero LLM calls required.
          </p>
        </div>

        <button
          type="button"
          onClick={onRunTests}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3.5 py-2 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5" aria-hidden="true" />
          Run All Tests
        </button>
      </div>

      {/* Summary metrics strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-xs text-slate-500">Total Assertions</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-slate-900">
            {harnessResult.total}
          </div>
          <div className="text-xs text-slate-500">5 suites</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Passed</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-emerald-700">
            {harnessResult.passed}
          </div>
          <div className="text-xs text-slate-500">Conformance verified</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Failed</div>
          <div
            className={`text-lg font-semibold font-mono tabular-nums ${
              harnessResult.failed === 0 ? 'text-slate-900' : 'text-red-700'
            }`}
          >
            {harnessResult.failed}
          </div>
          <div className="text-xs text-slate-500">
            {harnessResult.failed === 0 ? 'No regressions' : 'Needs fix'}
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Execution Time</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-slate-900">
            {harnessResult.duration_ms.toFixed(2)} ms
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums">
            {new Date(harnessResult.ran_at).toLocaleTimeString()}
          </div>
        </div>
      </div>

      {/* CLI runner command */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg px-4 py-3">
        <div className="space-y-0.5 min-w-0">
          <div className="text-xs font-medium text-slate-700">Run in Node.js CLI (same test specs)</div>
          <code className="block text-xs font-mono text-slate-900 truncate">{cliCommand}</code>
        </div>
        <button
          type="button"
          onClick={handleCopyCli}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copiedCli ? (
            <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
          ) : (
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          {copiedCli ? 'Copied' : 'Copy Command'}
        </button>
      </div>

      {/* Suite filter bar */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md w-fit" role="group" aria-label="Filter tests by suite">
        {(Object.keys(SUITE_LABELS) as SuiteFilter[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setSuiteFilter(key)}
            className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              suiteFilter === key
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {SUITE_LABELS[key]}
          </button>
        ))}
      </div>

      {/* Test assertions table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th className="px-4 py-2.5 font-medium">Test Case</th>
                <th className="px-4 py-2.5 font-medium">Suite</th>
                <th className="px-4 py-2.5 font-medium">Result</th>
                <th className="px-4 py-2.5 font-medium text-right">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredResults.map((result) => {
                const isExpanded = expandedId === result.id;
                return (
                  <Fragment key={result.id}>
                    <tr className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-2.5">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : result.id)}
                          aria-expanded={isExpanded}
                          className="inline-flex items-center gap-1.5 text-left font-medium text-slate-900 hover:text-teal-700 cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                          )}
                          <span>{result.name}</span>
                        </button>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-slate-600 whitespace-nowrap">
                        {result.suite}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            result.passed ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {result.passed ? 'PASS' : 'FAIL'}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-mono tabular-nums text-right text-slate-500 whitespace-nowrap">
                        {result.duration_ms.toFixed(2)} ms
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-slate-50/70">
                        <td colSpan={4} className="px-8 py-3 space-y-1.5 font-mono text-xs text-slate-700">
                          <div>
                            <span className="text-slate-500">Expected: </span>
                            {result.expected_summary}
                          </div>
                          <div>
                            <span className="text-slate-500">Actual:   </span>
                            {result.actual_summary}
                          </div>
                          {result.error && (
                            <div className="text-red-700">
                              <span className="font-semibold">Error: </span>
                              {result.error}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
