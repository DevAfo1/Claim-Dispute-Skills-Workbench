import { DEADLINE_RULES } from './deadlineRules';
import { CARC_CODES, RARC_CODES } from './denialCodes';
import { EOB_FIXTURES } from './fixtures';
import { APPEAL_TEMPLATES } from './templates';

export interface RepoFileEntry {
  path: string;
  folder: string;
  language: 'markdown' | 'json' | 'text' | 'typescript';
  description: string;
  content: string;
}

const denialCodesJson = JSON.stringify(
  {
    carc: Object.fromEntries(
      Object.entries(CARC_CODES).map(([k, v]) => [
        k,
        { category: v.category, plain_english: v.plain_english, appealable: v.appealable },
      ]),
    ),
    rarc: RARC_CODES,
  },
  null,
  2,
);

const deadlineRulesJson = JSON.stringify(DEADLINE_RULES, null, 2);

export const REPO_FILES: RepoFileEntry[] = [
  {
    path: 'README.md',
    folder: 'root',
    language: 'markdown',
    description: 'Repository overview, skill index, quick start, and disclaimer.',
    content: `# Insurance Claim Dispute Skills

A modular skill set for AI agents (Claude Skills, Gemini, GPT) to assist patients and advocates with **insurance claim disputes**.

## Skills

| Skill | Purpose |
| --- | --- |
| \`eob-reader\` | Parse Explanation of Benefits (EOB) documents into structured JSON |
| \`denial-classifier\` | Identify and categorize denial reasons (CARC/RARC codes) |
| \`appeal-letter-generator\` | Generate appeal letter templates from structured denial data |
| \`deadline-tracker\` | Track appeal windows and filing deadlines across all 50 states + DC |

## Quick Start

1. Load the skill(s) you need into your agent's context.
2. Feed an EOB (PDF text, image OCR, or raw text).
3. Run \`prompts/standard-dispute-prompt.md\`.
4. Run the deterministic test harness: \`npm test\` (\`tsx --test src/dispute/dispute.test.ts\`).

## Design Principles

- **Modular** — each skill is a self-contained pure function.
- **Auditable** — every classification cites a CARC/RARC code or rule source.
- **Human-in-the-loop** — never auto-submits appeals; generates drafts for review.
- **Jurisdiction-aware** — deadline rules cover all 50 US states + DC with \`last_verified\` timestamps.

## Disclaimer

This repository provides **informational templates only** — not legal or medical advice. Verify deadlines and appeal rights with your insurer and state Department of Insurance.

## License

MIT`,
  },
  {
    path: 'docs/ARCHITECTURE.md',
    folder: 'docs',
    language: 'markdown',
    description: 'Pure-function pipeline contract and extensibility guide.',
    content: `# Architecture

Pipeline: \`EOB → Parse → Classify → Deadline → Draft → Summary\`

- Each skill is a pure function: \`input schema → output schema\`.
- Skills are composable; the orchestrator is \`prompts/standard-dispute-prompt.md\`.
- CARC/RARC mappings and 50-state deadline rules live in JSON so they can be updated without rewriting skill logic.
- Regression suite validates schema conformance, UTC deadline math, placeholder safety, and non-appealable edge cases with zero LLM calls.`,
  },
  {
    path: 'prompts/standard-dispute-prompt.md',
    folder: 'prompts',
    language: 'markdown',
    description: 'Standard 5-step orchestrator prompt for AI agents.',
    content: `# Standard Insurance Claim Dispute Prompt

You are an insurance claim dispute assistant with four skills:
\`eob-reader\`, \`denial-classifier\`, \`appeal-letter-generator\`, and \`deadline-tracker\`.

## Inputs
- EOB text: {{EOB_TEXT}}
- Payer name: {{PAYER}}
- State: {{STATE}}
- Appeal level: {{APPEAL_LEVEL}} (internal_review | external_review | state_board)
- Patient name: {{PATIENT_NAME}}
- Provider name: {{PROVIDER_NAME}}

## Pipeline
1. **Parse** — Run \`eob-reader\`. Set missing fields to \`null\` and flag \`needs_review: true\`.
2. **Classify** — Run \`denial-classifier\`. Output \`primary_reason\`, CARC/RARC codes, \`appealable\`, strategy, and evidence checklist.
3. **Track deadline** — Run \`deadline-tracker\` using denial date, state, and appeal level.
4. **Draft appeal** — Run \`appeal-letter-generator\`. Preserve \`[INSERT ...]\` placeholders for missing facts.
5. **Summarize** — Return the CLAIM SUMMARY block with disclaimer.`,
  },
  {
    path: 'skills/eob-reader/SKILL.md',
    folder: 'skills/eob-reader',
    language: 'markdown',
    description: 'Skill definition for parsing EOB text into structured JSON.',
    content: `---
name: eob-reader
description: Parse Explanation of Benefits (EOB) documents into structured JSON.
---

# EOB Reader Skill

## Rules
- If a field cannot be found, return \`null\` and lower \`confidence\`.
- Never invent amounts. Flag \`needs_review: true\` when fields are missing or OCR is ambiguous.
- Preserve CARC/RARC codes verbatim (e.g., \`CO-197\`, \`N130\`).`,
  },
  {
    path: 'skills/eob-reader/examples/sample-co197-eob.txt',
    folder: 'skills/eob-reader/examples',
    language: 'text',
    description: 'Anonymized prior authorization MRI denial regression fixture.',
    content: EOB_FIXTURES[0].eob_text,
  },
  {
    path: 'skills/eob-reader/examples/sample-co50-eob.txt',
    folder: 'skills/eob-reader/examples',
    language: 'text',
    description: 'Anonymized medical necessity physical therapy denial fixture.',
    content: EOB_FIXTURES[1].eob_text,
  },
  {
    path: 'skills/denial-classifier/SKILL.md',
    folder: 'skills/denial-classifier',
    language: 'markdown',
    description: 'Skill definition for CARC/RARC classification.',
    content: `---
name: denial-classifier
description: Classify insurance claim denials using CARC/RARC codes and plain-English reasoning.
---

# Denial Classifier Skill

## Rules
- Map codes using \`denial-codes.json\`.
- If an unknown code appears, set \`primary_reason: "other"\` and \`needs_confirmation: true\`.
- Always report whether the denial is \`appealable\` and include non-appeal alternatives when false.`,
  },
  {
    path: 'skills/denial-classifier/denial-codes.json',
    folder: 'skills/denial-classifier',
    language: 'json',
    description: '14 CARC codes and 9 RARC companion remark codes.',
    content: denialCodesJson,
  },
  {
    path: 'skills/appeal-letter-generator/SKILL.md',
    folder: 'skills/appeal-letter-generator',
    language: 'markdown',
    description: 'Skill definition for markdown appeal letter drafting.',
    content: `---
name: appeal-letter-generator
description: Generate insurance appeal letter templates from structured denial data.
---

# Appeal Letter Generator Skill

## Rules
- Never fabricate clinical facts — preserve \`[INSERT ...]\` placeholders.
- Cite every exact CARC/RARC code detected on the EOB.
- Keep tone factual, professional, and non-adversarial.
- Include a deadline reminder at the top and a non-legal-advice disclaimer at the bottom.`,
  },
  {
    path: 'skills/appeal-letter-generator/templates/medical-necessity.md',
    folder: 'skills/appeal-letter-generator/templates',
    language: 'markdown',
    description: 'Template for CO-50 medical necessity denials.',
    content: APPEAL_TEMPLATES.medical_necessity,
  },
  {
    path: 'skills/appeal-letter-generator/templates/authorization.md',
    folder: 'skills/appeal-letter-generator/templates',
    language: 'markdown',
    description: 'Template for CO-197 retroactive prior authorization appeals.',
    content: APPEAL_TEMPLATES.authorization,
  },
  {
    path: 'skills/appeal-letter-generator/templates/coding-error.md',
    folder: 'skills/appeal-letter-generator/templates',
    language: 'markdown',
    description: 'Template for CO-16 / CO-4 / CO-11 / CO-18 coding denials.',
    content: APPEAL_TEMPLATES.coding_error,
  },
  {
    path: 'skills/appeal-letter-generator/templates/timely-filing.md',
    folder: 'skills/appeal-letter-generator/templates',
    language: 'markdown',
    description: 'Template for CO-29 timely filing appeals.',
    content: APPEAL_TEMPLATES.timely_filing,
  },
  {
    path: 'skills/appeal-letter-generator/templates/coordination-of-benefits.md',
    folder: 'skills/appeal-letter-generator/templates',
    language: 'markdown',
    description: 'Template for CO-22 / CO-109 / OA-23 COB disputes.',
    content: APPEAL_TEMPLATES.coordination_of_benefits,
  },
  {
    path: 'skills/deadline-tracker/SKILL.md',
    folder: 'skills/deadline-tracker',
    language: 'markdown',
    description: 'Skill definition for state-aware appeal deadline tracking.',
    content: `---
name: deadline-tracker
description: Track appeal filing deadlines across all 50 US states + DC.
---

# Deadline Tracker Skill

## Rules
- Use UTC date arithmetic to prevent timezone off-by-one drift.
- Default to ACA federal floor (180d internal / 120d external) when no state override is verified.
- Flag \`urgent: true\` when \`days_remaining <= 14\` and \`expired: true\` when \`days_remaining < 0\`.
- Always surface \`verification_status\` and \`last_verified\` per jurisdiction.`,
  },
  {
    path: 'skills/deadline-tracker/deadline-rules.json',
    folder: 'skills/deadline-tracker',
    language: 'json',
    description: 'Expanded 50-state + DC deadline ruleset with regulator and last_verified timestamps.',
    content: deadlineRulesJson,
  },
  {
    path: 'tests/dispute.test.ts',
    folder: 'tests',
    language: 'typescript',
    description: 'Deterministic node:test schema conformance suite.',
    content: `import assert from 'node:assert/strict';
import test from 'node:test';
import { getTestSpecs, runTestHarness } from '../src/dispute/harness';

for (const spec of getTestSpecs()) {
  test(\`[\${spec.suite}] \${spec.name}\`, () => {
    const outcome = spec.run();
    assert.equal(outcome.ok, true, outcome.error ?? 'Assertion failed');
  });
}

test('full harness run reports zero failures', () => {
  const summary = runTestHarness();
  assert.equal(summary.failed, 0);
});`,
  },
];
