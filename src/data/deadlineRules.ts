import type { DeadlineRulesDataset, StateDeadlineRule } from '../dispute/types';

const VERIFIED_DATE = '2026-12-18';
const BASELINE_NOTE =
  'Uses federal ACA floor (180d internal / 120d external) as default baseline. Verify exact statute and plan type (ERISA self-funded vs. fully insured) with state DOI.';

function makeBaseline(
  state_code: string,
  state_name: string,
  regulator: string,
  overrides: Partial<StateDeadlineRule> = {},
): StateDeadlineRule {
  return {
    state_code,
    state_name,
    internal_review_days: 180,
    external_review_days: 120,
    state_board_days: 120,
    expedited_review_hours: 72,
    regulator,
    plan_scope_note: 'Fully insured plans; self-funded ERISA plans follow federal rules.',
    verification_status: 'federal_baseline_verify_doi',
    last_verified: VERIFIED_DATE,
    notes: BASELINE_NOTE,
    ...overrides,
  };
}

export const DEADLINE_RULES: DeadlineRulesDataset = {
  schema_version: '2.0.0',
  last_updated: VERIFIED_DATE,
  default_federal: {
    internal_review_days: 180,
    external_review_days: 120,
    state_board_days: 120,
    expedited_review_hours: 72,
    authority: 'ACA / 45 CFR § 147.136 (180d internal review, 4 months / ~120d federal external review)',
  },
  states: {
    AL: makeBaseline('AL', 'Alabama', 'Alabama Department of Insurance'),
    AK: makeBaseline('AK', 'Alaska', 'Alaska Division of Insurance'),
    AZ: makeBaseline('AZ', 'Arizona', 'Arizona Dept. of Insurance and Financial Institutions'),
    AR: makeBaseline('AR', 'Arkansas', 'Arkansas Insurance Department'),
    CA: makeBaseline('CA', 'California', 'CA DMHC / California Dept. of Insurance', {
      internal_review_days: 180,
      external_review_days: 180,
      state_board_days: 180,
      verification_status: 'verified_reference',
      notes: 'California Independent Medical Review (IMR) allows up to 6 months (180 days) after a final adverse determination or unresolved 30-day internal appeal.',
    }),
    CO: makeBaseline('CO', 'Colorado', 'Colorado Division of Insurance'),
    CT: makeBaseline('CT', 'Connecticut', 'Connecticut Insurance Department'),
    DE: makeBaseline('DE', 'Delaware', 'Delaware Department of Insurance'),
    DC: makeBaseline('DC', 'District of Columbia', 'DC Dept. of Insurance, Securities and Banking'),
    FL: makeBaseline('FL', 'Florida', 'Florida Office of Insurance Regulation', {
      internal_review_days: 180,
      external_review_days: 60,
      state_board_days: 60,
      verification_status: 'verified_reference',
      notes: 'Conservative 60-day external review window flagged for state-linked pathways; ACA-compliant plans may qualify for up to the 4-month (~120-day) federal floor.',
    }),
    GA: makeBaseline('GA', 'Georgia', 'Georgia Office of Commissioner of Insurance'),
    HI: makeBaseline('HI', 'Hawaii', 'Hawaii Insurance Division'),
    ID: makeBaseline('ID', 'Idaho', 'Idaho Department of Insurance'),
    IL: makeBaseline('IL', 'Illinois', 'Illinois Department of Insurance', {
      internal_review_days: 180,
      external_review_days: 120,
      state_board_days: 120,
      verification_status: 'verified_reference',
      notes: 'Aligns with the 4-month (~120-day) external review window from receipt of final internal adverse determination.',
    }),
    IN: makeBaseline('IN', 'Indiana', 'Indiana Department of Insurance'),
    IA: makeBaseline('IA', 'Iowa', 'Iowa Insurance Division'),
    KS: makeBaseline('KS', 'Kansas', 'Kansas Insurance Department'),
    KY: makeBaseline('KY', 'Kentucky', 'Kentucky Department of Insurance'),
    LA: makeBaseline('LA', 'Louisiana', 'Louisiana Department of Insurance'),
    ME: makeBaseline('ME', 'Maine', 'Maine Bureau of Insurance'),
    MD: makeBaseline('MD', 'Maryland', 'Maryland Insurance Administration'),
    MA: makeBaseline('MA', 'Massachusetts', 'MA Division of Insurance / Office of Patient Protection'),
    MI: makeBaseline('MI', 'Michigan', 'Michigan Dept. of Insurance and Financial Services'),
    MN: makeBaseline('MN', 'Minnesota', 'Minnesota Dept. of Commerce / Dept. of Health'),
    MS: makeBaseline('MS', 'Mississippi', 'Mississippi Insurance Department'),
    MO: makeBaseline('MO', 'Missouri', 'Missouri Dept. of Commerce and Insurance'),
    MT: makeBaseline('MT', 'Montana', 'Montana Commissioner of Securities and Insurance'),
    NE: makeBaseline('NE', 'Nebraska', 'Nebraska Department of Insurance'),
    NV: makeBaseline('NV', 'Nevada', 'Nevada Division of Insurance'),
    NH: makeBaseline('NH', 'New Hampshire', 'New Hampshire Insurance Department'),
    NJ: makeBaseline('NJ', 'New Jersey', 'NJ Dept. of Banking and Insurance'),
    NM: makeBaseline('NM', 'New Mexico', 'New Mexico Office of Superintendent of Insurance'),
    NY: makeBaseline('NY', 'New York', 'NY Department of Financial Services (DFS)', {
      internal_review_days: 180,
      external_review_days: 120,
      state_board_days: 120,
      verification_status: 'verified_reference',
      notes: 'New York External Appeal grants 4 months (~120 days) from the date of the final adverse determination to file with NY DFS.',
    }),
    NC: makeBaseline('NC', 'North Carolina', 'North Carolina Department of Insurance'),
    ND: makeBaseline('ND', 'North Dakota', 'North Dakota Insurance Department'),
    OH: makeBaseline('OH', 'Ohio', 'Ohio Department of Insurance'),
    OK: makeBaseline('OK', 'Oklahoma', 'Oklahoma Insurance Department'),
    OR: makeBaseline('OR', 'Oregon', 'Oregon Division of Financial Regulation'),
    PA: makeBaseline('PA', 'Pennsylvania', 'Pennsylvania Insurance Department'),
    RI: makeBaseline('RI', 'Rhode Island', 'RI Dept. of Business Regulation — Insurance Division'),
    SC: makeBaseline('SC', 'South Carolina', 'South Carolina Department of Insurance'),
    SD: makeBaseline('SD', 'South Dakota', 'South Dakota Division of Insurance'),
    TN: makeBaseline('TN', 'Tennessee', 'Tennessee Dept. of Commerce and Insurance'),
    TX: makeBaseline('TX', 'Texas', 'Texas Department of Insurance (TDI)', {
      internal_review_days: 180,
      external_review_days: 120,
      state_board_days: 120,
      verification_status: 'verified_reference',
      notes: 'Texas Independent Review Organization (IRO) pathway aligns closely with the 4-month (~120-day) federal window; verify notice deadlines printed on the final denial.',
    }),
    UT: makeBaseline('UT', 'Utah', 'Utah Insurance Department'),
    VT: makeBaseline('VT', 'Vermont', 'Vermont Dept. of Financial Regulation'),
    VA: makeBaseline('VA', 'Virginia', 'Virginia State Corporation Commission — Bureau of Insurance'),
    WA: makeBaseline('WA', 'Washington', 'WA Office of the Insurance Commissioner'),
    WV: makeBaseline('WV', 'West Virginia', 'West Virginia Offices of the Insurance Commissioner'),
    WI: makeBaseline('WI', 'Wisconsin', 'Wisconsin Office of the Commissioner of Insurance'),
    WY: makeBaseline('WY', 'Wyoming', 'Wyoming Insurance Department'),
  },
  notes:
    'Informational reference only — always verify exact deadlines printed on your adverse determination letter and against current state DOI regulations and plan type (self-funded ERISA plans follow federal rules rather than state mandates).',
};

export const STATE_CODES_SORTED = Object.keys(DEADLINE_RULES.states).sort((a, b) =>
  DEADLINE_RULES.states[a].state_name.localeCompare(DEADLINE_RULES.states[b].state_name),
);
