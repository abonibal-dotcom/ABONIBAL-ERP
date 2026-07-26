# StockMovement Authority Classification

## Mission

V1-SYNC-007ID - Commercial StockMovement Trusted Authority Split Foundation

## Audited Types

| Type | Proven current source | Authority | Grouping | Cloud action |
| --- | --- | --- | --- | --- |
| `opening_balance` | Product opening-stock command and Inventory opening flow | Client | Product creation may group it; direct local flow remains supported | `openingBalance` |
| `manual_adjustment` | Inventory page/service | Client | Ungrouped | `manualAdjustment` |
| `reversal` | `InventoryService.reverseMovement` | Client | Ungrouped, deterministic append | `reversal` |
| `sale_deduction` | Invoice issue durable command | Trusted commercial only | Invoice + N movements | `trustedInvoiceIssue` |
| `sale_return` | Invoice cancellation durable command | Trusted commercial only | Invoice + N movements | `trustedInvoiceCancellation` |
| `sale_return` | InvoiceReturn execution durable command | Trusted commercial only | Return + N movements | `trustedInvoiceReturnExecution` |
| `purchase_receipt` | No current operational call site proven | Not configured | N/A | None |
| `purchase_return` | No current operational call site proven | Not configured | N/A | None |
| `correction` | Domain/API compatibility only; no current runtime call site proven | Not configured | N/A | None |
| `void` | Legacy read compatibility; immutable V2 uses reversal | Legacy/read-only | N/A | None |

The audit did not infer new authority from enum membership. Only current,
proven browser commands received exact client routes.

## Boundaries

- Firebase UID remains authentication/membership identity only.
- Logical `accountId` remains explicit and account scoped.
- `Product.quantity` is not inventory authority.
- StockMovement remains append-only; reversal creates a new record.
- No Payment, Cash, Ledger, Purchase, or accounting coupling was added.
