# V1-SYNC-007IC Runtime Validation

## Mission

- Name: V1-SYNC-007IC - Browser App Check Foundation and Node.js 22 Runtime Proof
- Classification: Security Readiness / Browser App Check / Functions Runtime Validation
- Base tag: `v1-sync-007ib-canonical-account-business-timezone-configuration-foundation`
- Branch: `v1/sync-007ic-browser-appcheck-node22-runtime-readiness`
- Firebase target: `abonibal-erp-test` Emulator only

## Technical Validation

- `git diff --check`: PASS.
- Browser TypeScript: PASS.
- Browser production build: PASS.
- Browser App Check tests: PASS (`11/11`).
- Functions build under Node 22: PASS.
- Functions unit tests under Node 22: PASS (`84/84`).
- Database Emulator suites under Node 22: PASS (`32/32`).
- Functions Emulator smoke under Node 22: PASS.
- Exact process: Node `v22.23.1`, `win32`, `x64`.
- Known bundle-size warning: unchanged, non-blocking.

## App Check Gates

- Provider: reCAPTCHA Enterprise.
- Initialization order: PASS.
- Auto-refresh: ENABLED.
- Missing configuration: local app remains usable; trusted client BLOCKED.
- Invalid initialization: trusted client BLOCKED.
- Duplicate initialization: idempotent.
- Production debug mode: DENIED.
- Token persisted/logged: `0/0`.
- Operational callable invocation: `0`.
- Callable `enforceAppCheck`: true for both exports.
- Missing Auth denial: PASS.
- Missing App Check trusted-guard denial: PASS.

## External Console Gates

- TEST App Check web app registered: NOT PROVEN.
- reCAPTCHA Enterprise site key provisioned: NOT PROVEN.
- Allowed TEST origins configured: NOT PROVEN.
- Deployed enforcement operationally verified: NO.

These external gates remain mandatory before any Functions deployment.

## Regression Results

- V1-SYNC-004: PASS (`18/18`).
- V1-SYNC-004A: PASS (`26/26`).
- V1-SYNC-005: PASS (`31/31`, rules `36/36`).
- V1-SYNC-006B: PASS (`14/14`).
- V1-SYNC-006D: PASS (`24/24`).
- V1-SYNC-006E: PASS (`39/39`) after test-only ESM import correction.
- V1-SYNC-006: PASS (`41/41`, rules `17/17`).
- V1-SYNC-007A: PASS (`6/6`).
- V1-SYNC-007B: PASS (`31/31`).
- V1-SYNC-007C: PASS (`14/14`, rules `21/21`).
- V1-SYNC-007DA: PASS (`15/15`).
- V1-SYNC-007D: PASS (`16/16`, rules `17/17`).
- V1-SYNC-007F through V1-SYNC-007IB Functions coverage: PASS through
  Functions unit and combined Emulator suites.

Authenticated browser/UI automation was not required for this non-operational
foundation and was not run. Browser TypeScript/build plus deterministic smoke
coverage prove missing App Check configuration does not crash bootstrap.

## Safety Results

- Operational command handlers: `0`.
- Execute capability/transport: ABSENT/ABSENT.
- Database Rules changed/deployed: NONE/NO.
- Functions deployed: NO.
- Hosting deployed: NO.
- App Check Console changed: NO.
- Operational live RTDB writes/listeners: `0/0`.
- Existing records modified: `0`.
- Migration/backfill: NONE.
- Trusted StockMovement gate: PENDING.
- Default SyncMode: `disabled`.
- Production touched: NO.
