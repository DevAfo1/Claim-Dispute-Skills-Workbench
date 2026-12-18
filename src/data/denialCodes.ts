import type { CarcCodeEntry, RarcCodeEntry } from '../dispute/types';

export const CARC_CODES: Record<string, CarcCodeEntry> = {
  'CO-197': {
    category: 'authorization',
    plain_english: 'Precertification/authorization/notification absent.',
    appealable: true,
    default_strategy:
      'Request retroactive authorization and submit clinical notes documenting urgent or guideline-aligned medical necessity alongside proof of any attempted prior auth contact.',
    evidence_needed: [
      'Clinical progress notes justifying the service',
      'Prior authorization request log or confirmation reference',
      'Ordering provider attestation letter',
    ],
  },
  'CO-16': {
    category: 'coding_error',
    plain_english: 'Claim lacks information needed to adjudicate.',
    appealable: true,
    default_strategy:
      'Identify the missing claim data or companion remark code (RARC), submit a corrected claim or supplemental documentation packet, and request reprocessing.',
    evidence_needed: [
      'Corrected CMS-1500 or UB-04 claim form',
      'Supporting operative/chart notes referenced by the RARC code',
      'Itemized billing ledger',
    ],
  },
  'CO-50': {
    category: 'medical_necessity',
    plain_english: 'Not deemed medically necessary.',
    appealable: true,
    default_strategy:
      'Submit a peer-to-peer review request and written appeal linking the patient history directly to the payer medical policy criteria and peer-reviewed clinical guidelines.',
    evidence_needed: [
      'Letter of medical necessity from treating provider',
      'Relevant diagnostic imaging or lab reports',
      'Published clinical practice guidelines or payer policy citations',
      'Documentation of prior failed conservative treatments',
    ],
  },
  'CO-29': {
    category: 'timely_filing',
    plain_english: 'Claim filed after the filing deadline.',
    appealable: true,
    default_strategy:
      'Provide electronic clearinghouse acceptance receipts, prior claim submission logs, or proof of good-cause delay (such as incorrect insurance details or secondary payer processing).',
    evidence_needed: [
      'Electronic claim submission acceptance report (277CA / clearinghouse log)',
      'Proof of timely original filing or prior payer EOB',
      'Written explanation of good-cause delay, if applicable',
    ],
  },
  'CO-22': {
    category: 'coordination_of_benefits',
    plain_english: 'This care may be covered by another payer.',
    appealable: true,
    default_strategy:
      'Confirm primary and secondary insurance order of benefits, attach the primary payer determination or proof of no other active coverage, and request adjudication.',
    evidence_needed: [
      'Updated Coordination of Benefits (COB) questionnaire',
      'Primary payer EOB (if another policy is active)',
      'Written attestation of single active coverage (if applicable)',
    ],
  },
  'CO-97': {
    category: 'bundling',
    plain_english: 'Service included in another service already paid.',
    appealable: true,
    default_strategy:
      'Review NCCI bundling edits and verify whether the procedure was distinct and separately identifiable; if supported by documentation, submit a corrected claim with an appropriate modifier (e.g., 59 or XS).',
    evidence_needed: [
      'Procedure or operative note showing distinct anatomical site or encounter',
      'Corrected claim with applicable modifier documentation',
      'Relevant CPT/NCCI coding rationale',
    ],
  },
  'PR-204': {
    category: 'eligibility',
    plain_english: "Service not covered under the patient's plan.",
    appealable: false,
    default_strategy:
      'Verify whether the plan Summary Plan Description (SPD) actually excludes this service or if it was misclassified under an incorrect CPT/ICD-10 code; otherwise pursue non-appeal options.',
    evidence_needed: [
      'Plan Summary Plan Description (SPD) or Evidence of Coverage (EOC)',
      'Provider coding audit confirming billed CPT/ICD-10 accuracy',
      'Written exclusion citation from payer',
    ],
  },
  'CO-4': {
    category: 'coding_error',
    plain_english: 'Procedure code is inconsistent with the modifier used or a required modifier is missing.',
    appealable: true,
    default_strategy:
      'Audit modifier usage against CPT guidelines and submit a corrected claim with the appropriate modifier and supporting documentation.',
    evidence_needed: ['Corrected claim with verified modifier', 'Clinical chart excerpt confirming procedure details'],
  },
  'CO-11': {
    category: 'coding_error',
    plain_english: 'The diagnosis is inconsistent with the procedure.',
    appealable: true,
    default_strategy:
      'Cross-check ICD-10-CM diagnosis codes against medical documentation and resubmit with an accurate supporting diagnosis code.',
    evidence_needed: ['Treating clinician coding verification', 'Corrected claim with updated ICD-10 code'],
  },
  'CO-18': {
    category: 'coding_error',
    plain_english: 'Exact duplicate claim or service.',
    appealable: true,
    default_strategy:
      'Confirm whether two distinct services occurred on the same date; if distinct, submit medical records proving separate encounters with modifier 76/77/59 as appropriate.',
    evidence_needed: ['Comparison of both claim numbers', 'Timestamped clinical records showing distinct encounters'],
  },
  'CO-45': {
    category: 'other',
    plain_english: 'Charge exceeds fee schedule or maximum allowable/contracted amount.',
    appealable: false,
    default_strategy:
      'Verify in-network contract fee schedule accuracy; in-network contractual write-offs generally cannot be balance-billed to the patient.',
    evidence_needed: ['Provider payer contract fee schedule excerpt', 'Original EOB allowance breakdown'],
  },
  'CO-109': {
    category: 'coordination_of_benefits',
    plain_english: 'Claim or service not covered by this payer; must be sent to the correct payer.',
    appealable: true,
    default_strategy:
      'Verify the patient active coverage on the date of service, confirm payer routing ID, and resubmit to the responsible payer with proof of eligibility.',
    evidence_needed: ['Date-of-service eligibility verification printout', 'Insurance ID card front and back'],
  },
  'PR-96': {
    category: 'eligibility',
    plain_english: 'Non-covered charge(s).',
    appealable: true,
    default_strategy:
      'Request the specific plan exclusion clause in writing and review whether a medical necessity exception or coding correction applies.',
    evidence_needed: ['Evidence of Coverage exclusion section', 'Provider explanation of billed service code'],
  },
  'OA-23': {
    category: 'coordination_of_benefits',
    plain_english: 'The impact of prior payer(s) adjudication including payments and/or adjustments.',
    appealable: true,
    default_strategy:
      'Reconcile primary payer paid and adjustment amounts against secondary payer calculation and request recalculation if secondary liability was underpaid.',
    evidence_needed: ['Primary payer EOB', 'Secondary plan COB benefit calculation summary'],
  },
};

export const RARC_CODES: Record<string, RarcCodeEntry> = {
  N130: {
    plain_english: 'Consult plan benefit documents/guidelines for information about restrictions for this service.',
    action_hint: 'Attach the specific benefit provision or medical policy excerpt covering this service.',
  },
  N386: {
    plain_english: 'This decision was based on a National Coverage Determination (NCD) or Local Coverage Determination (LCD).',
    action_hint: 'Map clinical chart findings line-by-line to the referenced LCD/NCD criteria.',
  },
  M127: {
    plain_english: 'Missing patient medical record for this service.',
    action_hint: 'Include complete signed encounter notes, diagnostic reports, and orders.',
  },
  MA130: {
    plain_english: 'Your claim contains incomplete and/or invalid information, and no appeal rights are afforded; submit a new claim.',
    action_hint: 'Resubmit as a corrected claim rather than relying solely on a formal medical appeal.',
  },
  N30: {
    plain_english: 'Patient ineligible for this service.',
    action_hint: 'Confirm coverage effective and termination dates plus plan benefit rider.',
  },
  N115: {
    plain_english: 'This decision was based on a Local Coverage Determination (LCD).',
    action_hint: 'Address the LCD criteria directly with supporting clinical documentation.',
  },
  M15: {
    plain_english: 'Separately billed services/tests have been bundled as they are considered components of the same procedure.',
    action_hint: 'Provide documentation demonstrating why the service was separately identifiable.',
  },
  N290: {
    plain_english: 'Missing/incomplete/invalid rendering provider primary identifier.',
    action_hint: 'Verify and resubmit with the active rendering provider NPI.',
  },
  N479: {
    plain_english: 'Missing Explanation of Benefits (Coordination of Benefits or Medicare Secondary Payer) from other payer.',
    action_hint: 'Attach the primary insurer EOB showing adjudication details.',
  },
};
