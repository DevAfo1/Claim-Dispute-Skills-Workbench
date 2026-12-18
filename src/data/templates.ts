import type { DenialCategory } from '../dispute/types';

export const APPEAL_TEMPLATES: Record<Exclude<DenialCategory, 'other'> | 'general', string> = {
  medical_necessity: `# Appeal Letter — Medical Necessity Denial

**Deadline:** [APPEAL_DEADLINE]
**Claim ID:** [CLAIM_ID]
**Date of Service:** [DOS]
**Appeal Level:** [APPEAL_LEVEL]

To: [PAYER_APPEALS_DEPARTMENT]

Re: Formal Appeal of Claim [CLAIM_ID] — Denied Under [CARC_CODES]

Dear Appeals Review Committee,

I am writing to formally appeal the adverse benefit determination on claim [CLAIM_ID] for [SERVICE], rendered by [PROVIDER_NAME] on [DOS]. The claim was denied on [DENIAL_DATE] citing [CARC_CODES][RARC_CLAUSE] — "[PLAIN_ENGLISH]".

**Facts**
- Patient: [PATIENT_NAME]
- Provider: [PROVIDER_NAME]
- Claim ID: [CLAIM_ID]
- Date of Service: [DOS]
- Billed Amount: [BILLED_AMOUNT]
- Allowed Amount: [ALLOWED_AMOUNT]
- Paid Amount: [PAID_AMOUNT]
- Patient Responsibility: [PATIENT_RESP]

**Basis of Appeal**
[APPEAL_STRATEGY]

Clinical rationale to attach: [INSERT TREATING PROVIDER'S CLINICAL SUMMARY, DIAGNOSIS SEVERITY, AND PRIOR CONSERVATIVE TREATMENT DETAILS]

**Supporting Evidence**
[EVIDENCE_LIST]

**Requested Action**
Please review the enclosed clinical documentation, overturn the denial on claim [CLAIM_ID], and reprocess payment in the amount of [DISPUTED_AMOUNT] within the timeframe required under [REGULATOR] and plan regulations. Please send a written determination detailing the clinical credentials of the reviewer and the specific policy criteria relied upon.

Sincerely,

[PATIENT_NAME]
[INSERT CONTACT PHONE / EMAIL / MAILING ADDRESS]
[INSERT DATE]`,

  authorization: `# Appeal Letter — Prior Authorization Denial

**Deadline:** [APPEAL_DEADLINE]
**Claim ID:** [CLAIM_ID]
**Date of Service:** [DOS]
**Appeal Level:** [APPEAL_LEVEL]

To: [PAYER_APPEALS_DEPARTMENT]

Re: Retroactive Authorization & Appeal of Claim [CLAIM_ID] — [CARC_CODES]

Dear Appeals Review Committee,

I am submitting this formal appeal regarding claim [CLAIM_ID] for [SERVICE] provided by [PROVIDER_NAME] on [DOS]. On [DENIAL_DATE], the claim was denied citing [CARC_CODES][RARC_CLAUSE] — "[PLAIN_ENGLISH]".

**Facts**
- Patient: [PATIENT_NAME]
- Provider: [PROVIDER_NAME]
- Claim ID: [CLAIM_ID]
- Date of Service: [DOS]
- Billed Amount: [BILLED_AMOUNT]
- Allowed Amount: [ALLOWED_AMOUNT]
- Paid Amount: [PAID_AMOUNT]
- Patient Responsibility: [PATIENT_RESP]

**Basis of Appeal**
[APPEAL_STRATEGY]

Authorization context: [INSERT PRIOR AUTH REFERENCE NUMBER, CALL LOG TIMESTAMP, OR REASON URGENT CARE PREVENTED ADVANCE AUTHORIZATION]

**Supporting Evidence**
[EVIDENCE_LIST]

**Requested Action**
Please grant retroactive authorization where clinically appropriate, reprocess claim [CLAIM_ID], and issue payment of [DISPUTED_AMOUNT] in accordance with [REGULATOR] rules.

Sincerely,

[PATIENT_NAME]
[INSERT CONTACT PHONE / EMAIL / MAILING ADDRESS]
[INSERT DATE]`,

  coding_error: `# Appeal Letter — Coding / Missing Information Denial

**Deadline:** [APPEAL_DEADLINE]
**Claim ID:** [CLAIM_ID]
**Date of Service:** [DOS]
**Appeal Level:** [APPEAL_LEVEL]

To: [PAYER_APPEALS_DEPARTMENT]

Re: Corrected Claim & Reprocessing Request for Claim [CLAIM_ID] — [CARC_CODES]

Dear Claims Review Department,

I am writing regarding claim [CLAIM_ID] for [SERVICE] delivered by [PROVIDER_NAME] on [DOS]. The claim was denied on [DENIAL_DATE] citing [CARC_CODES][RARC_CLAUSE] — "[PLAIN_ENGLISH]".

**Facts**
- Patient: [PATIENT_NAME]
- Provider: [PROVIDER_NAME]
- Claim ID: [CLAIM_ID]
- Date of Service: [DOS]
- Billed Amount: [BILLED_AMOUNT]
- Allowed Amount: [ALLOWED_AMOUNT]
- Paid Amount: [PAID_AMOUNT]
- Patient Responsibility: [PATIENT_RESP]

**Corrective Action & Argument**
[APPEAL_STRATEGY]

Correction notes: [INSERT UPDATED CPT/ICD-10 CODE, MODIFIER, OR MISSING RECORD IDENTIFIER]

**Supporting Evidence**
[EVIDENCE_LIST]

**Requested Action**
Please accept the supplemental documentation / corrected claim details, reopen claim [CLAIM_ID], and issue reprocessing consistent with [REGULATOR] standards.

Sincerely,

[PATIENT_NAME]
[INSERT CONTACT PHONE / EMAIL / MAILING ADDRESS]
[INSERT DATE]`,

  timely_filing: `# Appeal Letter — Timely Filing Denial

**Deadline:** [APPEAL_DEADLINE]
**Claim ID:** [CLAIM_ID]
**Date of Service:** [DOS]
**Appeal Level:** [APPEAL_LEVEL]

To: [PAYER_APPEALS_DEPARTMENT]

Re: Timely Filing Appeal for Claim [CLAIM_ID] — [CARC_CODES]

Dear Appeals Review Committee,

I am appealing the timely filing denial on claim [CLAIM_ID] for [SERVICE] provided by [PROVIDER_NAME] on [DOS]. The denial dated [DENIAL_DATE] cites [CARC_CODES][RARC_CLAUSE] — "[PLAIN_ENGLISH]".

**Facts**
- Patient: [PATIENT_NAME]
- Provider: [PROVIDER_NAME]
- Claim ID: [CLAIM_ID]
- Date of Service: [DOS]
- Billed Amount: [BILLED_AMOUNT]
- Allowed Amount: [ALLOWED_AMOUNT]
- Paid Amount: [PAID_AMOUNT]
- Patient Responsibility: [PATIENT_RESP]

**Basis of Appeal**
[APPEAL_STRATEGY]

Submission timeline: [INSERT ORIGINAL SUBMISSION DATE, CLEARINGHOUSE TRACKING ID, OR GOOD-CAUSE DELAY EXPLANATION]

**Supporting Evidence**
[EVIDENCE_LIST]

**Requested Action**
Please review the attached proof of timely submission or good cause, waive the timely filing denial for claim [CLAIM_ID], and adjudicate the claim under the plan terms and [REGULATOR] rules.

Sincerely,

[PATIENT_NAME]
[INSERT CONTACT PHONE / EMAIL / MAILING ADDRESS]
[INSERT DATE]`,

  coordination_of_benefits: `# Appeal Letter — Coordination of Benefits (COB) Dispute

**Deadline:** [APPEAL_DEADLINE]
**Claim ID:** [CLAIM_ID]
**Date of Service:** [DOS]
**Appeal Level:** [APPEAL_LEVEL]

To: [PAYER_APPEALS_DEPARTMENT]

Re: Coordination of Benefits Review for Claim [CLAIM_ID] — [CARC_CODES]

Dear Claims & COB Department,

I am writing to resolve the Coordination of Benefits denial on claim [CLAIM_ID] for [SERVICE] performed by [PROVIDER_NAME] on [DOS]. On [DENIAL_DATE], the claim was denied citing [CARC_CODES][RARC_CLAUSE] — "[PLAIN_ENGLISH]".

**Facts**
- Patient: [PATIENT_NAME]
- Provider: [PROVIDER_NAME]
- Claim ID: [CLAIM_ID]
- Date of Service: [DOS]
- Billed Amount: [BILLED_AMOUNT]
- Allowed Amount: [ALLOWED_AMOUNT]
- Paid Amount: [PAID_AMOUNT]
- Patient Responsibility: [PATIENT_RESP]

**Coverage Order Clarification**
[APPEAL_STRATEGY]

Coverage verification details: [INSERT PRIMARY POLICY ID / GROUP NUMBER OR ATTESTATION THAT NO OTHER ACTIVE COVERAGE EXISTS]

**Supporting Evidence**
[EVIDENCE_LIST]

**Requested Action**
Please update the Coordination of Benefits record for [PATIENT_NAME] and reprocess claim [CLAIM_ID] accordingly.

Sincerely,

[PATIENT_NAME]
[INSERT CONTACT PHONE / EMAIL / MAILING ADDRESS]
[INSERT DATE]`,

  bundling: `# Appeal Letter — Unbundling / Inclusive Service Dispute

**Deadline:** [APPEAL_DEADLINE]
**Claim ID:** [CLAIM_ID]
**Date of Service:** [DOS]
**Appeal Level:** [APPEAL_LEVEL]

To: [PAYER_APPEALS_DEPARTMENT]

Re: Distinct Service Review for Claim [CLAIM_ID] — [CARC_CODES]

Dear Appeals Review Committee,

I am appealing the bundling denial on claim [CLAIM_ID] for [SERVICE] rendered by [PROVIDER_NAME] on [DOS]. The denial dated [DENIAL_DATE] cites [CARC_CODES][RARC_CLAUSE] — "[PLAIN_ENGLISH]".

**Facts**
- Patient: [PATIENT_NAME]
- Provider: [PROVIDER_NAME]
- Claim ID: [CLAIM_ID]
- Date of Service: [DOS]
- Billed Amount: [BILLED_AMOUNT]
- Allowed Amount: [ALLOWED_AMOUNT]
- Paid Amount: [PAID_AMOUNT]
- Patient Responsibility: [PATIENT_RESP]

**Basis of Appeal**
[APPEAL_STRATEGY]

Procedural distinction: [INSERT DOCUMENTATION EXPLAINING SEPARATE SITE, SESSION, OR MODIFIER SUPPORT]

**Supporting Evidence**
[EVIDENCE_LIST]

**Requested Action**
Please review the attached operative/encounter notes and reprocess claim [CLAIM_ID] as a separately payable service.

Sincerely,

[PATIENT_NAME]
[INSERT CONTACT PHONE / EMAIL / MAILING ADDRESS]
[INSERT DATE]`,

  eligibility: `# Benefit Review & Clarification Request — Non-Covered / Eligibility Notice

**Deadline (if contesting benefit interpretation):** [APPEAL_DEADLINE]
**Claim ID:** [CLAIM_ID]
**Date of Service:** [DOS]
**Review Type:** Benefit Verification / Exception Review

To: [PAYER_APPEALS_DEPARTMENT]

Re: Written Benefit Verification Request for Claim [CLAIM_ID] — [CARC_CODES]

Dear Member Services & Appeals Department,

Claim [CLAIM_ID] for [SERVICE] provided by [PROVIDER_NAME] on [DOS] was denied on [DENIAL_DATE] citing [CARC_CODES][RARC_CLAUSE] — "[PLAIN_ENGLISH]".

**Facts**
- Patient: [PATIENT_NAME]
- Provider: [PROVIDER_NAME]
- Claim ID: [CLAIM_ID]
- Date of Service: [DOS]
- Billed Amount: [BILLED_AMOUNT]
- Allowed Amount: [ALLOWED_AMOUNT]
- Paid Amount: [PAID_AMOUNT]
- Patient Responsibility: [PATIENT_RESP]

**Requested Clarification**
Note: Standard plan exclusions may not qualify for a standard medical appeal. Please provide the exact page and clause of the Summary Plan Description (SPD) / Evidence of Coverage (EOC) supporting this exclusion, and confirm whether the service was billed under an accurate CPT/ICD-10 code.

Additional notes: [INSERT COVERAGE RIDER DETAILS, EMPLOYER HR CONFIRMATION, OR FINANCIAL ASSISTANCE REQUEST]

**Supporting Evidence**
[EVIDENCE_LIST]

Sincerely,

[PATIENT_NAME]
[INSERT CONTACT PHONE / EMAIL / MAILING ADDRESS]
[INSERT DATE]`,

  general: `# Appeal Letter — Insurance Claim Dispute

**Deadline:** [APPEAL_DEADLINE]
**Claim ID:** [CLAIM_ID]
**Date of Service:** [DOS]
**Appeal Level:** [APPEAL_LEVEL]

To: [PAYER_APPEALS_DEPARTMENT]

Re: Appeal of Claim [CLAIM_ID] — [CARC_CODES]

Dear Appeals Review Committee,

I am writing to formally appeal the denial of claim [CLAIM_ID] for [SERVICE] provided by [PROVIDER_NAME] on [DOS]. The claim was denied on [DENIAL_DATE] citing [CARC_CODES][RARC_CLAUSE] — "[PLAIN_ENGLISH]".

**Facts**
- Patient: [PATIENT_NAME]
- Provider: [PROVIDER_NAME]
- Claim ID: [CLAIM_ID]
- Date of Service: [DOS]
- Billed Amount: [BILLED_AMOUNT]
- Allowed Amount: [ALLOWED_AMOUNT]
- Paid Amount: [PAID_AMOUNT]
- Patient Responsibility: [PATIENT_RESP]

**Argument**
[APPEAL_STRATEGY]

Additional context: [INSERT FACTUAL SUMMARY AND RELEVANT PLAN POLICY PROVISIONS]

**Supporting Evidence**
[EVIDENCE_LIST]

**Requested Action**
Please reprocess claim [CLAIM_ID] and provide a written determination within the timeframe required by [REGULATOR] and applicable law.

Sincerely,

[PATIENT_NAME]
[INSERT CONTACT PHONE / EMAIL / MAILING ADDRESS]
[INSERT DATE]`,
};
