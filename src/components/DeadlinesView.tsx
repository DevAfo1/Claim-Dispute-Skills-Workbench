import { Fragment, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Download, Search } from 'lucide-react';
import { DEADLINE_RULES, STATE_CODES_SORTED } from '../data/deadlineRules';
import type { StateDeadlineRule } from '../dispute/types';
import { downloadTextFile } from '../utils/download';

type FilterMode = 'all' | 'verified' | 'baseline';
type SortMode = 'name' | 'external_asc' | 'external_desc';

export function DeadlinesView({ onUseState }: { onUseState: (stateCode: string) => void }) {
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [sortMode, setSortMode] = useState<SortMode>('name');
  const [expandedCode, setExpandedCode] = useState<string | null>(null);

  const allRules = useMemo(
    () => STATE_CODES_SORTED.map((code) => DEADLINE_RULES.states[code]),
    [],
  );

  const verifiedCount = useMemo(
    () => allRules.filter((r) => r.verification_status === 'verified_reference').length,
    [allRules],
  );
  const baselineCount = allRules.length - verifiedCount;

  const filteredRules = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = allRules.filter((rule: StateDeadlineRule) => {
      if (filterMode === 'verified' && rule.verification_status !== 'verified_reference') {
        return false;
      }
      if (filterMode === 'baseline' && rule.verification_status !== 'federal_baseline_verify_doi') {
        return false;
      }
      if (!q) return true;
      return (
        rule.state_code.toLowerCase().includes(q) ||
        rule.state_name.toLowerCase().includes(q) ||
        rule.regulator.toLowerCase().includes(q)
      );
    });

    if (sortMode === 'external_asc') {
      return [...list].sort((a, b) => a.external_review_days - b.external_review_days || a.state_name.localeCompare(b.state_name));
    }
    if (sortMode === 'external_desc') {
      return [...list].sort((a, b) => b.external_review_days - a.external_review_days || a.state_name.localeCompare(b.state_name));
    }
    return list;
  }, [allRules, filterMode, query, sortMode]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            50-State Appeal Deadlines
          </h1>
          <p className="text-sm text-slate-600">
            Expanded <span className="font-mono">deadline-rules.json</span> covering all 50 US states and DC with regulator metadata and <span className="font-mono">last_verified</span> timestamps.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            downloadTextFile(
              'deadline-rules.json',
              JSON.stringify(DEADLINE_RULES, null, 2),
              'application/json;charset=utf-8',
            )
          }
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3.5 py-2 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Download deadline-rules.json
        </button>
      </div>

      {/* Federal baseline strip */}
      <div className="grid grid-cols-1 sm:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-xs text-slate-500">Jurisdictions</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-slate-900">
            {allRules.length}
          </div>
          <div className="text-xs text-slate-500">50 states + DC</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Verified Reference</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-emerald-700">
            {verifiedCount}
          </div>
          <div className="text-xs text-slate-500">CA, FL, IL, NY, TX</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">ACA Federal Baseline</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-slate-900">
            180d / 120d
          </div>
          <div className="text-xs text-slate-500">Internal / external</div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500">Schema Updated</div>
          <div className="text-lg font-semibold font-mono tabular-nums text-slate-900">
            {DEADLINE_RULES.last_updated}
          </div>
          <div className="text-xs text-slate-500">45 CFR § 147.136</div>
        </div>
      </div>

      {/* Search & filter controls */}
      <div className="flex flex-col md:flex-row gap-3 md:items-center md:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <label htmlFor="state-search-input" className="sr-only">
            Search states or regulators
          </label>
          <input
            id="state-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search state name, code, or regulator..."
            className="w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md" role="group" aria-label="Filter jurisdictions by verification status">
            {(
              [
                { id: 'all', label: `All (${allRules.length})` },
                { id: 'verified', label: `Verified (${verifiedCount})` },
                { id: 'baseline', label: `Baseline (${baselineCount})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilterMode(opt.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filterMode === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label htmlFor="deadline-sort" className="sr-only">
            Sort states
          </label>
          <select
            id="deadline-sort"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-teal-700 focus:outline-none"
          >
            <option value="name">Sort: A–Z</option>
            <option value="external_asc">External: Shortest first</option>
            <option value="external_desc">External: Longest first</option>
          </select>
        </div>
      </div>

      {/* Data table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filteredRules.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900">No matching jurisdictions found</p>
            <p className="text-xs text-slate-500">
              Try searching a two-letter code like CA, NY, or TX, or reset the filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilterMode('all');
              }}
              className="px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 border border-teal-200 rounded-md hover:bg-teal-100 transition-colors cursor-pointer"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="px-4 py-2.5 font-medium">State</th>
                  <th className="px-4 py-2.5 font-medium">Regulator</th>
                  <th className="px-4 py-2.5 font-medium text-right">Internal</th>
                  <th className="px-4 py-2.5 font-medium text-right">External</th>
                  <th className="px-4 py-2.5 font-medium">Verification</th>
                  <th className="px-4 py-2.5 font-medium text-right">Verified Date</th>
                  <th className="px-4 py-2.5 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredRules.map((rule) => {
                  const isExpanded = expandedCode === rule.state_code;
                  return (
                    <Fragment key={rule.state_code}>
                      <tr className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setExpandedCode(isExpanded ? null : rule.state_code)}
                            aria-expanded={isExpanded}
                            className="inline-flex items-center gap-1.5 font-medium text-slate-900 hover:text-teal-700 cursor-pointer"
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                            )}
                            <span className="font-mono text-slate-500">{rule.state_code}</span>
                            <span>{rule.state_name}</span>
                          </button>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 max-w-xs truncate">
                          {rule.regulator}
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-right text-slate-900 whitespace-nowrap">
                          {rule.internal_review_days}d
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-right font-medium text-slate-900 whitespace-nowrap">
                          {rule.external_review_days}d
                        </td>
                        <td className="px-4 py-2.5 whitespace-nowrap">
                          <span
                            className={
                              rule.verification_status === 'verified_reference'
                                ? 'text-emerald-700 font-medium'
                                : 'text-amber-700'
                            }
                          >
                            {rule.verification_status === 'verified_reference'
                              ? 'Verified ref.'
                              : 'Baseline — verify DOI'}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular-nums text-right text-slate-500 whitespace-nowrap">
                          {rule.last_verified}
                        </td>
                        <td className="px-4 py-2.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onUseState(rule.state_code)}
                            className="text-xs font-medium text-teal-700 hover:text-teal-900 hover:underline cursor-pointer"
                          >
                            Apply in pipeline
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={7} className="px-8 py-3 text-xs text-slate-600 space-y-1">
                            <p>
                              <span className="font-medium text-slate-800">Scope:</span>{' '}
                              {rule.plan_scope_note} Expedited review benchmark: {rule.expedited_review_hours} hours.
                            </p>
                            <p>
                              <span className="font-medium text-slate-800">Notes:</span> {rule.notes}
                            </p>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500">{DEADLINE_RULES.notes}</p>
    </div>
  );
}
