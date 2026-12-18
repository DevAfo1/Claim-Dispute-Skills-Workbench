# Security Specification — Claim Dispute Skills Workbench

## Data Invariants
1. Every document under `/users/{userId}` can only be read or written by the verified account where `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. Collection-wide listing on `/users` is strictly forbidden to prevent email/PII enumeration.
3. Every document under `/disputes/{disputeId}` must belong to a verified owner (`ownerId == request.auth.uid`), with `ownerId` and `createdAt` immutable after creation.
4. `list` queries on `/disputes` must explicitly satisfy `resource.data.ownerId == request.auth.uid` on the rule side.
5. `carcCodes` lists are strictly bounded (`size() <= 10`) and element 0 (when non-empty) must be a string.
6. All string fields enforce `min`/`max` length bounds matching `firebase-blueprint.json`.
7. Once a dispute reaches terminal status `archived`, no further updates are permitted.
8. Unknown/shadow fields are rejected on both `create` (`hasOnly`) and `update` (`affectedKeys().hasOnly(...)`).
9. Client-supplied timestamps are rejected; `createdAt` and `updatedAt` must equal `request.time`.
10. Document IDs match `^[a-zA-Z0-9_\-]+$` and are at most 128 characters.

## Dirty Dozen Adversarial Payloads (all expected: PERMISSION_DENIED)
1. **Unauthenticated read**: `GET /disputes/d1` with `auth == null`.
2. **Unverified email write**: `CREATE /disputes/d1` with `email_verified == false`.
3. **Identity spoofing**: `CREATE /disputes/d1` with `ownerId: "victim-uid"` while signed in as `"attacker-uid"`.
4. **Cross-user read**: `GET /disputes/victim-doc` as `"attacker-uid"`.
5. **Blanket list scraping**: `LIST /disputes` without `where('ownerId', '==', uid)`.
6. **Shadow/ghost field**: `CREATE /disputes/d1` adding `isAdmin: true`.
7. **Owner reassignment**: `UPDATE /disputes/d1` modifying `ownerId`.
8. **Immutable timestamp tamper**: `UPDATE /disputes/d1` modifying `createdAt`.
9. **Spoofed server time**: `CREATE /disputes/d1` with hardcoded `createdAt: "2020-01-01T00:00:00Z"`.
10. **Oversized payload / Denial of Wallet**: `CREATE /disputes/d1` with `eobText` exceeding 20,000 characters.
11. **Unbounded array / wrong type**: `CREATE /disputes/d1` with `carcCodes` containing 11 items or `[123]`.
12. **Terminal state mutation**: `UPDATE /disputes/archived-doc` changing `status` back to `"draft"` or editing `letterMarkdown`.
