import type { EobFixture } from '../dispute/types';

export const EOB_FIXTURES: EobFixture[] = [
  {
    id: 'fixture-co197-mri',
    label: 'Prior Auth Denial — Lumbar MRI',
    short_code: 'CO-197',
    description: 'Outpatient MRI denied for absent precertification with remark code N130.',
    payer: 'BlueShield Regional Health',
    state: 'CA',
    appeal_level: 'internal_review',
    patient_name: 'Jordan Avery',
    provider_name: 'Bayview Diagnostic Imaging',
    eob_text: `EXPLANATION OF BENEFITS (ANONYMIZED FIXTURE)
Payer: BlueShield Regional Health
Claim ID: CLM-2026-88412
Patient: Jordan Avery
Provider: Bayview Diagnostic Imaging
Date of Service: 2026-10-14
Denial Date: 2026-11-04
Billed Amount: $2,450.00
Allowed Amount: $0.00
Paid Amount: $0.00
Patient Responsibility: $2,450.00

LINE ITEMS
CPT: 72148 | MRI Lumbar Spine without Contrast | Billed: $2,450.00 | Allowed: $0.00 | Paid: $0.00 | Patient Resp: $2,450.00 | Codes: CO-197, N130

Denial Summary: Precertification/authorization/notification absent. Consult plan benefit documents for restrictions.`,
    expected: {
      claim_id: 'CLM-2026-88412',
      primary_reason: 'authorization',
      carc_codes: ['CO-197'],
      appealable: true,
      needs_review: false,
    },
  },
  {
    id: 'fixture-co50-pt',
    label: 'Medical Necessity — Physical Therapy',
    short_code: 'CO-50',
    description: 'Post-operative therapy sessions denied under CO-50 and N386 medical policy criteria.',
    payer: 'MetroCare Commercial PPO',
    state: 'NY',
    appeal_level: 'external_review',
    patient_name: 'Morgan Ellis',
    provider_name: 'Hudson Rehabilitation Center',
    eob_text: `EXPLANATION OF BENEFITS (ANONYMIZED FIXTURE)
Payer: MetroCare Commercial PPO
Claim ID: CLM-2026-55209
Patient: Morgan Ellis
Provider: Hudson Rehabilitation Center
Date of Service: 2026-08-10
Denial Date: 2026-08-29
Billed Amount: $1,280.00
Allowed Amount: $0.00
Paid Amount: $0.00
Patient Responsibility: $1,280.00

LINE ITEMS
CPT: 97110 | Therapeutic Exercise (8 units) | Billed: $860.00 | Allowed: $0.00 | Paid: $0.00 | Patient Resp: $860.00 | Codes: CO-50, N386
CPT: 97140 | Manual Therapy (4 units) | Billed: $420.00 | Allowed: $0.00 | Paid: $0.00 | Patient Resp: $420.00 | Codes: CO-50

Denial Summary: Additional visits not deemed medically necessary under clinical guidelines.`,
    expected: {
      claim_id: 'CLM-2026-55209',
      primary_reason: 'medical_necessity',
      carc_codes: ['CO-50'],
      appealable: true,
      needs_review: false,
    },
  },
  {
    id: 'fixture-co29-er',
    label: 'Timely Filing — Urgent Care Visit',
    short_code: 'CO-29',
    description: 'Claim rejected for late filing; demonstrates approaching deadline alert (urgent flag).',
    payer: 'LoneStar Choice Health',
    state: 'TX',
    appeal_level: 'internal_review',
    patient_name: 'Taylor Brooks',
    provider_name: 'Central Urgent Medical Group',
    eob_text: `EXPLANATION OF BENEFITS (ANONYMIZED FIXTURE)
Payer: LoneStar Choice Health
Claim ID: CLM-2026-31940
Patient: Taylor Brooks
Provider: Central Urgent Medical Group
Date of Service: 2026-03-15
Denial Date: 2026-06-30
Billed Amount: $640.00
Allowed Amount: $0.00
Paid Amount: $0.00
Patient Responsibility: $640.00

LINE ITEMS
CPT: 99283 | Emergency Dept Visit Level 3 | Billed: $640.00 | Allowed: $0.00 | Paid: $0.00 | Patient Resp: $640.00 | Codes: CO-29

Denial Summary: Claim filed after the contractual filing deadline.`,
    expected: {
      claim_id: 'CLM-2026-31940',
      primary_reason: 'timely_filing',
      carc_codes: ['CO-29'],
      appealable: true,
      needs_review: false,
    },
  },
  {
    id: 'fixture-pr204-exclusion',
    label: 'Plan Exclusion — Non-Covered Service',
    short_code: 'PR-204',
    description: 'Non-appealable exclusion verifying non-appeal alternatives and disclaimer guidance.',
    payer: 'Sunshine Advantage Plan',
    state: 'FL',
    appeal_level: 'external_review',
    patient_name: 'Casey Rivera',
    provider_name: 'Coastal Wellness Clinic',
    eob_text: `EXPLANATION OF BENEFITS (ANONYMIZED FIXTURE)
Payer: Sunshine Advantage Plan
Claim ID: CLM-2026-77103
Patient: Casey Rivera
Provider: Coastal Wellness Clinic
Date of Service: 2026-10-02
Denial Date: 2026-11-12
Billed Amount: $495.00
Allowed Amount: $0.00
Paid Amount: $0.00
Patient Responsibility: $495.00

LINE ITEMS
CPT: 97810 | Acupuncture Initial 15 min | Billed: $495.00 | Allowed: $0.00 | Paid: $0.00 | Patient Resp: $495.00 | Codes: PR-204, N30

Denial Summary: Service not covered under the patient plan benefits.`,
    expected: {
      claim_id: 'CLM-2026-77103',
      primary_reason: 'eligibility',
      carc_codes: ['PR-204'],
      appealable: false,
      needs_review: false,
    },
  },
  {
    id: 'fixture-co16-missing',
    label: 'Incomplete Claim — Missing Records',
    short_code: 'CO-16',
    description: 'Partial OCR fixture missing allowed amount & patient name to verify needs_review flag.',
    payer: 'Great Lakes Health Plan',
    state: 'IL',
    appeal_level: 'internal_review',
    patient_name: 'Alex Morgan',
    provider_name: 'Lakeside Surgical Associates',
    eob_text: `Payer: Great Lakes Health Plan
Claim ID: CLM-2026-90455
Date of Service: 2026-11-01
Denial Date: 2026-11-20
Billed Amount: $1,120.00
Paid Amount: $0.00
Patient Responsibility: $1,120.00
CPT: 29881 | Knee Arthroscopy | Billed: $1,120.00 | Paid: $0.00 | Codes: CO-16, M127
Denial Summary: Claim lacks operative record needed to adjudicate.`,
    expected: {
      claim_id: 'CLM-2026-90455',
      primary_reason: 'coding_error',
      carc_codes: ['CO-16'],
      appealable: true,
      needs_review: true,
    },
  },
];
