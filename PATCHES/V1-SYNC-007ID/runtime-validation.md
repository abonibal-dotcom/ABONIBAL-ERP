# V1-SYNC-007ID Runtime Validation

## Mission

- Name: V1-SYNC-007ID - Commercial StockMovement Trusted Authority Split Foundation
- Classification: Browser Sync Authority / Trusted Commercial Effects / TEST Rules Foundation
- Base tag: `v1-sync-007ic-browser-appcheck-node22-runtime-readiness`
- Branch: `v1/sync-007id-commercial-stockmovement-trusted-authority-split-foundation`
- Firebase target: `abonibal-erp-test` Emulator only

## Focused Results

- StockMovement authority smoke: PASS (`10/10`).
- TEST rules authority smoke: PASS (`13/13`).
- Exact client routes: PASS.
- Trusted commercial routes: PASS and unregistered.
- Generic runtime capability/transport: ABSENT/ABSENT.
- Specific-to-generic fallback: DENIED.
- Product/opening group cloud capable: YES.
- Issue/cancellation/return-execution groups cloud capable: NO/NO/NO.
- Commercial dispatch/leak: `0/0`.
- Legacy no-action operation dispatch: BLOCKED.
- Client direct sale deduction/return: DENIED/DENIED.
- Admin synthetic publication: PASS.

## Technical Validation

- `git diff --check`: PASS.
- Browser TypeScript: PASS.
- Browser production build: PASS.
- Node process: `v22.23.1`, `win32`, `x64`.
- Functions Node 22 build: PASS.
- Functions Node 22 unit tests: PASS (`84/84`).
- Database Emulator suites: PASS (`32/32`).
- Functions Emulator callable smoke: PASS.
- App Check smoke: PASS (`11/11`).

## Regression Results

- V1-SYNC-004: PASS (`18/18`).
- V1-SYNC-004A: PASS (`26/26`).
- V1-SYNC-005: PASS (`31/31`, rules `36/36`).
- V1-SYNC-006B: PASS (`14/14`).
- V1-SYNC-006D: PASS (`24/24`).
- V1-SYNC-006E: PASS (`39/39`).
- V1-SYNC-006: PASS (`41/41`, rules `17/17`).
- V1-SYNC-007A: PASS (`6/6`).
- V1-SYNC-007B: PASS (`31/31`).
- V1-SYNC-007C: PASS (`14/14`, rules `21/21`).
- V1-SYNC-007DA: PASS (`15/15`).
- V1-SYNC-007D: PASS (`16/16`, rules `17/17`).
- V1-SYNC-007IC: PASS (`11/11`).

The V1-SYNC-006 regression was updated to assert that generic commercial
append is rejected and to use exact actions for allowed fixtures. The
commercial-publication Emulator regression was updated to expect direct
client commercial movement denial.

## Runtime Boundary

Local disabled-mode issue, cancellation, Return execution, Product opening,
manual adjustment, and reversal behavior passed deterministic service/domain
regressions. No authenticated UI automation or live TEST write was run for
this non-UI authority foundation; console/page metrics are not claimed.

## Safety

- Existing outbox entries rewritten: 0.
- Existing checksums changed: 0.
- Existing records uploaded: 0.
- Operational RTDB writes/listeners: `0/0`.
- Migration/backfill: NONE.
- Default SyncMode: `disabled`.
- Functions/Rules/Hosting deployed: NO/NO/NO.
- Production touched: NO.
