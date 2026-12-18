import type { AppealLevel, DenialCategory } from '../dispute/types';

export type DisputeStatus = 'draft' | 'ready_to_send' | 'submitted' | 'archived';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_LIMITS = {
  idMax: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  emailMin: 3,
  emailMax: 254,
  displayNameMax: 120,
  titleMin: 1,
  titleMax: 160,
  claimIdMax: 80,
  payerNameMax: 160,
  patientNameMax: 160,
  providerNameMax: 160,
  stateCodePattern: /^[A-Z]{2}$/,
  optionalIsoDatePattern: /^(|\d{4}-\d{2}-\d{2})$/,
  carcCodesMax: 10,
  carcCodeItemMax: 12,
  eobTextMin: 1,
  eobTextMax: 20000,
  additionalEvidenceMax: 4000,
  letterMarkdownMax: 25000,
} as const;

export const ALLOWED_APPEAL_LEVELS: readonly AppealLevel[] = [
  'internal_review',
  'external_review',
  'state_board',
];

export const ALLOWED_DISPUTE_STATUSES: readonly DisputeStatus[] = [
  'draft',
  'ready_to_send',
  'submitted',
  'archived',
];

export const ALLOWED_DENIAL_CATEGORIES: readonly DenialCategory[] = [
  'medical_necessity',
  'coding_error',
  'eligibility',
  'authorization',
  'timely_filing',
  'coordination_of_benefits',
  'bundling',
  'other',
];

export function clampText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function sanitizeStateCode(value: string): string {
  const upper = value.trim().toUpperCase();
  return BLUEPRINT_LIMITS.stateCodePattern.test(upper) ? upper : 'CA';
}

export function sanitizeOptionalIsoDate(value: string): string {
  const trimmed = value.trim();
  return BLUEPRINT_LIMITS.optionalIsoDatePattern.test(trimmed) ? trimmed : '';
}

export function sanitizeCarcCodes(codes: string[]): string[] {
  return codes
    .map((c) => c.trim().toUpperCase().slice(0, BLUEPRINT_LIMITS.carcCodeItemMax))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.carcCodesMax);
}
