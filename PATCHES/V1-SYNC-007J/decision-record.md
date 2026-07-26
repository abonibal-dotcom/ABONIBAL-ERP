# V1-SYNC-007J Decision Record

Every recommendation below is **OWNER APPROVAL REQUIRED**. None is implemented
by V1-SYNC-007J.

## COMEXEC-DEC-001 - Negative Inventory Policy

Recommendation: trusted Invoice issue must reject any reservation that would
make approved available stock negative. Align opening/manual/reversal active
paths with the same floor before cutover.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-002 - Canonical Sale Availability Model

Recommendation: use an account-scoped transactional availability projection
plus immutable reservation evidence.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-003 - Ledger Versus Aggregate Authority

Recommendation: StockMovement remains legal source of truth. The aggregate is
only a transaction index/projection and must reconcile to immutable movement
evidence.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-004 - Multi-Product Transaction Boundary

Recommendation: reserve all Invoice lines in one transaction at
`accounts/{accountId}/commercialInventoryAuthority`. Accept all or reject all.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-005 - Sale Reservation Identity and Model

Recommendation: reservation identity is `invoice-issue-{invoiceId}` and stores
Invoice/line/Product identities, quantities, source revision/checksum, request
checksum, status, projection revision, and commit evidence.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-006 - Reservation Retry

Recommendation: exact command/checksum retry returns existing evidence without
another debit; same identity with different payload/checksum conflicts.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-007 - Manual Adjustment Concurrency

Recommendation: manual adjustment must use the same projection-aware trusted
transaction in active mode or remain disabled. Independent client publication
cannot coexist with canonical sale availability.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-008 - Reversal Concurrency

Recommendation: reversal must use the same projection authority and preserve
its deterministic immutable movement. Independent active client publication
is blocked before cutover.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-009 - Opening Stock Bootstrap

Recommendation: bootstrap projection from verified canonical StockMovements;
after cutover, opening movement and projection evidence must be coordinated.
Never use `Product.quantity`.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-010 - Cancellation After Executed Returns

Recommendation: deny Invoice cancellation after any executed/published Return.
Use a future explicit correction lifecycle rather than net implicit reversal.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-011 - Cancellation Versus Processing Return

Recommendation: processing reservation or committed-unpublished Return
retryably blocks cancellation. Trusted recovery resolves it; clients cannot
release or edit allocation evidence.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-012 - Return After Cancellation

Recommendation: reject every new Return execution after cancellation. An exact
retry of a previously accepted Return returns the existing accepted receipt
without a new effect.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-013 - Cancellation Quantity

Recommendation: cancellation restores each full issued line quantity only
after canonical proof that committed/executed returned quantity is zero.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-014 - Cross-Command Transaction Boundary

Recommendation: use the common inventory authority root for inventory
reservation and an Invoice coordination barrier within it; overlap Return
allocation/cancellation checks through trusted transaction composition.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-015 - Trusted Issue Orchestration

Recommendation: security -> receipt -> canonical draft validation -> all-line
inventory reservation -> number allocation -> atomic Invoice/movements/
receipt/marker/projection publication.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-016 - Trusted Cancellation Orchestration

Recommendation: security -> receipt -> issued Invoice validation -> Return
state gate -> full restoration reservation -> atomic cancelled Invoice/
movements/receipt/marker/projection publication.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-017 - Trusted Return Orchestration

Recommendation: security -> receipt -> canonical records -> Return allocation
reservation -> number allocation -> allocation commit -> atomic executed
Return/movements/receipt/marker/projection publication.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-018 - Handler Registration

Recommendation: implement internal services separately, then register all
three exact handlers together. No partial deployed authority.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-019 - Browser Gateway

Recommendation: active mode submits one trusted request and waits/pulls
accepted state without local final apply; disabled mode retains current local
commands and durable groups.

Status: OWNER APPROVAL REQUIRED.

## COMEXEC-DEC-020 - Bootstrap, Migration, and Deployment

Recommendation: activation requires verified ledger-derived bootstrap,
V1-SYNC-009 counts/IDs/hashes and balance proof, timezone, App Check, complete
handlers/gateway, coordinated Rules, rollback proof, and explicit owner
cutover.

Status: OWNER APPROVAL REQUIRED.
