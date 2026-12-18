import { APPEAL_TEMPLATES } from '../data/templates';
import type { AppealLevel, DeadlineResult, DenialClassification, EobDocument } from './types';

function formatCurrency(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return '[INSERT AMOUNT]';
  return `$${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatAppealLevel(level: AppealLevel): string {
  switch (level) {
    case 'internal_review':
      return 'Internal Appeal (First-Level Review)';
    case 'external_review':
      return 'Independent External Review';
    case 'state_board':
      return 'State Regulator / Board Review';
  }
}

export function generateAppealLetter(params: {
  eob_data: EobDocument;
  denial_classification: DenialClassification;
  deadline: DeadlineResult;
  patient_name?: string;
  provider_name?: string;
  payer_name?: string;
  appeal_level?: AppealLevel;
  additional_evidence?: string[];
}): string {
  const { eob_data, denial_classification, deadline } = params;
  const templateKey =
    denial_classification.primary_reason === 'other'
      ? 'general'
      : denial_classification.primary_reason;

  const template = APPEAL_TEMPLATES[templateKey] ?? APPEAL_TEMPLATES.general;

  const claimId = eob_data.claim_id ?? '[INSERT CLAIM ID]';
  const dos = eob_data.date_of_service ?? '[INSERT DATE OF SERVICE]';
  const denialDate = eob_data.denial_date ?? '[INSERT DENIAL DATE]';
  const payerName = params.payer_name?.trim() || eob_data.payer || '[INSERT PAYER NAME]';
  const patientName = params.patient_name?.trim() || eob_data.patient || '[INSERT PATIENT NAME]';
  const providerName = params.provider_name?.trim() || eob_data.provider || '[INSERT PROVIDER NAME]';
  const appealLevelLabel = formatAppealLevel(params.appeal_level ?? deadline.appeal_level);

  const serviceSummary =
    eob_data.line_items.length > 0
      ? eob_data.line_items
          .map((li) => {
            const label = li.description || 'billed healthcare service';
            return li.cpt_hcpcs ? `${label} (CPT/HCPCS ${li.cpt_hcpcs})` : label;
          })
          .join('; ')
      : '[INSERT SERVICE DESCRIPTION / CPT CODE]';

  const carcCodes =
    denial_classification.carc_codes.length > 0
      ? denial_classification.carc_codes.join(', ')
      : '[INSERT CARC CODE]';

  const rarcClause =
    denial_classification.rarc_codes.length > 0
      ? ` (Remark: ${denial_classification.rarc_codes.join(', ')})`
      : '';

  const deadlineBanner = deadline.deadline_date
    ? `${deadline.deadline_date} (${
        deadline.expired
          ? `EXPIRED — check good-cause extension options`
          : `${deadline.days_remaining} days remaining`
      })`
    : '[INSERT DEADLINE FROM EOB]';

  const disputedNumeric =
    eob_data.patient_responsibility !== null
      ? eob_data.patient_responsibility
      : eob_data.billed_amount !== null && eob_data.paid_amount !== null
        ? Math.max(0, eob_data.billed_amount - eob_data.paid_amount)
        : null;

  const evidenceItems = [
    ...denial_classification.evidence_needed,
    ...(params.additional_evidence ?? []).filter((e) => e.trim().length > 0),
  ];

  const evidenceList =
    evidenceItems.length > 0
      ? evidenceItems.map((item) => `- [ ] ${item}`).join('\n')
      : '- [ ] [INSERT SUPPORTING CLINICAL OR BILLING DOCUMENTATION]';

  const replacements: Record<string, string> = {
    '[APPEAL_DEADLINE]': deadlineBanner,
    '[CLAIM_ID]': claimId,
    '[DOS]': dos,
    '[DENIAL_DATE]': denialDate,
    '[APPEAL_LEVEL]': appealLevelLabel,
    '[PAYER_APPEALS_DEPARTMENT]': `${payerName} — Appeals & Grievances Department\n[INSERT APPEALS MAILING ADDRESS OR PORTAL URL]`,
    '[CARC_CODES]': carcCodes,
    '[RARC_CLAUSE]': rarcClause,
    '[PLAIN_ENGLISH]': denial_classification.plain_english,
    '[SERVICE]': serviceSummary,
    '[PATIENT_NAME]': patientName,
    '[PROVIDER_NAME]': providerName,
    '[BILLED_AMOUNT]': formatCurrency(eob_data.billed_amount),
    '[ALLOWED_AMOUNT]': formatCurrency(eob_data.allowed_amount),
    '[PAID_AMOUNT]': formatCurrency(eob_data.paid_amount),
    '[PATIENT_RESP]': formatCurrency(eob_data.patient_responsibility),
    '[DISPUTED_AMOUNT]': formatCurrency(disputedNumeric),
    '[APPEAL_STRATEGY]': denial_classification.appeal_strategy,
    '[EVIDENCE_LIST]': evidenceList,
    '[REGULATOR]': deadline.regulator,
  };

  let output = template;
  for (const [token, val] of Object.entries(replacements)) {
    output = output.split(token).join(val);
  }

  return `${output}\n\n---\n*This is an informational draft, not legal advice. Verify all dates, policy citations, and appeal addresses with your insurer before submitting.*`;
}
