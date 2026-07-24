# TEST Validation Matrix

All tests target `abonibal-erp-test`. Emulator tests precede any TEST
deployment. No test may use production data or credentials.

| Area | Scenario | Expected |
| --- | --- | --- |
| Auth | Authenticated approved user | Request proceeds to App Check and membership |
| Auth | Missing/invalid auth | Denied |
| App Check | Valid Enterprise token | Accepted by callable gate |
| App Check | Missing token | Denied |
| App Check | Invalid token | Denied |
| Membership | Own logical account | Allowed after Auth/App Check |
| Membership | Foreign logical account | Denied before Admin write |
| Identity | Firebase UID presented as accountId | Denied |
| Timezone | Valid configured IANA zone | Trusted command can allocate |
| Timezone | Missing value | Command blocked; no fallback |
| Timezone | Invalid value | Command blocked |
| Timezone | Change during command | Captured revision remains authoritative |
| Retry | Exact command retry | Same receipt, number, allocation, and effects |
| Retry | Same identity, different payload | Conflict |
| Concurrency | Concurrent Return execution within sold quantity | Canonical transaction accepts valid allocation only |
| Concurrency | Concurrent Return execution exceeding sold quantity | Entire losing command rejected |
| Issue | Trusted Invoice issue | Invoice, number, movements, receipt, and commit publish atomically |
| Cancel | Trusted Invoice cancellation | Cancellation and returns publish atomically |
| Return | Trusted InvoiceReturn execution | Allocation, Return, movements, number, receipt, and commit publish atomically |
| Authority | Direct client `sale_deduction` | Denied |
| Authority | Direct client `sale_return` | Denied |
| Authority | Spoofed trusted metadata | Denied |
| Inventory | Approved opening stock route | Works with deterministic identity |
| Inventory | Approved manual adjustment route | Works under explicit validation |
| Inventory | Approved reversal route | Works once; original remains immutable |
| Publication | Commit marker missing/member incomplete | Hidden from bootstrap/pull |
| Publication | Complete committed group | Visible exactly once |
| Bootstrap | Second device | Sees complete canonical records only |
| Offline | Active-mode commercial command | No final local effect before trusted acceptance |
| Outage | Functions unavailable | Safe error/pending state; no browser commercial write fallback |
| Rollback | Rules locked, Functions unavailable | Active mode disabled; Rules remain locked |
| Compatibility | Old browser attempts direct issue/cancel | Commercial transition and movement both denied |
| Logging | Error and audit logs | No token, UID, raw accountId, or credentials |

## Toolchain Gates

- Root `git diff --check`.
- Root TypeScript and production build.
- Functions build and unit tests under Node 22.
- Functions/RTDB emulator suites for membership, App Check context, timezone,
  allocation, publication, authority Rules, exact retry, conflict, and
  concurrency.
- TEST browser smoke on approved desktop and phone.
- Console errors, page exceptions, and unexpected network failures documented
  only from real observed evidence.

## Stop Conditions

Stop deployment on any failed Auth, App Check, account isolation, timezone,
commercial authority, atomic publication, retry, Node 22, build, emulator, or
device gate. Do not repair by weakening Rules or enabling generic client
commercial writes.
