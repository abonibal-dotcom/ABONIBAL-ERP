# V1-SYNC-007J Cancellation and Return Interaction Contract

## Current Behavior

For an issued Invoice quantity of 10 with an executed Return quantity of 4,
the current cancellation service creates a cancellation `sale_return` for 10.
It does not read InvoiceReturn records or canonical return-allocation state.

The resulting inventory restoration is 14 against an original deduction of
10. Current deterministic IDs prevent the same cancellation from running
twice, but they do not prevent this cross-command double restoration.

After cancellation, new or recorded Return execution is rejected because the
Invoice is no longer issued. A terminal accepted retry of a Return that was
already published must remain an idempotent receipt lookup.

## Policy Options

| Policy | Benefit | Risk |
| --- | --- | --- |
| Deny cancellation after any executed Return | Simple, auditable, no net-quantity ambiguity | User must use a later explicit commercial correction flow |
| Restore only `issued - executed returns` | Supports net cancellation | Requires one canonical transaction with all Return state and careful race handling |
| Reverse Return records first | Produces an explicit chain | Current Return lifecycle has no reversal/cancellation contract |
| Restore full issue and compensate elsewhere | Preserves cancellation shape | Double inventory restoration until compensation; not acceptable |

## Recommendation

Require owner approval for the following conservative V1 rule:

**Invoice cancellation is denied after any executed Return.**

The cancellation command restores the full issued quantity only when canonical
committed/executed Return quantity is exactly zero for every line.

This avoids inventing a Return reversal lifecycle and keeps cancellation
movement identity deterministic:

```text
invoice-cancel-return-{invoiceId}-{invoiceLineId}
```

Cancellation quantity is the issued line quantity, guarded by canonical proof
that committed returned quantity is zero. It is never calculated from a client
cache.

## State Matrix

| Return condition | Cancellation recommendation | Reason |
| --- | --- | --- |
| No Return record/allocation | Accept if Invoice is issued and inventory reservation succeeds | No cross-command effect |
| Recorded Return, no execution receipt/reservation | Allow cancellation; Return remains recorded but becomes non-executable because Invoice is cancelled | No inventory effect exists |
| Return receipt `processing` | Retryable block | Trusted recovery owns the command |
| Processing allocation reservation | Retryable block | Client must not release it |
| Allocation committed, publication incomplete | Retryable block and recover Return publication | Cancellation cannot race Phase B |
| Executed/published Return | Reject cancellation | Prevent double restoration |
| Rejected Return, no reservation | Does not block | No effect was reserved |
| Conflicted Return with durable evidence | Block for operator review | State cannot be assumed effect-free |

## Transaction Boundary

Cancellation must serialize with Return allocation and publication state. The
trusted transaction must read and bind:

- current issued Invoice revision/checksum;
- return-allocation reservations and commits for the Invoice;
- commercial receipt and commit-marker state;
- inventory authority projection;
- stable cancellation command identity/checksum.

A processing/committed Return cannot be cancelled or ignored. Recovery of that
Return command has priority.

## Recorded Return Race

A quiescent recorded Return has no inventory effect. Cancellation may proceed,
but later execution must reject against the canonical cancelled Invoice.

To prevent a stale execution from passing concurrently:

- cancellation establishes an Invoice coordination barrier in the trusted
  transaction;
- Return reservation checks the same barrier before allocation;
- a Return reservation already processing causes cancellation to block;
- direct client recorded create/update may not create executed state.

The recorded record is retained for audit; no hard delete or silent rewrite is
introduced.

## Exact Retry Rules

- Exact cancellation retry returns the same cancelled Invoice, movements,
  receipt, and marker.
- Same cancellation identity with a different reason or payload conflicts.
- A new Return execution after cancellation is rejected.
- A retry of an already accepted Return returns its existing accepted receipt,
  even if a later lifecycle state is observed; it does not publish again.
- A timed-out processing Return is recovered before cancellation is reconsidered.

## Audit Requirements

Tests must prove:

- executed Return + cancellation is rejected;
- processing Return + cancellation is retryably blocked;
- cancellation and Return reservation cannot both win;
- cancellation exact retry adds zero movements;
- new Return after cancellation adds zero movements;
- accepted Return retry after cancellation adds zero movements;
- original issued Invoice and Return records remain immutable.
