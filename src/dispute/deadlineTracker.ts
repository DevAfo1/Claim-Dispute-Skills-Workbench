import { DEADLINE_RULES } from '../data/deadlineRules';
import type { AppealLevel, DeadlineResult } from './types';

const MS_PER_DAY = 86_400_000;

function parseIsoUtc(isoDate: string): number | null {
  const match = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const ts = Date.UTC(y, m - 1, d);
  const check = new Date(ts);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return ts;
}

function formatIsoUtc(ts: number): string {
  const d = new Date(ts);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayIsoUtc(): string {
  const now = new Date();
  return formatIsoUtc(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export function trackDeadline(params: {
  denial_date: string | null;
  payer_name?: string | null;
  state?: string | null;
  appeal_level?: AppealLevel;
  reference_date?: string;
}): DeadlineResult {
  const appeal_level: AppealLevel = params.appeal_level ?? 'internal_review';
  const normalizedState = (params.state ?? '').trim().toUpperCase();
  const stateRule = normalizedState ? DEADLINE_RULES.states[normalizedState] : undefined;
  const reference_date = params.reference_date && parseIsoUtc(params.reference_date) !== null
    ? params.reference_date
    : getTodayIsoUtc();

  const window_days = stateRule
    ? appeal_level === 'internal_review'
      ? stateRule.internal_review_days
      : appeal_level === 'external_review'
        ? stateRule.external_review_days
        : stateRule.state_board_days
    : appeal_level === 'internal_review'
      ? DEADLINE_RULES.default_federal.internal_review_days
      : appeal_level === 'external_review'
        ? DEADLINE_RULES.default_federal.external_review_days
        : DEADLINE_RULES.default_federal.state_board_days;

  const source: DeadlineResult['source'] = stateRule ? 'state_rule' : 'default_federal';
  const state_code = stateRule ? stateRule.state_code : normalizedState || 'US';
  const state_name = stateRule ? stateRule.state_name : 'Federal Baseline (ACA)';
  const regulator = stateRule ? stateRule.regulator : 'Federal HHS / CMS External Review';
  const verification_status = stateRule ? stateRule.verification_status : 'federal_baseline_verify_doi';
  const last_verified = stateRule ? stateRule.last_verified : DEADLINE_RULES.last_updated;

  const denialTs = params.denial_date ? parseIsoUtc(params.denial_date) : null;
  const refTs = parseIsoUtc(reference_date) as number;

  if (denialTs === null) {
    return {
      denial_date: params.denial_date,
      reference_date,
      state: state_code,
      state_name,
      payer_name: params.payer_name ?? null,
      appeal_level,
      window_days,
      deadline_date: null,
      days_remaining: null,
      urgent: false,
      expired: false,
      source,
      verification_status,
      last_verified,
      regulator,
      notes: 'Denial date missing or unparseable. Enter the denial date printed on your EOB to compute an exact deadline.',
    };
  }

  const deadlineTs = denialTs + window_days * MS_PER_DAY;
  const deadline_date = formatIsoUtc(deadlineTs);
  const days_remaining = Math.round((deadlineTs - refTs) / MS_PER_DAY);
  const expired = days_remaining < 0;
  const urgent = !expired && days_remaining <= 14;

  const extraNote = expired
    ? 'Deadline appears to have passed. Check your denial notice and state rules for good-cause extension options.'
    : urgent
      ? 'Urgent: 14 days or fewer remain. Submit via certified mail or payer portal with delivery confirmation.'
      : stateRule?.notes ?? DEADLINE_RULES.notes;

  return {
    denial_date: formatIsoUtc(denialTs),
    reference_date,
    state: state_code,
    state_name,
    payer_name: params.payer_name ?? null,
    appeal_level,
    window_days,
    deadline_date,
    days_remaining,
    urgent,
    expired,
    source,
    verification_status,
    last_verified,
    regulator,
    notes: extraNote,
  };
}
