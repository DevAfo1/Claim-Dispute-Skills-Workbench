import type { EobDocument, EobLineItem } from './types';

function parseCurrency(value: string | undefined | null): number | null {
  if (!value) return null;
  const cleaned = value.replace(/[$,\s]/g, '');
  const num = Number.parseFloat(cleaned);
  return Number.isFinite(num) ? Number(num.toFixed(2)) : null;
}

function normalizeDate(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  const usMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (usMatch) {
    const [, m, d, y] = usMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return null;
}

function matchField(text: string, labels: string[]): string | null {
  for (const label of labels) {
    const re = new RegExp(`^\\s*${label}\\s*:\\s*(.+)$`, 'im');
    const match = text.match(re);
    if (match && match[1].trim()) {
      return match[1].trim();
    }
  }
  return null;
}

function extractCodes(text: string): { carc: string[]; rarc: string[] } {
  const carcSet = new Set<string>();
  const rarcSet = new Set<string>();

  const carcMatches = text.matchAll(/\b((?:CO|PR|OA|PI|CR)-\d{1,4})\b/gi);
  for (const m of carcMatches) {
    carcSet.add(m[1].toUpperCase());
  }

  const rarcMatches = text.matchAll(/\b((?:MA|M|N)\d{1,4})\b/gi);
  for (const m of rarcMatches) {
    const candidate = m[1].toUpperCase();
    // Avoid mistaking claim prefixes like "CLM" or tiny invalid labels
    if (/^(MA|M|N)\d{2,4}$/.test(candidate)) {
      rarcSet.add(candidate);
    }
  }

  return { carc: Array.from(carcSet), rarc: Array.from(rarcSet) };
}

function parseLineItems(text: string, fallbackBilled: number | null, fallbackPaid: number | null, fallbackResp: number | null): EobLineItem[] {
  const lines = text.split(/\r?\n/);
  const items: EobLineItem[] = [];

  for (const line of lines) {
    const hasCpt = /\b(?:CPT|HCPCS)\s*:\s*([A-Z0-9]{5})\b/i.test(line);
    if (!hasCpt) continue;

    const parts = line.split('|').map((p) => p.trim());
    const cptMatch = line.match(/\b(?:CPT|HCPCS)\s*:\s*([A-Z0-9]{5})\b/i);
    const cpt = cptMatch ? cptMatch[1].toUpperCase() : null;

    let description: string | null = null;
    if (parts.length >= 2 && !/^(Billed|Allowed|Paid|Patient|Codes)/i.test(parts[1])) {
      description = parts[1];
    }

    const billedMatch = line.match(/Billed\s*:\s*\$?([\d,]+\.?\d*)/i);
    const allowedMatch = line.match(/Allowed\s*:\s*\$?([\d,]+\.?\d*)/i);
    const paidMatch = line.match(/Paid\s*:\s*\$?([\d,]+\.?\d*)/i);
    const respMatch = line.match(/Patient\s*Resp(?:onsibility)?\s*:\s*\$?([\d,]+\.?\d*)/i);

    const { carc, rarc } = extractCodes(line);
    const billed = parseCurrency(billedMatch?.[1]);
    const paid = parseCurrency(paidMatch?.[1]);
    const denial_flag = carc.length > 0 || (billed !== null && billed > 0 && paid === 0);

    items.push({
      cpt_hcpcs: cpt,
      description,
      billed,
      allowed: parseCurrency(allowedMatch?.[1]),
      paid,
      patient_resp: parseCurrency(respMatch?.[1]),
      carc_codes: carc,
      rarc_codes: rarc,
      denial_flag,
    });
  }

  // Fallback synthetic line item if no structured CPT rows exist but codes appear in raw text
  if (items.length === 0) {
    const { carc, rarc } = extractCodes(text);
    if (carc.length > 0 || rarc.length > 0) {
      items.push({
        cpt_hcpcs: null,
        description: null,
        billed: fallbackBilled,
        allowed: null,
        paid: fallbackPaid,
        patient_resp: fallbackResp,
        carc_codes: carc,
        rarc_codes: rarc,
        denial_flag: true,
      });
    }
  }

  return items;
}

export function parseEobDocument(
  eobText: string,
  overrides?: {
    payer_name?: string;
    claim_id?: string;
    patient_name?: string;
    provider_name?: string;
    denial_date?: string;
  },
): EobDocument {
  const text = eobText || '';

  const payer = overrides?.payer_name?.trim() || matchField(text, ['Payer', 'Insurer', 'Health Plan', 'Plan Name']);
  const claim_id = overrides?.claim_id?.trim() || matchField(text, ['Claim ID', 'Claim Number', 'Claim #', 'Claim No']);
  const patient = overrides?.patient_name?.trim() || matchField(text, ['Patient', 'Member', 'Patient Name', 'Subscriber']);
  const provider = overrides?.provider_name?.trim() || matchField(text, ['Provider', 'Rendering Provider', 'Facility', 'Clinic']);

  const dosRaw = matchField(text, ['Date of Service', 'DOS', 'Service Date']);
  const denialDateRaw = overrides?.denial_date?.trim() || matchField(text, ['Denial Date', 'Adjudication Date', 'Notice Date', 'EOB Date']);

  const date_of_service = normalizeDate(dosRaw);
  const denial_date = normalizeDate(denialDateRaw);

  const billed_amount = parseCurrency(matchField(text, ['Billed Amount', 'Total Billed', 'Billed']));
  const allowed_amount = parseCurrency(matchField(text, ['Allowed Amount', 'Total Allowed', 'Allowed']));
  const paid_amount = parseCurrency(matchField(text, ['Paid Amount', 'Plan Paid', 'Amount Paid', 'Paid']));
  const patient_responsibility = parseCurrency(
    matchField(text, ['Patient Responsibility', 'Your Responsibility', 'Amount You May Owe', 'Member Responsibility']),
  );

  const denial_summary = matchField(text, ['Denial Summary', 'Reason', 'Remarks', 'Remark Summary']);
  const line_items = parseLineItems(text, billed_amount, paid_amount, patient_responsibility);

  // Track genuinely missing fields from raw document text (ignore override presence only for review warnings? Check parsed final record)
  const missing_fields: string[] = [];
  if (!claim_id) missing_fields.push('claim_id');
  if (!payer) missing_fields.push('payer');
  if (!patient) missing_fields.push('patient');
  if (!provider) missing_fields.push('provider');
  if (!date_of_service) missing_fields.push('date_of_service');
  if (!denial_date) missing_fields.push('denial_date');
  if (billed_amount === null) missing_fields.push('billed_amount');
  if (allowed_amount === null) missing_fields.push('allowed_amount');
  if (paid_amount === null) missing_fields.push('paid_amount');
  if (patient_responsibility === null) missing_fields.push('patient_responsibility');
  if (line_items.length === 0) missing_fields.push('line_items');

  const trackedCount = 11;
  const rawConfidence = (trackedCount - missing_fields.length) / trackedCount;
  const confidence = Number(Math.max(0.1, Math.min(1, rawConfidence)).toFixed(2));
  const needs_review = missing_fields.length > 0 || line_items.some((li) => li.carc_codes.length === 0);

  return {
    claim_id,
    payer,
    patient,
    date_of_service,
    denial_date,
    provider,
    billed_amount,
    allowed_amount,
    paid_amount,
    patient_responsibility,
    line_items,
    denial_summary,
    confidence,
    needs_review,
    missing_fields,
  };
}
