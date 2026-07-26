# Trusted Commercial Route Contract

## Exact Trusted Actions

- Invoice issue: `stockMovements:append:trustedInvoiceIssue`
- Invoice cancellation: `stockMovements:append:trustedInvoiceCancellation`
- InvoiceReturn execution:
  `stockMovements:append:trustedInvoiceReturnExecution`

These actions are persisted in durable group members using the stable
commercial identities prepared by V1-SYNC-007A and V1-SYNC-007B.

## Browser Runtime

All three trusted capabilities are absent.
All three trusted transports are absent.
There is no generic StockMovement capability or transport fallback.

The generic repository also rejects both commercial movement types before
enqueue. Commercial group intent may exist locally in active-mode harnesses,
but browser cloud dispatch remains blocked as a whole.

## Required References

- Issue requires command, Invoice, and Invoice-line identities.
- Cancellation requires command, Invoice, Invoice-line, and original
  sale-deduction identities.
- Return execution requires command, InvoiceReturn, Return-line, and original
  sale-deduction identities.

Browser-supplied fields such as `trusted`, `publisher`, or `isAdmin` grant no
authority.

## Readiness

ACTIVE COMMERCIAL COMMAND ROUTING: NOT YET OPERATIONAL.

No operational Functions handler was registered in this mission.
