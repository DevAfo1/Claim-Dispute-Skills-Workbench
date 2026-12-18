import { DEADLINE_RULES, STATE_CODES_SORTED } from '../data/deadlineRules';
import { EOB_FIXTURES } from '../data/fixtures';
import { trackDeadline } from './deadlineTracker';
import { classifyDenial } from './denialClassifier';
import { parseEobDocument } from './eobReader';
import { formatClaimSummaryBlock, runDisputePipeline } from './pipeline';
import type { HarnessRunResult, TestCaseResult } from './types';

const REFERENCE_DATE = '2026-12-18';

interface TestSpec {
  id: string;
  suite: TestCaseResult['suite'];
  name: string;
  run: () => { expected: string; actual: string; ok: boolean; error?: string };
}

export function getTestSpecs(): TestSpec[] {
  const specs: TestSpec[] = [];

  // 1. EOB Reader regression tests across all fixtures
  for (const fixture of EOB_FIXTURES) {
    specs.push({
      id: `eob-${fixture.id}`,
      suite: 'eob-reader',
      name: `Parse ${fixture.short_code} fixture (${fixture.label})`,
      run: () => {
        const parsed = parseEobDocument(fixture.eob_text);
        const extractedCodes = Array.from(new Set(parsed.line_items.flatMap((li) => li.carc_codes)));
        const idOk = parsed.claim_id === fixture.expected.claim_id;
        const codesOk = fixture.expected.carc_codes.every((c) => extractedCodes.includes(c));
        const reviewOk = parsed.needs_review === fixture.expected.needs_review;
        const confOk = parsed.confidence >= 0.1 && parsed.confidence <= 1;
        const ok = idOk && codesOk && reviewOk && confOk;
        return {
          expected: `claim_id=${fixture.expected.claim_id}, codes=[${fixture.expected.carc_codes.join(',')}], needs_review=${fixture.expected.needs_review}`,
          actual: `claim_id=${parsed.claim_id}, codes=[${extractedCodes.join(',')}], needs_review=${parsed.needs_review}, conf=${parsed.confidence}`,
          ok,
          error: ok ? undefined : 'Parsed EOB fields did not match expected regression fixture.',
        };
      },
    });
  }

  specs.push({
    id: 'eob-missing-null-guard',
    suite: 'eob-reader',
    name: 'Never invents amounts on blank/partial EOB input',
    run: () => {
      const parsed = parseEobDocument('Denial notice text without numbers or claim ID.');
      const ok =
        parsed.claim_id === null &&
        parsed.billed_amount === null &&
        parsed.allowed_amount === null &&
        parsed.paid_amount === null &&
        parsed.patient_responsibility === null &&
        parsed.needs_review === true &&
        parsed.confidence < 0.7;
      return {
        expected: 'All missing fields null, needs_review=true, confidence<0.7',
        actual: `billed=${parsed.billed_amount}, claim_id=${parsed.claim_id}, needs_review=${parsed.needs_review}, conf=${parsed.confidence}`,
        ok,
        error: ok ? undefined : 'Parser fabricated values or failed to flag low-confidence review.',
      };
    },
  });

  // 2. Denial Classifier tests
  for (const fixture of EOB_FIXTURES) {
    specs.push({
      id: `cls-${fixture.id}`,
      suite: 'denial-classifier',
      name: `Classify ${fixture.short_code} → ${fixture.expected.primary_reason}`,
      run: () => {
        const parsed = parseEobDocument(fixture.eob_text);
        const cls = classifyDenial(parsed.line_items, fixture.eob_text);
        const ok =
          cls.primary_reason === fixture.expected.primary_reason &&
          cls.appealable === fixture.expected.appealable &&
          cls.evidence_needed.length > 0;
        return {
          expected: `category=${fixture.expected.primary_reason}, appealable=${fixture.expected.appealable}`,
          actual: `category=${cls.primary_reason}, appealable=${cls.appealable}, evidence=${cls.evidence_needed.length}`,
          ok,
          error: ok ? undefined : 'Classifier returned unexpected category or appealable flag.',
        };
      },
    });
  }

  specs.push({
    id: 'cls-unknown-carc',
    suite: 'denial-classifier',
    name: 'Unknown CARC code falls back to "other" with confirmation flag',
    run: () => {
      const cls = classifyDenial(
        [
          {
            cpt_hcpcs: '99213',
            description: 'Office visit',
            billed: 180,
            allowed: 0,
            paid: 0,
            patient_resp: 180,
            carc_codes: ['CO-999'],
            rarc_codes: [],
            denial_flag: true,
          },
        ],
        '',
      );
      const ok =
        cls.primary_reason === 'other' &&
        cls.needs_confirmation === true &&
        cls.unknown_codes.includes('CO-999') &&
        cls.confidence < 0.7;
      return {
        expected: 'primary_reason=other, needs_confirmation=true, unknown_codes=[CO-999], conf<0.7',
        actual: `primary_reason=${cls.primary_reason}, needs_confirmation=${cls.needs_confirmation}, unknown=[${cls.unknown_codes.join(',')}], conf=${cls.confidence}`,
        ok,
        error: ok ? undefined : 'Unknown CARC code was not handled safely.',
      };
    },
  });

  // 3. Deadline Tracker & 50-state rules integrity tests
  specs.push({
    id: 'dl-all-50-states-plus-dc',
    suite: 'deadline-tracker',
    name: 'deadline-rules.json covers all 50 US states + DC with valid schema',
    run: () => {
      const count = STATE_CODES_SORTED.length;
      const isoDateRe = /^\d{4}-\d{2}-\d{2}$/;
      const invalidStates = STATE_CODES_SORTED.filter((code) => {
        const s = DEADLINE_RULES.states[code];
        return (
          s.internal_review_days <= 0 ||
          s.external_review_days <= 0 ||
          s.state_board_days <= 0 ||
          !s.regulator.trim() ||
          !isoDateRe.test(s.last_verified)
        );
      });
      const ok = count === 51 && invalidStates.length === 0;
      return {
        expected: '51 jurisdictions (50 states + DC), all positive windows & ISO last_verified',
        actual: `${count} jurisdictions, invalid=${invalidStates.length}`,
        ok,
        error: ok ? undefined : `Invalid jurisdictions: ${invalidStates.join(', ')}`,
      };
    },
  });

  specs.push({
    id: 'dl-ca-external-180',
    suite: 'deadline-tracker',
    name: 'CA external review uses 180-day IMR window',
    run: () => {
      const dl = trackDeadline({
        denial_date: '2026-10-01',
        state: 'CA',
        appeal_level: 'external_review',
        reference_date: REFERENCE_DATE,
      });
      const ok = dl.window_days === 180 && dl.deadline_date === '2027-03-30' && dl.source === 'state_rule';
      return {
        expected: 'window_days=180, deadline_date=2027-03-30, source=state_rule',
        actual: `window_days=${dl.window_days}, deadline_date=${dl.deadline_date}, source=${dl.source}`,
        ok,
        error: ok ? undefined : 'CA external review calculation mismatch.',
      };
    },
  });

  specs.push({
    id: 'dl-fl-external-60',
    suite: 'deadline-tracker',
    name: 'FL external review applies conservative 60-day window',
    run: () => {
      const dl = trackDeadline({
        denial_date: '2026-11-01',
        state: 'FL',
        appeal_level: 'external_review',
        reference_date: REFERENCE_DATE,
      });
      const ok = dl.window_days === 60 && dl.deadline_date === '2026-12-31' && dl.urgent === true && dl.expired === false;
      return {
        expected: 'window_days=60, deadline_date=2026-12-31, urgent=true, expired=false',
        actual: `window_days=${dl.window_days}, deadline_date=${dl.deadline_date}, urgent=${dl.urgent}, expired=${dl.expired}`,
        ok,
        error: ok ? undefined : 'FL urgent window calculation mismatch.',
      };
    },
  });

  specs.push({
    id: 'dl-expired-detection',
    suite: 'deadline-tracker',
    name: 'Expired deadline sets expired=true and urgent=false',
    run: () => {
      const dl = trackDeadline({
        denial_date: '2025-01-10',
        state: 'NY',
        appeal_level: 'internal_review',
        reference_date: REFERENCE_DATE,
      });
      const ok = dl.expired === true && dl.urgent === false && (dl.days_remaining ?? 0) < 0;
      return {
        expected: 'expired=true, urgent=false, days_remaining<0',
        actual: `expired=${dl.expired}, urgent=${dl.urgent}, days_remaining=${dl.days_remaining}`,
        ok,
        error: ok ? undefined : 'Expired deadline logic failed.',
      };
    },
  });

  specs.push({
    id: 'dl-federal-fallback',
    suite: 'deadline-tracker',
    name: 'Unrecognized state falls back to ACA federal baseline (180d / 120d)',
    run: () => {
      const dl = trackDeadline({
        denial_date: '2026-10-01',
        state: 'ZZ',
        appeal_level: 'external_review',
        reference_date: REFERENCE_DATE,
      });
      const ok = dl.source === 'default_federal' && dl.window_days === 120;
      return {
        expected: 'source=default_federal, window_days=120',
        actual: `source=${dl.source}, window_days=${dl.window_days}`,
        ok,
        error: ok ? undefined : 'Federal fallback did not apply.',
      };
    },
  });

  // 4. Appeal letter generator tests
  specs.push({
    id: 'letter-required-sections',
    suite: 'appeal-letter',
    name: 'Generated appeal letter preserves placeholders, cites CARC, and includes disclaimer',
    run: () => {
      const fx = EOB_FIXTURES[0];
      const out = runDisputePipeline({
        eob_text: fx.eob_text,
        payer_name: fx.payer,
        state: fx.state,
        appeal_level: fx.appeal_level,
        patient_name: fx.patient_name,
        provider_name: fx.provider_name,
        reference_date: REFERENCE_DATE,
      });
      const letter = out.step4_letter_markdown;
      const checks = [
        letter.includes('**Deadline:**'),
        letter.includes('CO-197'),
        letter.includes('CLM-2026-88412'),
        letter.includes('[INSERT '),
        letter.includes('not legal advice'),
      ];
      const ok = checks.every(Boolean);
      return {
        expected: 'Contains Deadline header, CO-197, Claim ID, [INSERT ...] placeholder, and disclaimer',
        actual: `${checks.filter(Boolean).length}/5 required letter assertions matched`,
        ok,
        error: ok ? undefined : 'Appeal letter missing one or more required sections.',
      };
    },
  });

  // 5. End-to-end Pipeline schema tests
  specs.push({
    id: 'pipeline-non-appealable-flow',
    suite: 'pipeline',
    name: 'End-to-end PR-204 pipeline flags non_appealable and emits alternatives',
    run: () => {
      const fx = EOB_FIXTURES.find((f) => f.short_code === 'PR-204')!;
      const out = runDisputePipeline({
        eob_text: fx.eob_text,
        state: fx.state,
        appeal_level: fx.appeal_level,
        reference_date: REFERENCE_DATE,
      });
      const summary = formatClaimSummaryBlock(out);
      const ok =
        out.flags.non_appealable === true &&
        out.step2_classification.non_appeal_alternatives.length >= 3 &&
        summary.includes('CLAIM SUMMARY') &&
        summary.includes('Appealable: no');
      return {
        expected: 'flags.non_appealable=true, >=3 alternatives, summary says "Appealable: no"',
        actual: `non_appealable=${out.flags.non_appealable}, alternatives=${out.step2_classification.non_appeal_alternatives.length}`,
        ok,
        error: ok ? undefined : 'Non-appealable pipeline flow failed schema checks.',
      };
    },
  });

  return specs;
}

export function runTestHarness(): HarnessRunResult {
  const startAll = performance.now();
  const specs = getTestSpecs();
  const results: TestCaseResult[] = specs.map((spec) => {
    const t0 = performance.now();
    try {
      const outcome = spec.run();
      return {
        id: spec.id,
        suite: spec.suite,
        name: spec.name,
        passed: outcome.ok,
        duration_ms: Number((performance.now() - t0).toFixed(2)),
        expected_summary: outcome.expected,
        actual_summary: outcome.actual,
        error: outcome.error,
      };
    } catch (err) {
      return {
        id: spec.id,
        suite: spec.suite,
        name: spec.name,
        passed: false,
        duration_ms: Number((performance.now() - t0).toFixed(2)),
        expected_summary: 'No uncaught error',
        actual_summary: err instanceof Error ? err.message : String(err),
        error: err instanceof Error ? err.message : String(err),
      };
    }
  });

  const passed = results.filter((r) => r.passed).length;
  return {
    total: results.length,
    passed,
    failed: results.length - passed,
    duration_ms: Number((performance.now() - startAll).toFixed(2)),
    ran_at: new Date().toISOString(),
    results,
  };
}
