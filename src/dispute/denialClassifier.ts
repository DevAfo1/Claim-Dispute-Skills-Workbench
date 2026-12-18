import { CARC_CODES, RARC_CODES } from '../data/denialCodes';
import type { DenialCategory, DenialClassification, EobLineItem } from './types';

const NON_APPEAL_ALTERNATIVES: Partial<Record<DenialCategory, string[]>> = {
  eligibility: [
    'Ask the provider billing office to audit CPT/ICD-10 coding for misclassification.',
    'Confirm plan benefit exclusions directly in the Summary Plan Description (SPD).',
    'Request hospital financial assistance, charity care, or a self-pay prompt-pay discount.',
    'Negotiate an interest-free monthly payment plan directly with the provider.',
  ],
  other: [
    'Contact the payer member services line to obtain the exact policy clause or fee-schedule rule.',
    'Confirm whether the provider is in-network (contractual write-offs generally cannot be balance-billed).',
    'Request an itemized bill from the provider to verify charges match services rendered.',
  ],
};

export function classifyDenial(lineItems: EobLineItem[], fallbackText = ''): DenialClassification {
  const carcSet = new Set<string>();
  const rarcSet = new Set<string>();

  for (const item of lineItems) {
    for (const c of item.carc_codes) carcSet.add(c.toUpperCase());
    for (const r of item.rarc_codes) rarcSet.add(r.toUpperCase());
  }

  if (carcSet.size === 0 && fallbackText) {
    for (const m of fallbackText.matchAll(/\b((?:CO|PR|OA|PI|CR)-\d{1,4})\b/gi)) {
      carcSet.add(m[1].toUpperCase());
    }
    for (const m of fallbackText.matchAll(/\b((?:MA|M|N)\d{2,4})\b/gi)) {
      rarcSet.add(m[1].toUpperCase());
    }
  }

  const carc_codes = Array.from(carcSet);
  const rarc_codes = Array.from(rarcSet);

  const knownEntries = carc_codes
    .filter((code) => Boolean(CARC_CODES[code]))
    .map((code) => ({ code, entry: CARC_CODES[code] }));

  const unknown_codes = carc_codes.filter((code) => !CARC_CODES[code]);

  if (knownEntries.length === 0) {
    const needs_confirmation = true;
    return {
      primary_reason: 'other',
      carc_codes,
      rarc_codes,
      plain_english:
        unknown_codes.length > 0
          ? `Unrecognized denial code(s) detected (${unknown_codes.join(', ')}). Confirm exact wording on the full EOB notice before submitting an appeal.`
          : 'No standard CARC denial code was detected. Review the EOB denial summary text and confirm the reason with the payer.',
      appealable: true,
      appeal_strategy:
        'Request the written adverse determination rationale and medical policy citation from the payer, then tailor an appeal letter once the exact denial category is confirmed.',
      non_appeal_alternatives: NON_APPEAL_ALTERNATIVES.other ?? [],
      evidence_needed: [
        'Complete EOB PDF including back-page appeal instructions',
        'Itemized billing statement from provider',
        'Written denial rationale from payer member services',
      ],
      unknown_codes,
      needs_confirmation,
      confidence: unknown_codes.length > 0 ? 0.45 : 0.3,
    };
  }

  const primary = knownEntries[0];
  const rarcHints = rarc_codes
    .filter((code) => Boolean(RARC_CODES[code]))
    .map((code) => `${code}: ${RARC_CODES[code].action_hint}`);

  const evidenceSet = new Set<string>(primary.entry.evidence_needed);
  for (const hint of rarcHints) {
    evidenceSet.add(`Remark code action — ${hint}`);
  }

  const appealable = knownEntries.some((k) => k.entry.appealable);
  const needs_confirmation = unknown_codes.length > 0;
  const confidence = Number(
    (needs_confirmation ? 0.72 : rarc_codes.length > 0 ? 0.96 : 0.9).toFixed(2),
  );

  return {
    primary_reason: primary.entry.category,
    carc_codes,
    rarc_codes,
    plain_english: primary.entry.plain_english,
    appealable,
    appeal_strategy: primary.entry.default_strategy,
    non_appeal_alternatives: appealable
      ? []
      : NON_APPEAL_ALTERNATIVES[primary.entry.category] ?? NON_APPEAL_ALTERNATIVES.other ?? [],
    evidence_needed: Array.from(evidenceSet),
    unknown_codes,
    needs_confirmation,
    confidence,
  };
}
