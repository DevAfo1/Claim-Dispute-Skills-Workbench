import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Download, RotateCcw, Save } from 'lucide-react';
import { DEADLINE_RULES, STATE_CODES_SORTED } from '../data/deadlineRules';
import { EOB_FIXTURES } from '../data/fixtures';
import { formatClaimSummaryBlock, runDisputePipeline } from '../dispute/pipeline';
import type { AppealLevel } from '../dispute/types';
import { copyToClipboard, downloadTextFile } from '../utils/download';

export interface PipelineDraftState {
  fixtureId: string;
  eobText: string;
  payerName: string;
  patientName: string;
  providerName: string;
  stateCode: string;
  appealLevel: AppealLevel;
  denialDateOverride: string;
  additionalEvidence: string;
}

interface PipelineViewProps {
  draft: PipelineDraftState;
  onChangeDraft: (next: PipelineDraftState) => void;
  onSelectFixture: (fixtureId: string) => void;
  onSaveDispute: (payload: {
    title: string;
    claimId: string;
    payerName: string;
    patientName: string;
    providerName: string;
    stateCode: string;
    appealLevel: AppealLevel;
    denialDateOverride: string;
    primaryReason: 'medical_necessity' | 'coding_error' | 'eligibility' | 'authorization' | 'timely_filing' | 'coordination_of_benefits' | 'bundling' | 'other';
    carcCodes: string[];
    appealable: boolean;
    deadlineDate: string;
    eobText: string;
    additionalEvidence: string;
    letterMarkdown: string;
  }) => Promise<void>;
  saving?: boolean;
  saveFeedback?: string | null;
  activeSavedTitle?: string | null;
  isSignedIn?: boolean;
}

type OutputTab = 'summary' | 'letter' | 'json';

function formatMoney(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount)) return '—';
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function PipelineView({
  draft,
  onChangeDraft,
  onSelectFixture,
  onSaveDispute,
  saving = false,
  saveFeedback = null,
  activeSavedTitle = null,
  isSignedIn = false,
}: PipelineViewProps) {
  const [activeTab, setActiveTab] = useState<OutputTab>('summary');
  const [editedLetter, setEditedLetter] = useState<string | null>(null);
  const [checkedEvidence, setCheckedEvidence] = useState<Record<string, boolean>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const output = useMemo(
    () =>
      runDisputePipeline({
        eob_text: draft.eobText,
        payer_name: draft.payerName || undefined,
        patient_name: draft.patientName || undefined,
        provider_name: draft.providerName || undefined,
        state: draft.stateCode,
        appeal_level: draft.appealLevel,
        denial_date_override: draft.denialDateOverride || undefined,
        additional_evidence: draft.additionalEvidence
          ? draft.additionalEvidence
              .split('\n')
              .map((line) => line.trim())
              .filter(Boolean)
          : undefined,
      }),
    [draft],
  );

  // Reset manual letter edits whenever underlying inputs change
  useEffect(() => {
    setEditedLetter(null);
  }, [draft.fixtureId, draft.eobText, draft.stateCode, draft.appealLevel, draft.denialDateOverride, draft.payerName, draft.patientName, draft.providerName, draft.additionalEvidence]);

  useEffect(() => {
    setCheckedEvidence({});
  }, [draft.fixtureId]);

  const currentLetter = editedLetter ?? output.step4_letter_markdown;

  const structuredJson = useMemo(
    () =>
      JSON.stringify(
        {
          step1_eob_reader: output.step1_eob,
          step2_denial_classifier: output.step2_classification,
          step3_deadline_tracker: output.step3_deadline,
        },
        null,
        2,
      ),
    [output],
  );

  const summaryBlock = useMemo(() => formatClaimSummaryBlock(output), [output]);

  async function handleCopy(key: string, text: string) {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    }
  }

  const deadlineStatusLabel = output.step3_deadline.expired
    ? 'Expired'
    : output.step3_deadline.urgent
      ? 'Urgent (14 days or fewer)'
      : output.step3_deadline.deadline_date
        ? 'Within window'
        : 'Date missing';

  const deadlineStatusClass = output.step3_deadline.expired
    ? 'text-red-700'
    : output.step3_deadline.urgent
      ? 'text-amber-700'
      : output.step3_deadline.deadline_date
        ? 'text-emerald-700'
        : 'text-slate-600';

  const activeFixture = EOB_FIXTURES.find((f) => f.id === draft.fixtureId);

  return (
    <div className="space-y-6">
      {/* Fixture switcher bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            Dispute Pipeline
          </h1>
          <p className="text-sm text-slate-600">
            {activeSavedTitle
              ? `Editing saved dispute: ${activeSavedTitle}`
              : 'Run the four deterministic skills end-to-end: parse EOB, classify denial codes, compute state deadline, and draft an appeal letter.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          {saveFeedback && (
            <span className="text-xs font-medium text-emerald-700 whitespace-nowrap">
              {saveFeedback}
            </span>
          )}
          <button
            type="button"
            onClick={() => onSelectFixture(EOB_FIXTURES[0].id)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset Sample
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() =>
              void onSaveDispute({
                title:
                  activeSavedTitle ||
                  `${output.step2_classification.carc_codes[0] ?? 'Claim'} · ${
                    output.step1_eob.payer ?? draft.payerName ?? 'Dispute'
                  }`.slice(0, 160),
                claimId: output.step1_eob.claim_id ?? '',
                payerName: draft.payerName || output.step1_eob.payer || '',
                patientName: draft.patientName || output.step1_eob.patient || '',
                providerName: draft.providerName || output.step1_eob.provider || '',
                stateCode: draft.stateCode,
                appealLevel: draft.appealLevel,
                denialDateOverride: draft.denialDateOverride,
                primaryReason: output.step2_classification.primary_reason,
                carcCodes: output.step2_classification.carc_codes,
                appealable: output.step2_classification.appealable,
                deadlineDate: output.step3_deadline.deadline_date ?? '',
                eobText: draft.eobText,
                additionalEvidence: draft.additionalEvidence,
                letterMarkdown: currentLetter,
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            {saving
              ? 'Saving...'
              : isSignedIn
                ? activeSavedTitle
                  ? 'Update Dispute'
                  : 'Save Dispute'
                : 'Sign in to Save'}
          </button>
        </div>
      </div>

      {/* Segmented fixture selector */}
      <div className="space-y-1.5 sm:space-y-0 sm:flex sm:flex-wrap sm:items-center sm:gap-2" role="group" aria-label="Load anonymized EOB fixture">
        <span className="block text-xs font-medium text-slate-500 sm:mr-1">Fixtures:</span>
        <div className="flex flex-wrap items-center gap-2">
          {EOB_FIXTURES.map((fx) => {
            const isActive = draft.fixtureId === fx.id;
            return (
              <button
                key={fx.id}
                type="button"
                onClick={() => onSelectFixture(fx.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-teal-700 text-white border-teal-700'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {fx.short_code} · {fx.label.split(' — ')[0]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main two-column workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Input column */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4" aria-label="EOB and dispute inputs">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">1. Input Document & Parameters</h2>
            <span className="text-xs text-slate-500 whitespace-nowrap">
              {activeFixture ? activeFixture.state : draft.stateCode}
            </span>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="eob-text-input" className="block text-xs font-medium text-slate-700">
              Raw EOB text or OCR extract
            </label>
            <textarea
              id="eob-text-input"
              value={draft.eobText}
              onChange={(e) => onChangeDraft({ ...draft, fixtureId: 'custom', eobText: e.target.value })}
              rows={11}
              spellCheck={false}
              placeholder="Paste Explanation of Benefits text containing Claim ID, Date of Service, Denial Date, amounts, and CARC/RARC codes..."
              className="w-full rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-mono leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="dispute-state" className="block text-xs font-medium text-slate-700">
                Jurisdiction (50 states + DC)
              </label>
              <select
                id="dispute-state"
                value={draft.stateCode}
                onChange={(e) => onChangeDraft({ ...draft, stateCode: e.target.value })}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              >
                {STATE_CODES_SORTED.map((code) => (
                  <option key={code} value={code}>
                    {code} — {DEADLINE_RULES.states[code].state_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="appeal-level" className="block text-xs font-medium text-slate-700">
                Appeal level
              </label>
              <select
                id="appeal-level"
                value={draft.appealLevel}
                onChange={(e) => onChangeDraft({ ...draft, appealLevel: e.target.value as AppealLevel })}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              >
                <option value="internal_review">Internal review</option>
                <option value="external_review">External review</option>
                <option value="state_board">State board / regulator</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="denial-date-override" className="block text-xs font-medium text-slate-700">
                Denial date override
              </label>
              <input
                id="denial-date-override"
                type="date"
                value={draft.denialDateOverride}
                onChange={(e) => onChangeDraft({ ...draft, denialDateOverride: e.target.value })}
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="patient-override" className="block text-xs font-medium text-slate-700">
                Patient name
              </label>
              <input
                id="patient-override"
                type="text"
                value={draft.patientName}
                onChange={(e) => onChangeDraft({ ...draft, patientName: e.target.value })}
                placeholder="Auto-parsed from EOB"
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="payer-override" className="block text-xs font-medium text-slate-700">
                Payer name override
              </label>
              <input
                id="payer-override"
                type="text"
                value={draft.payerName}
                onChange={(e) => onChangeDraft({ ...draft, payerName: e.target.value })}
                placeholder="Auto-parsed from EOB"
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="provider-override" className="block text-xs font-medium text-slate-700">
                Provider name
              </label>
              <input
                id="provider-override"
                type="text"
                value={draft.providerName}
                onChange={(e) => onChangeDraft({ ...draft, providerName: e.target.value })}
                placeholder="Auto-parsed from EOB"
                className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="additional-evidence" className="block text-xs font-medium text-slate-700">
              Additional evidence items (one per line, optional)
            </label>
            <textarea
              id="additional-evidence"
              value={draft.additionalEvidence}
              onChange={(e) => onChangeDraft({ ...draft, additionalEvidence: e.target.value })}
              rows={2}
              placeholder="Example: Prior auth call log #PA-44102 (2026-10-12)"
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
            />
          </div>
        </section>

        {/* Right: Structured Output column */}
        <section className="xl:col-span-7 space-y-5" aria-label="Pipeline output">
          {/* Flat 4-metric strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-lg divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
            <div className="p-4 space-y-1">
              <div className="text-xs text-slate-500">Claim ID</div>
              <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 truncate">
                {output.step1_eob.claim_id ?? 'Missing'}
              </div>
              <div className="text-xs text-slate-500 tabular-nums">
                Billed {formatMoney(output.step1_eob.billed_amount)}
              </div>
            </div>

            <div className="p-4 space-y-1">
              <div className="text-xs text-slate-500">Denial Code</div>
              <div className="text-sm font-semibold font-mono text-slate-900 truncate">
                {output.step2_classification.carc_codes.join(', ') || 'None'}
              </div>
              <div className="text-xs text-slate-500 capitalize truncate">
                {output.step2_classification.primary_reason.replaceAll('_', ' ')}
              </div>
            </div>

            <div className="p-4 space-y-1">
              <div className="text-xs text-slate-500">Appealable</div>
              <div
                className={`text-sm font-semibold ${
                  output.step2_classification.appealable ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {output.step2_classification.appealable ? 'Yes — appealable' : 'No — exclusion'}
              </div>
              <div className="text-xs text-slate-500 tabular-nums">
                Confidence {Math.round(output.step1_eob.confidence * 100)}%
              </div>
            </div>

            <div className="p-4 space-y-1">
              <div className="text-xs text-slate-500">Filing Deadline</div>
              <div className={`text-sm font-semibold font-mono tabular-nums ${deadlineStatusClass}`}>
                {output.step3_deadline.deadline_date ?? 'Needs date'}
              </div>
              <div className="text-xs text-slate-500 tabular-nums">
                {output.step3_deadline.days_remaining !== null
                  ? `${output.step3_deadline.window_days}d rule · ${
                      output.step3_deadline.expired
                        ? `${Math.abs(output.step3_deadline.days_remaining)}d overdue`
                        : `${output.step3_deadline.days_remaining}d left`
                    }`
                  : `${output.step3_deadline.window_days}d rule (${output.step3_deadline.state})`}
              </div>
            </div>
          </div>

          {/* Output Tabs container */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div
              role="tablist"
              aria-label="Dispute output views"
              className="flex items-center gap-1 border-b border-slate-200 bg-slate-50 px-3 pt-2 overflow-x-auto"
            >
              {(
                [
                  { id: 'summary', label: 'Summary & Strategy' },
                  { id: 'letter', label: 'Appeal Letter' },
                  { id: 'json', label: 'Structured JSON' },
                ] as const
              ).map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-t-md border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selected
                        ? 'border-teal-700 text-teal-800 bg-white'
                        : 'border-transparent text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-5">
              {activeTab === 'summary' && (
                <div className="space-y-6">
                  {/* Alert callouts using clean hairline borders */}
                  {(output.flags.needs_review ||
                    output.flags.non_appealable ||
                    output.flags.expired_deadline ||
                    output.flags.urgent_deadline) && (
                    <div className="space-y-2.5">
                      {output.flags.non_appealable && (
                        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                          <span className="font-semibold">Not typically appealable: </span>
                          This denial cites a plan exclusion ({output.step2_classification.carc_codes.join(', ')}). Confirm the exact SPD clause and consider the non-appeal alternatives below.
                        </div>
                      )}
                      {output.flags.expired_deadline && (
                        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                          <span className="font-semibold">Deadline passed: </span>
                          {output.step3_deadline.notes}
                        </div>
                      )}
                      {output.flags.urgent_deadline && (
                        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                          <span className="font-semibold">Approaching deadline: </span>
                          {output.step3_deadline.notes}
                        </div>
                      )}
                      {output.flags.needs_review && (
                        <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                          <span className="font-semibold">Human review required: </span>
                          {output.step1_eob.missing_fields.length > 0
                            ? `Missing field(s): ${output.step1_eob.missing_fields.join(', ')}. `
                            : ''}
                          {output.step2_classification.unknown_codes.length > 0
                            ? `Unrecognized code(s): ${output.step2_classification.unknown_codes.join(', ')}. `
                            : ''}
                          Verify against the original EOB PDF before submitting.
                        </div>
                      )}
                    </div>
                  )}

                  {/* Denial classification prose */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>Denial Classification</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono text-slate-700">
                        {output.step2_classification.carc_codes.join(', ') || 'No CARC'}
                        {output.step2_classification.rarc_codes.length > 0
                          ? ` / ${output.step2_classification.rarc_codes.join(', ')}`
                          : ''}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={deadlineStatusClass}>{deadlineStatusLabel}</span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">
                      {output.step2_classification.plain_english}
                    </p>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {output.step2_classification.appeal_strategy}
                    </p>
                  </div>

                  {/* Line items ledger */}
                  {output.step1_eob.line_items.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-slate-900">Parsed Line Items</h3>
                      <div className="overflow-x-auto border border-slate-200 rounded-md">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                              <th className="px-3 py-2 font-medium">CPT/HCPCS</th>
                              <th className="px-3 py-2 font-medium">Service</th>
                              <th className="px-3 py-2 font-medium">Codes</th>
                              <th className="px-3 py-2 font-medium text-right">Billed</th>
                              <th className="px-3 py-2 font-medium text-right">Paid</th>
                              <th className="px-3 py-2 font-medium text-right">Patient Resp.</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-200">
                            {output.step1_eob.line_items.map((item, idx) => (
                              <tr key={`${item.cpt_hcpcs ?? 'row'}-${idx}`} className="hover:bg-slate-50/70">
                                <td className="px-3 py-2.5 font-mono text-slate-900 whitespace-nowrap">
                                  {item.cpt_hcpcs ?? '—'}
                                </td>
                                <td className="px-3 py-2.5 text-slate-700">
                                  {item.description ?? 'Unparsed description'}
                                </td>
                                <td className="px-3 py-2.5 font-mono text-slate-700 whitespace-nowrap">
                                  {[...item.carc_codes, ...item.rarc_codes].join(', ') || '—'}
                                </td>
                                <td className="px-3 py-2.5 font-mono tabular-nums text-right text-slate-900 whitespace-nowrap">
                                  {formatMoney(item.billed)}
                                </td>
                                <td className="px-3 py-2.5 font-mono tabular-nums text-right text-slate-600 whitespace-nowrap">
                                  {formatMoney(item.paid)}
                                </td>
                                <td className="px-3 py-2.5 font-mono tabular-nums text-right font-medium text-slate-900 whitespace-nowrap">
                                  {formatMoney(item.patient_resp)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Evidence checklist */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
                    <div className="space-y-2.5">
                      <h3 className="text-xs font-semibold text-slate-900">Evidence Checklist</h3>
                      <ul className="space-y-2">
                        {[
                          ...output.step2_classification.evidence_needed,
                          ...(draft.additionalEvidence
                            ? draft.additionalEvidence
                                .split('\n')
                                .map((l) => l.trim())
                                .filter(Boolean)
                            : []),
                        ].map((item) => {
                          const checked = Boolean(checkedEvidence[item]);
                          return (
                            <li key={item}>
                              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setCheckedEvidence((prev) => ({ ...prev, [item]: !prev[item] }))
                                  }
                                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                                />
                                <span className={checked ? 'line-through text-slate-400' : ''}>
                                  {item}
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    <div className="space-y-2.5">
                      <h3 className="text-xs font-semibold text-slate-900">
                        Deadline Authority ({output.step3_deadline.state_name})
                      </h3>
                      <div className="text-xs text-slate-600 space-y-1.5 leading-relaxed border-t border-slate-200 pt-2.5">
                        <p>
                          <span className="font-medium text-slate-800">Regulator:</span>{' '}
                          {output.step3_deadline.regulator}
                        </p>
                        <p>
                          <span className="font-medium text-slate-800">Rule source:</span>{' '}
                          {output.step3_deadline.verification_status === 'verified_reference'
                            ? 'Verified reference'
                            : 'Federal ACA baseline (verify state DOI)'}{' '}
                          ·{' '}
                          <span className="whitespace-nowrap font-mono tabular-nums">
                            last verified {output.step3_deadline.last_verified}
                          </span>
                        </p>
                        <p>{output.step3_deadline.notes}</p>
                      </div>

                      {output.step2_classification.non_appeal_alternatives.length > 0 && (
                        <div className="pt-2 space-y-1.5">
                          <h4 className="text-xs font-semibold text-slate-900">Non-Appeal Alternatives</h4>
                          <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
                            {output.step2_classification.non_appeal_alternatives.map((alt) => (
                              <li key={alt}>{alt}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Step 5 CLAIM SUMMARY block */}
                  <div className="border-t border-slate-200 pt-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-slate-900">Step 5 — Claim Summary Block</h3>
                      <button
                        type="button"
                        onClick={() => handleCopy('summary', summaryBlock)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        {copiedKey === 'summary' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {copiedKey === 'summary' ? 'Copied' : 'Copy Summary'}
                      </button>
                    </div>
                    <pre className="rounded-md bg-slate-50 border border-slate-200 p-3.5 text-xs font-mono leading-relaxed text-slate-800 whitespace-pre-wrap">
                      {summaryBlock}
                    </pre>
                  </div>
                </div>
              )}

              {activeTab === 'letter' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-slate-600">
                      Review and replace any <span className="font-mono text-slate-800">[INSERT ...]</span> placeholders before sending.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy('letter', currentLetter)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copiedKey === 'letter' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {copiedKey === 'letter' ? 'Copied' : 'Copy Letter'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            `appeal-${output.step1_eob.claim_id ?? 'draft'}.md`,
                            currentLetter,
                            'text/markdown;charset=utf-8',
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        Download .md
                      </button>
                    </div>
                  </div>
                  <label htmlFor="appeal-letter-editor" className="sr-only">
                    Draft appeal letter markdown
                  </label>
                  <textarea
                    id="appeal-letter-editor"
                    value={currentLetter}
                    onChange={(e) => setEditedLetter(e.target.value)}
                    rows={24}
                    className="w-full rounded-md border border-slate-200 bg-slate-50 p-4 text-xs font-mono leading-relaxed text-slate-900 focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                  />
                </div>
              )}

              {activeTab === 'json' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-slate-600">
                      Combined structured output from steps 1–3 matching each <span className="font-mono">SKILL.md</span> contract.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopy('json', structuredJson)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {copiedKey === 'json' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {copiedKey === 'json' ? 'Copied' : 'Copy JSON'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          downloadTextFile(
                            `dispute-${output.step1_eob.claim_id ?? 'output'}.json`,
                            structuredJson,
                            'application/json;charset=utf-8',
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 rounded-md hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        Download .json
                      </button>
                    </div>
                  </div>
                  <pre className="max-h-[540px] overflow-auto rounded-md border border-slate-200 bg-slate-50 p-4 text-xs font-mono leading-relaxed text-slate-800">
                    {structuredJson}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
