import { generateAppealLetter } from './appealLetterGenerator';
import { trackDeadline } from './deadlineTracker';
import { classifyDenial } from './denialClassifier';
import { parseEobDocument } from './eobReader';
import type { DisputePipelineInput, DisputePipelineOutput } from './types';

export const STANDARD_DISCLAIMER =
  'This is an informational draft, not legal advice. Verify deadlines and appeal rights with your insurer and, where appropriate, a licensed professional.';

export function runDisputePipeline(input: DisputePipelineInput): DisputePipelineOutput {
  const step1_eob = parseEobDocument(input.eob_text, {
    payer_name: input.payer_name,
    claim_id: input.claim_id,
    patient_name: input.patient_name,
    provider_name: input.provider_name,
    denial_date: input.denial_date_override,
  });

  const step2_classification = classifyDenial(step1_eob.line_items, input.eob_text);

  const step3_deadline = trackDeadline({
    denial_date: step1_eob.denial_date,
    payer_name: input.payer_name ?? step1_eob.payer,
    state: input.state,
    appeal_level: input.appeal_level,
    reference_date: input.reference_date,
  });

  const step4_letter_markdown = generateAppealLetter({
    eob_data: step1_eob,
    denial_classification: step2_classification,
    deadline: step3_deadline,
    patient_name: input.patient_name,
    provider_name: input.provider_name,
    payer_name: input.payer_name,
    appeal_level: input.appeal_level,
    additional_evidence: input.additional_evidence,
  });

  const deadlineText = step3_deadline.deadline_date
    ? step3_deadline.expired
      ? `${step3_deadline.deadline_date} (expired)`
      : `${step3_deadline.deadline_date} (${step3_deadline.days_remaining} days remaining)`
    : 'Unknown — enter denial date';

  const recommended_action = !step2_classification.appealable
    ? 'Not typically appealable as a medical appeal. Request SPD exclusion clause, audit CPT/ICD-10 coding, or explore financial assistance.'
    : step3_deadline.expired
      ? 'Deadline elapsed. Verify original denial date and request good-cause extension review immediately.'
      : step3_deadline.urgent
        ? 'File appeal urgently (<= 14 days left) with delivery confirmation and attach all supporting clinical evidence.'
        : step2_classification.appeal_strategy;

  const step5_summary = {
    claim_id: step1_eob.claim_id ?? 'Not provided',
    denial_reason: step2_classification.primary_reason,
    carc_codes: step2_classification.carc_codes,
    appealable: step2_classification.appealable,
    deadline: deadlineText,
    days_remaining: step3_deadline.days_remaining,
    recommended_action,
    letter_drafted: true,
  };

  return {
    step1_eob,
    step2_classification,
    step3_deadline,
    step4_letter_markdown,
    step5_summary,
    flags: {
      low_confidence: step1_eob.confidence < 0.7 || step2_classification.confidence < 0.7,
      needs_review: step1_eob.needs_review || step2_classification.needs_confirmation,
      urgent_deadline: step3_deadline.urgent,
      expired_deadline: step3_deadline.expired,
      non_appealable: !step2_classification.appealable,
    },
    disclaimer: STANDARD_DISCLAIMER,
  };
}

export function formatClaimSummaryBlock(output: DisputePipelineOutput): string {
  const s = output.step5_summary;
  const carcLabel = s.carc_codes.length > 0 ? s.carc_codes.join(', ') : 'None detected';
  return [
    'CLAIM SUMMARY',
    '',
    `Claim ID: ${s.claim_id}`,
    `Denial reason: ${s.denial_reason} (CARC: ${carcLabel})`,
    `Appealable: ${s.appealable ? 'yes' : 'no'}`,
    `Deadline: ${s.deadline}`,
    `Recommended action: ${s.recommended_action}`,
    `Letter drafted: ${s.letter_drafted ? 'yes' : 'no'}`,
    '',
    output.disclaimer,
  ].join('\n');
}
