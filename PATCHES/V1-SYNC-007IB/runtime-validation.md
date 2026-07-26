# V1-SYNC-007IB Runtime Validation

## Environment

- Browser/root toolchain: pnpm `11.10.0`.
- Local Node: `24.18.0`.
- Functions declared runtime: Node `22`.
- Firebase test target used by Emulator: `abonibal-erp-test`.
- Live Firebase commands: none.

## Validation Results

- `git diff --check`: PASS.
- Browser TypeScript: PASS.
- Browser production build: PASS.
- Functions TypeScript/build: PASS.
- Functions unit tests: PASS (`11` files, `82/82` tests).
- Account timezone Emulator tests: PASS (`5/5`).
- Combined receipt/allocation/publication/numbering/timezone Emulator:
  PASS (`5` files, `32/32` tests).
- Timezone record validation: PASS.
- IANA validation: PASS.
- Missing timezone blocks: PASS.
- Invalid timezone blocks: PASS.
- Corrupt state blocks: PASS.
- No fallback: PASS.
- Trusted provider: PASS.
- Number allocator integration: PASS.
- Retry after timezone change: PASS.
- Client direct timezone write: DENIED.
- Own-account client timezone read: ALLOWED by existing parent rule.
- Existing user settings changed: `0`.
- Operational timezone records: `0`.
- Operational timezone handler: ABSENT.
- Commercial handlers: `0`.
- App Check browser initialization: ABSENT.
- Functions deployment: NO.
- Rules change/deployment: NONE / NO.
- Hosting deployment: NO.
- Migration/backfill: NONE.
- Default SyncMode: `disabled`.
- Production touched: NO.

## Browser and Shared-Sync Regressions

- V1-SYNC-004 foundation: PASS (`18/18`).
- V1-SYNC-004A local mutation: PASS (`26/26`).
- V1-SYNC-005 master data/rules: PASS (`31/31`, `36/36`).
- V1-SYNC-006B reversal: PASS (`14/14`).
- V1-SYNC-006D durable groups: PASS (`24/24`).
- V1-SYNC-006 inventory/rules: PASS (`41/41`, `17/17`).
- V1-SYNC-007A identity: PASS (`6/6`).
- V1-SYNC-007B commercial groups: PASS (`31/31`).
- V1-SYNC-007C Invoice sync/rules: PASS (`14/14`, `21/21`).
- V1-SYNC-007DA mutation routing: PASS (`15/15`).
- V1-SYNC-007D Return sync/rules: PASS (`16/16`, `17/17`).

The historical V1-SYNC-006E script still cannot start under Node 24 because it
uses CommonJS `require` in ESM execution. No prior mission file was changed.
Its critical opening-stock and ordered-group behaviors passed in the
V1-SYNC-006 `41/41` and V1-SYNC-006D `24/24` suites.

## Toolchain Limitation

Functions build and tests passed locally on Node 24.18.0 with the expected
engine warning. This does not close the mandatory Node 22 deployment gate;
V1-SYNC-007IC must produce that evidence.
