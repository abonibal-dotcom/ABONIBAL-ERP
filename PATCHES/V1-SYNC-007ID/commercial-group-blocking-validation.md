# Commercial Group Blocking Validation

## Invoice Issue

- Invoice member: existing Invoice lifecycle operation.
- Movement members:
  `stockMovements:append:trustedInvoiceIssue`.
- Trusted movement capability/transport: ABSENT/ABSENT.
- Whole group cloud capable: NO.
- Invoice transition dispatch: 0.
- Sale-deduction dispatch: 0.

## Invoice Cancellation

- Invoice member: existing cancellation lifecycle operation.
- Movement members:
  `stockMovements:append:trustedInvoiceCancellation`.
- Trusted movement capability/transport: ABSENT/ABSENT.
- Whole group cloud capable: NO.
- Cancellation dispatch: 0.
- Sale-return dispatch: 0.

## InvoiceReturn Execution

- Return member: `invoiceReturns:update:execute`.
- Movement members:
  `stockMovements:append:trustedInvoiceReturnExecution`.
- Execute capability/transport: ABSENT/ABSENT.
- Trusted movement capability/transport: ABSENT/ABSENT.
- Whole group cloud capable: NO.
- Commercial movement leak: 0.

## Product Opening Stock

- Product sequence: 1.
- Opening movement sequence: 2.
- Movement route: `stockMovements:append:openingBalance`.
- Exact Product and opening capabilities: PRESENT.
- Group cloud capable: YES, subject to existing local-completion and ordering
  gates.
- `Product.quantity` authoritative: NO.

The shared group gate requires every required member to be cloud capable, so a
commercial StockMovement cannot escape independently.
