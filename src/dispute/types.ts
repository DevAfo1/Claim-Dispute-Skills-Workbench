export type DenialCategory =
  | 'medical_necessity'
  | 'coding_error'
  | 'eligibility'
  | 'authorization'
  | 'timely_filing'
  | 'coordination_of_benefits'
  | 'bundling'
  | 'other';

export type AppealLevel = 'internal_review' | 'external_review' | 'state_board';

export type VerificationStatus = 'verified_reference' | 'federal_baseline_verify_doi';

export interface EobLineItem {
  cpt_hcpcs: string | null;
  description: string | null;
  billed: number | null;
  allowed: number | null;
  paid: number | null;
  patient_resp: number | null;
  carc_codes: string[];
  rarc_codes: string[];
  denial_flag: boolean;
}

export interface EobDocument {
  claim_id: string | null;
  payer: string | null;
  patient: string | null;
  date_of_service: string | null;
  denial_date: string | null;
  provider: string | null;
  billed_amount: number | null;
  allowed_amount: number | null;
  paid_amount: number | null;
  patient_responsibility: number | null;
  line_items: EobLineItem[];
  denial_summary: string | null;
  confidence: number;
  needs_review: boolean;
  missing_fields: string[];
}

export interface CarcCodeEntry {
  category: DenialCategory;
  plain_english: string;
  appealable: boolean;
  default_strategy: string;
  evidence_needed: string[];
}

export interface RarcCodeEntry {
  plain_english: string;
  action_hint: string;
}

export interface DenialClassification {
  primary_reason: DenialCategory;
  carc_codes: string[];
  rarc_codes: string[];
  plain_english: string;
  appealable: boolean;
  appeal_strategy: string;
  non_appeal_alternatives: string[];
  evidence_needed: string[];
  unknown_codes: string[];
  needs_confirmation: boolean;
  confidence: number;
}

export interface StateDeadlineRule {
  state_code: string;
  state_name: string;
  internal_review_days: number;
  external_review_days: number;
  state_board_days: number;
  expedited_review_hours: number;
  regulator: string;
  plan_scope_note: string;
  verification_status: VerificationStatus;
  last_verified: string;
  notes: string;
}

export interface DeadlineRulesDataset {
  schema_version: string;
  last_updated: string;
  default_federal: {
    internal_review_days: number;
    external_review_days: number;
    state_board_days: number;
    expedited_review_hours: number;
    authority: string;
  };
  states: Record<string, StateDeadlineRule>;
  notes: string;
}

export interface DeadlineResult {
  denial_date: string | null;
  reference_date: string;
  state: string;
  state_name: string;
  payer_name: string | null;
  appeal_level: AppealLevel;
  window_days: number;
  deadline_date: string | null;
  days_remaining: number | null;
  urgent: boolean;
  expired: boolean;
  source: 'state_rule' | 'payer_policy' | 'default_federal';
  verification_status: VerificationStatus;
  last_verified: string;
  regulator: string;
  notes: string;
}

export interface ClaimSummary {
  claim_id: string;
  denial_reason: string;
  carc_codes: string[];
  appealable: boolean;
  deadline: string;
  days_remaining: number | null;
  recommended_action: string;
  letter_drafted: boolean;
}

export interface DisputePipelineInput {
  eob_text: string;
  payer_name?: string;
  claim_id?: string;
  patient_name?: string;
  provider_name?: string;
  state?: string;
  appeal_level?: AppealLevel;
  denial_date_override?: string;
  reference_date?: string;
  additional_evidence?: string[];
}

export interface DisputePipelineOutput {
  step1_eob: EobDocument;
  step2_classification: DenialClassification;
  step3_deadline: DeadlineResult;
  step4_letter_markdown: string;
  step5_summary: ClaimSummary;
  flags: {
    low_confidence: boolean;
    needs_review: boolean;
    urgent_deadline: boolean;
    expired_deadline: boolean;
    non_appealable: boolean;
  };
  disclaimer: string;
}

export interface EobFixture {
  id: string;
  label: string;
  short_code: string;
  description: string;
  payer: string;
  state: string;
  appeal_level: AppealLevel;
  patient_name: string;
  provider_name: string;
  eob_text: string;
  expected: {
    claim_id: string;
    primary_reason: DenialCategory;
    carc_codes: string[];
    appealable: boolean;
    needs_review: boolean;
  };
}

export interface TestCaseResult {
  id: string;
  suite: 'eob-reader' | 'denial-classifier' | 'deadline-tracker' | 'appeal-letter' | 'pipeline';
  name: string;
  passed: boolean;
  duration_ms: number;
  expected_summary: string;
  actual_summary: string;
  error?: string;
}

export interface HarnessRunResult {
  total: number;
  passed: number;
  failed: number;
  duration_ms: number;
  ran_at: string;
  results: TestCaseResult[];
}
