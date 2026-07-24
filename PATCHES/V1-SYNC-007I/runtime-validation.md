# V1-SYNC-007I Runtime Validation

## Environment

- Mission: V1-SYNC-007I - Canonical Commercial Document Number Allocation
- Branch: `v1/sync-007i-canonical-commercial-document-number-allocation`
- Base tag: `v1-sync-007h-atomic-commercial-publication-visibility-foundation`
- Local OS: Windows / PowerShell
- Local Node: `24.18.0`
- Declared Functions runtime: Node `22`
- Emulator project identifier: `abonibal-erp-test`
- Live Firebase target: none

The Node version difference is a **LOCAL TOOLCHAIN DIFFERENCE**. No Functions
deployment claim is made.

## Focused Validation

| Gate | Result |
| --- | --- |
| Functions TypeScript/build | PASS |
| Functions unit suite | PASS, 74/74 across 10 files |
| Number allocation unit cases | PASS, 17/17 |
| Numbering Emulator/concurrency | PASS, 8/8 |
| Receipt Emulator regression | PASS, 3/3 |
| Return allocation Emulator regression | PASS, 9/9 |
| Atomic publication Emulator regression | PASS, 7/7 |
| Invoice and Return allocation | PASS |
| Exact retry/date rollover | PASS |
| Conflicting retry | CONFLICT |
| Twenty concurrent commands | PASS, 20 unique |
| Duplicate number/allocation | `0 / 0` |
| Unexpected counter increments | `0` |
| Cross-type/account isolation | PASS |
| Timezone validation | PASS; operational configuration gate remains |
| Canonical proof / V1-SYNC-007H service | PASS |
| Direct client number write | DENIED |
| Corrupt state | CONFLICT; no repair |

## Regression Results

| Suite | Result |
| --- | --- |
| V1-SYNC-004 | PASS, 18/18 |
| V1-SYNC-004A | PASS, 26/26 |
| V1-SYNC-005 | PASS, 31/31; rules 36/36 |
| V1-SYNC-006B | PASS, 14/14 |
| V1-SYNC-006D | PASS, 24/24 |
| V1-SYNC-006E | PASS, 39/39 via non-mutating Node 24 require bootstrap |
| V1-SYNC-006 | PASS, 41/41; rules 17/17 |
| V1-SYNC-007A | PASS, 6/6 |
| V1-SYNC-007B | PASS, 31/31 |
| V1-SYNC-007C | PASS, 14/14; rules 21/21 |
| V1-SYNC-007DA | PASS, 15/15 |
| V1-SYNC-007D | PASS, 16/16; rules 17/17 |
| V1-SYNC-007F receipt foundation | PASS |
| V1-SYNC-007G allocation foundation | PASS |
| V1-SYNC-007H publication foundation | PASS |

## Runtime Boundaries

- Browser runtime source changes: `0`.
- Operational handlers registered: `0`.
- Operational numbers/status transitions/StockMovements/commits: `0`.
- Operational live RTDB reads/writes/listeners: `0 / 0 / 0`.
- Existing records uploaded or changed: `0`.
- Migration/backfill: `NONE`.
- Default SyncMode: `disabled`.
- Functions/Rules/Hosting deployment: `NO / NO / NO`.
- Execute capability/transport: `ABSENT / ABSENT`.
- Authenticated browser runtime: not opened; no console/page metrics claimed.
- Production touched: NO.
