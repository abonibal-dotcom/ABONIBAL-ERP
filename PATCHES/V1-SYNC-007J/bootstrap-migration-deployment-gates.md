# V1-SYNC-007J Bootstrap, Migration, and Deployment Gates

## Canonical Bootstrap

The recommended inventory availability projection has no implicit startup
bootstrap. It must be created by a trusted, owner-approved migration.

Source evidence:

- canonical account-scoped StockMovement envelopes;
- immutable IDs and checksums;
- current commercial commit markers;
- Invoice and InvoiceReturn lifecycle records;
- Return allocation reservations/commits;
- existing migration checkpoint evidence.

Forbidden bootstrap sources:

- `Product.quantity`;
- browser localStorage alone;
- device-generated aggregate values;
- an unverified snapshot;
- Firebase UID as account ID.

## Verification Gates

For every account:

1. Confirm source collection counts.
2. Confirm stable IDs and detect duplicate/conflicting IDs.
3. Compute canonical record hashes.
4. Derive each Product quantity from StockMovement effects.
5. Verify commercial movement references and commit markers.
6. Verify Return allocation aggregates against issued quantities.
7. Confirm no unresolved/corrupt processing commands.
8. Build availability projection and immutable checkpoint.
9. Re-read and compare counts, IDs, hashes, and derived quantities.
10. Obtain explicit owner approval for cutover.

Any mismatch stops migration and leaves local data and cloud records unchanged.
No cloud or local deletion is part of bootstrap.

## V1-SYNC-009 Relationship

V1-SYNC-007J defines the contract only. V1-SYNC-009 remains responsible for:

- non-destructive and idempotent migration tooling;
- existing-record classification;
- projection construction;
- counts/IDs/hashes and derived-balance verification;
- conflict reporting;
- second-device bootstrap proof;
- rollback evidence;
- explicit owner-approved canonical cutover.

RTDB does not become canonical until V1-SYNC-009 evidence and owner cutover
approval both exist.

## Timezone Provisioning

The provider exists at:

```text
accounts/{accountId}/settings/businessTimezone
```

No canonical owner/admin runtime authority currently provisions it. The safe
plan is a separate TEST-only trusted provisioning task:

- use an owner-operated Admin/CLI path;
- require explicit `--project abonibal-erp-test`;
- resolve logical account identity without exposing it in reports;
- create the initial checksummed record or perform revisioned CAS;
- verify provider read and numbering behavior;
- do not grant all account members owner/admin authority.

Handlers may be implemented and locally registered with fail-closed missing
timezone behavior. Active invocation and deployment stay blocked until the
operational TEST record is provisioned and verified.

## App Check External Gate

Code foundation alone is insufficient. Before deployed invocation:

- register the TEST Web App in App Check;
- provision a reCAPTCHA Enterprise site key;
- configure approved TEST origins;
- supply the browser environment value without committing a secret;
- prove valid-token success;
- prove missing/invalid-token denial;
- prove production remains untouched.

Internal handler implementation may proceed before this gate. Deployment and
browser active invocation may not.

## Rules Lockdown

The coordinated TEST Rules release must:

- keep membership, account, and path isolation;
- deny direct client `sale_deduction` and `sale_return`;
- deny direct client Invoice `draft -> issued`;
- deny direct client Invoice `issued -> cancelled`;
- deny direct client InvoiceReturn `recorded -> executed`;
- deny client writes to inventory authority, receipts, allocation state,
  number allocations, and commercial markers;
- preserve allowed draft/recorded and approved non-commercial behavior only
  where it remains consistent with the inventory authority.

Because manual adjustment, reversal, and opening stock affect the projection,
their final active-mode authority must be completed before lockdown/cutover.

## Coordinated TEST Deployment Order

1. Complete and test the inventory authority foundation.
2. Complete the three internal trusted command services.
3. Register all three handlers together while the feature remains disabled.
4. Complete the browser trusted gateway with default mode disabled.
5. Provision TEST timezone through trusted owner/admin tooling.
6. Prove TEST App Check external configuration.
7. Build and verify migration/bootstrap projection.
8. Deploy Functions to TEST and run health/security checks.
9. Deploy coordinated TEST Database Rules.
10. Deploy TEST Hosting gateway only after Functions and Rules pass.
11. Perform controlled migration and verification.
12. Obtain explicit owner cutover approval.
13. Enable a limited TEST account and run desktop/phone E2E.

No step targets `abonibal-production` or `wakalat-alfares`.

## Rollback

Rollback preparation must include:

- previous TEST Hosting version;
- previous TEST Rules file/version;
- previous TEST Functions revision;
- feature flag/default mode that disables trusted commands;
- immutable pre-cutover ledger and migration checkpoint;
- command-processing drain/conflict procedure;
- proof that rollback does not delete accepted commercial evidence.

Disable active command entry before reverting components. Never roll back by
deleting receipts, movements, allocations, or accepted commercial records.

## Deployment Stop Gates

Stop on:

- Node 22 build/test failure;
- App Check failure;
- Auth/membership isolation failure;
- missing/invalid timezone;
- projection/ledger mismatch;
- unresolved processing/corrupt command;
- any handler missing;
- any direct client commercial bypass;
- any manual/reversal/opening authority gap;
- failed emulator concurrency test;
- failed second-device TEST validation;
- missing rollback proof;
- missing owner cutover approval.
