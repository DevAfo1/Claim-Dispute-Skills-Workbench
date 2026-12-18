import assert from 'node:assert/strict';
import test from 'node:test';
import { getTestSpecs, runTestHarness } from './harness';

// Register every deterministic harness spec as an individual node:test case
for (const spec of getTestSpecs()) {
  test(`[${spec.suite}] ${spec.name}`, () => {
    const outcome = spec.run();
    assert.equal(
      outcome.ok,
      true,
      `${outcome.error ?? 'Assertion failed'}\nExpected: ${outcome.expected}\nActual:   ${outcome.actual}`,
    );
  });
}

test('full harness run reports zero failures', () => {
  const summary = runTestHarness();
  assert.ok(summary.total >= 15, `Expected at least 15 test cases, got ${summary.total}`);
  assert.equal(summary.failed, 0, `Expected 0 failed tests, got ${summary.failed}`);
  assert.equal(summary.passed, summary.total);
});
