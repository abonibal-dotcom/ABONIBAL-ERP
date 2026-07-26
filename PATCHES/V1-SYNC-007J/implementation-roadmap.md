# V1-SYNC-007J Recommended Implementation Roadmap

This is the minimum conservative sequence. Each mission remains independently
reviewed and locally validated. No mission implies deployment unless stated.

## V1-SYNC-007JA

**Canonical Sale Inventory Reservation Foundation**

- Scope: Functions domain, repository, transaction evaluator, projection and
  immutable reservation evidence; non-commercial movement interaction
  contracts.
- Browser: none.
- Rules: local/emulator design only if required; no deployment.
- Tests: multi-Product all-or-nothing, 6+6 contention, exact/conflicting retry,
  corruption, opening/manual/reversal interaction.
- Stop gates: owner approval of COMEXEC-001 through COMEXEC-009 and COMEXEC-014.
- Deployment: NO.

This mission must also decide and prepare the active-mode route for opening
stock, manual adjustment, and reversal. Commercial activation remains blocked
until all inventory-affecting commands update the same projection authority.

## V1-SYNC-007JB

**Trusted Invoice Issue Internal Execution Foundation**

- Dependency: 007JA.
- Scope: canonical draft validation, sale reservation composition, number
  allocation, deterministic movement plan, atomic publication plan.
- Runtime registration: none.
- Browser/Rules: none.
- Tests: stock contention, multi-line atomicity, timeouts, exact/conflicting
  retry, partial processing recovery.
- Deployment: NO.

## V1-SYNC-007JC

**Trusted Invoice Cancellation and Return Interaction Foundation**

- Dependencies: 007JA and existing Return allocation/publication foundations.
- Scope: cancellation barrier, Return-state inspection, deny-after-executed
  policy, processing/commit recovery, deterministic full restoration when
  returned quantity is zero.
- Runtime registration: none.
- Tests: cancellation versus processing/committed/executed Return, recorded
  Return behavior, exact/conflicting retry, zero double restoration.
- Deployment: NO.

## V1-SYNC-007JD

**Trusted InvoiceReturn Execution Handler Composition**

- Dependencies: 007JA, existing 007F through 007I foundations, and 007JC
  coordination contract.
- Scope: compose receipt, canonical validation, Return reservation, number
  allocation, allocation commit, projection evidence, atomic publication.
- Runtime registration: none.
- Tests: stale-device over-return, cancellation barrier, exact/conflicting
  retry, publication recovery.
- Deployment: NO.

## V1-SYNC-007JE

**Register All Trusted Commercial Handlers**

- Dependencies: 007JB, 007JC, 007JD.
- Scope: exact registration of `invoice.issue`, `invoice.cancel`, and
  `invoiceReturn.execute` together.
- Browser: none.
- Rules: unchanged.
- Tests: registry completeness, unsupported-command denial, no partial handler
  set, Node 22 Functions and Emulator suites.
- Operational activation: disabled.
- Deployment: NO.

## V1-SYNC-007JF

**Browser Trusted Commercial Command Gateway**

- Dependency: 007JE.
- Scope: active-mode trusted-first request, pending state, receipt lookup,
  cache-only canonical pull, disabled-mode compatibility.
- Browser commercial StockMovement dispatch: absent.
- Local active commercial groups: not created.
- Rules: unchanged in implementation mission.
- Tests: pending/rejected/conflict/accepted UX and reload recovery.
- Deployment: NO.

## V1-SYNC-007K

**TEST Provisioning, Coordinated Deployment, and E2E Validation**

- Dependencies: 007JA through 007JF and V1-SYNC-009 migration readiness.
- Provision: owner/admin TEST timezone and App Check external configuration.
- Deploy: TEST Functions, coordinated TEST Database Rules, then TEST Hosting.
- Migration: non-destructive verified TEST projection/bootstrap only.
- Validation: emulator, desktop, phone, restart, concurrency, security,
  rollback, and no production requests.
- Cutover: limited TEST account only after explicit owner approval.

## Why These Missions Stay Separate

- Inventory contention is a prerequisite for issue correctness.
- Cancellation policy must be accepted before code can choose quantities.
- Return execution composition depends on both the existing Return allocator
  and the new inventory projection.
- Operational handler registration is one atomic review point.
- Browser gateway must not precede trusted server completeness.
- Provisioning/deployment evidence belongs in a final TEST-only mission.

V1-SYNC-007J stops before V1-SYNC-007JA.
