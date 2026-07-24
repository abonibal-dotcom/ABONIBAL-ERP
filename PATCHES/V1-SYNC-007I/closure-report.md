# V1-SYNC-007I Closure Report

## Mission

- Name: V1-SYNC-007I - Canonical Commercial Document Number Allocation
- Classification: Trusted Backend / Canonical Numbering / Multi-Device Uniqueness
- Base tag: `v1-sync-007h-atomic-commercial-publication-visibility-foundation`
- Branch: `v1/sync-007i-canonical-commercial-document-number-allocation`
- Firebase scope: TEST Emulator only

## Implementation

The mission adds `CanonicalDocumentNumberAllocationService`,
`FirebaseDocumentNumberAllocationRepository`,
`AccountBusinessTimezoneProvider`, a deterministic formatter, transaction
evaluator, schema types, and focused test support.

The canonical transaction root is
`accounts/{accountId}/documentNumberAllocations/{documentType}`. Schema version
`1` atomically persists the account/type/day counter and immutable
command-bound allocation evidence. `invoice.issue` produces
`INV-YYYYMMDD-NNNN`; `invoiceReturn.execute` produces
`RET-YYYYMMDD-NNNN`.

Exact retry, including after date rollover, returns the original allocation
without increment. Conflicting retry stops without overwrite. Concurrent
transactions provide unique contiguous sequence allocation; Invoice,
InvoiceReturn, and account counters remain isolated.

V1-SYNC-007H proof types and validation received only the minimal fields needed
to consume real allocator evidence. No browser source, operational repository,
rules, callable, handler, transport, or capability was changed.

## Safety and Deferred Gates

- Canonical account timezone source: not configured; strict injected provider
  and **ACCOUNT BUSINESS TIMEZONE CONFIGURATION GATE** documented.
- App Check deployment proof: pending.
- Direct client commercial StockMovement creation: ALLOWED IN TEST.
- Trusted commercial StockMovement Rules gate: PENDING.
- Invoice/InvoiceReturn operational handlers: absent.
- Functions, Rules, and Hosting deployment: none.
- Existing records scanned/changed: `0`.
- Migration/backfill: `NONE`.
- Production touched: NO.

These gates prevent operational registration, deployment, and multi-device
cutover. The foundation does not claim gap-free numbering; it guarantees no
duplicate allocation within its trusted transaction contract.

## Validation

- `git diff --check`: PASS.
- Functions TypeScript/build: PASS.
- Functions unit suite: PASS, 74/74.
- Numbering Emulator: PASS, 8/8.
- Receipt/allocation/publication Emulator regressions: PASS, 3/3, 9/9, 7/7.
- Browser and shared sync regressions: PASS.
- Operational live RTDB writes/listeners: `0 / 0`.
- Commercial side effects: `0`.

## Final Result

**ACCEPTED LOCALLY - READY FOR ARCHITECT REVIEW**

Operational use remains blocked by the account business-timezone configuration,
App Check, and trusted commercial StockMovement Rules gates.
