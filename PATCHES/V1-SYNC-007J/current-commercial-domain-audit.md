# V1-SYNC-007J Current Commercial Domain Audit

## Audit Scope

This audit is read-only. It reviews the local sales and inventory domain,
durable browser groups, trusted Functions foundations, and TEST-only rule
artifacts at base tag
`v1-sync-007id-commercial-stockmovement-trusted-authority-split-foundation`.

No runtime source, Functions source, Database Rules, or Firebase environment
was changed.

## Current Domain Facts

### Invoice

- Lifecycle: `draft -> issued -> cancelled`.
- Drafts are revisioned and mutable; physical deletion is draft-only locally.
- Issued and cancelled records are immutable except for the explicit
  `issued -> cancelled` transition.
- Invoice IDs are stable and independent of human numbers.
- Invoice line IDs are stable and persisted.
- Issue command identity: `invoice-issue-{invoiceId}`.
- One deterministic `sale_deduction` is intended per line:
  `sale-{invoiceId}-{invoiceLineId}`.
- Cancellation command identity: `invoice-cancel-{invoiceId}`.
- One deterministic cancellation `sale_return` is intended per line:
  `invoice-cancel-return-{invoiceId}-{invoiceLineId}`.

### InvoiceReturn

- Lifecycle: `recorded -> executed`.
- Recorded Returns are revisioned and mutable.
- Executed Returns are immutable and have no hard-delete path.
- Return and line IDs are stable.
- Execution identity: `invoice-return-execute-{returnId}`.
- One deterministic `sale_return` is intended per Return line:
  `invoice-return-{returnId}-{returnLineId}`.
- Execution requires the referenced Invoice to be `issued`.
- Local cumulative validation counts Return quantities already present for the
  Invoice line. The current service includes recorded and executed Returns in
  that local total.

### Inventory

- Current quantity is derived by summing `StockMovement.quantityDelta`, with
  legacy void semantics handled by `stockMovementInventoryEffect`.
- `Product.quantity` is not consulted as inventory authority.
- There is no warehouse or location dimension in Product, StockMovement,
  Invoice line, or availability APIs.
- Actual movement types are:
  `opening_balance`, `manual_adjustment`, `purchase_receipt`,
  `sale_deduction`, `sale_return`, `purchase_return`, `correction`, `void`,
  and `reversal`.
- New immutable movements use ledger semantics version 2.
- Reversal is a new deterministic movement, not an edit of the original.

## Current Stock Validation

`IssueInvoiceDurableCommandService` and the disabled-mode `InvoiceService`
aggregate requested quantities by Product and call
`InventoryService.checkAvailabilityBatch`.

That service compares requested quantity with the local quantity derived from
the account-scoped StockMovement repository. Invoice issue is rejected when
the locally visible quantity is insufficient.

The check is:

- account-scoped;
- aggregated by Product across Invoice lines;
- based on StockMovement, not `Product.quantity`;
- local to one device/cache;
- not a canonical server transaction.

## Current Negative-Inventory Policy

The domain has no single explicit owner-configurable negative-inventory policy.

- Invoice issue rejects locally insufficient stock.
- Manual adjustment accepts any finite non-zero signed delta.
- The manual flow does not validate the resulting aggregate against zero.
- Reversal applies the exact opposite delta and may also reduce current stock.
- No setting enables or disables negative inventory globally.

Therefore:

`Negative inventory explicitly allowed: NOT DEFINED`.

The observed commercial behavior is conservative, but non-commercial movement
paths can still produce a negative derived quantity.

## Current Cancellation and Return Interaction

Current Invoice cancellation:

- requires an issued Invoice;
- does not inspect InvoiceReturn records;
- does not inspect return-allocation reservations or commits;
- creates a full-quantity `sale_return` for every Invoice line.

For an Invoice issued for 10 units with an executed Return of 4 units,
cancellation currently restores another 10 units. The combined restoration is
14 units against the original sale deduction of 10. This is a real domain gap
for cancellation-after-Return.

A recorded Return may remain after cancellation. Its later execution is
rejected because the Invoice is no longer issued.

## Durable and Trusted Foundations

- Browser durable groups exist for issue, cancellation, and Return execution.
- Complete local intent is captured before active-mode local application.
- Stable identities prevent duplicate effects for an exact retry of the same
  command.
- Commercial browser cloud dispatch is blocked.
- Trusted command receipt claim/lease/idempotency exists.
- Canonical Return allocation reservation and commit exist.
- Atomic Return publication foundation exists.
- Canonical Invoice/Return number allocation exists.
- Canonical account timezone provider exists.
- Browser App Check bootstrap exists.
- Trusted commercial StockMovement authority split exists.
- Runtime operational trusted handlers registered: `0`.

These foundations do not provide canonical sale-stock allocation for two
different Invoice commands.

## Cloud and Rule State

- Client-authorized movement actions:
  `openingBalance`, `manualAdjustment`, `reversal`.
- Trusted-only commercial actions:
  `trustedInvoiceIssue`, `trustedInvoiceCancellation`,
  `trustedInvoiceReturnExecution`.
- Generic StockMovement append capability/transport: absent.
- Local TEST Rules deny client `sale_deduction` and `sale_return`.
- Local Invoice Rules still describe direct client draft-to-issued and
  issued-to-cancelled transitions.
- Local InvoiceReturn Rules allow recorded create/update only and deny execute.
- No Rules from this audit were changed or deployed.

## Proven Limits

- Same-command retry safety: present.
- Different-command stock contention safety: absent.
- Multi-line canonical all-or-nothing sale reservation: absent.
- Cancellation versus Return allocation coordination: absent.
- Canonical inventory availability projection: absent.
- Operational timezone record: not provisioned.
- TEST App Check Console proof: not proven.
- Migration, bootstrap verification, and owner cutover: not performed.
