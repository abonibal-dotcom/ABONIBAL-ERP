# V1-SYNC-007J Concurrent Sale Inventory Gap

## Reproduction Model

Canonical available stock is 10.

Device A and Device B each hold a cache showing 10. Device A issues an Invoice
for 6 while Device B issues another Invoice for 6.

Both local validations pass. The command identities and movement IDs differ
because the Invoices differ. Without a shared trusted availability transaction,
both sets of deductions can be accepted and total sale deduction becomes 12.

`Concurrent overselling currently prevented canonically: NO`.

## Why Existing Controls Are Insufficient

| Control | What it proves | Why it does not stop 6 + 6 |
| --- | --- | --- |
| Local availability validation | One cache had enough stock when checked | Two caches can read the same stale 10 |
| Invoice revision/CAS | One Invoice follows its expected revision | Different Invoices do not share a CAS record |
| Deterministic movement create-if-absent | One command cannot duplicate its own line movement | A and B have different deterministic IDs |
| Durable group ordering | Members of one command are recoverable and ordered | It does not arbitrate two groups |
| Atomic publication | One command can become visible as one write set | Two valid write sets can each publish |
| RTDB Rules | Shape, membership, and lifecycle transitions can be enforced | Rules cannot aggregate arbitrary sibling movements transactionally |
| Auth/App Check | Caller and application integrity gates | They do not allocate scarce stock |
| Command receipt | Exact retry and command-ID conflict | A and B use different command IDs |

## Required Invariant

For every Product in one Invoice issue:

```text
projectedAvailableBefore - requestedQuantity >= 0
```

The validation and reservation of all Invoice lines must occur in one trusted
transaction. Either every Product reservation is accepted or none is written.

The transaction must also bind:

- logical account ID;
- Invoice ID and expected revision/checksum;
- stable Invoice line IDs;
- Product IDs and quantities;
- command ID `invoice-issue-{invoiceId}`;
- canonical request checksum;
- aggregate revision;
- immutable reservation evidence.

## Recommended Transaction Boundary

Use one account-scoped authority root:

```text
accounts/{accountId}/commercialInventoryAuthority
```

Suggested children:

```text
products/{productId}
saleReservations/{commandId}
invoiceCoordination/{invoiceId}
```

The issue reservation transaction runs at the common
`commercialInventoryAuthority` root. This is intentionally broader than a
per-Product transaction so a multi-Product Invoice is all-or-nothing.

Trade-off: commands for the same account contend on one root. This is accepted
as the conservative V1 baseline. It avoids partial reservations and distributed
lock recovery. A later measured scalability mission may shard the authority
only after preserving the same atomic invariant.

## Reservation States

Recommended evidence states:

- `processing`: quantities reserved; no final publication claim.
- `committed`: exact commercial publication marker and movements exist.
- `conflict`: preserved evidence; no silent overwrite.

No client may create, release, alter, or repair a reservation. Automatic expiry
must not return stock without proving that publication cannot still complete.
Trusted recovery either completes the same command or raises an operator-visible
conflict.

## Exact and Conflicting Retry

- Same command ID plus same canonical checksum: return the existing reservation,
  receipt, and final publication without another decrement.
- Same command ID plus different payload/checksum: conflict.
- Same movement ID plus different payload: conflict.
- Timeout after commit: lookup/retry returns the same accepted result.

## Publication Relationship

Reservation occurs before document-number allocation and before final
publication. Final publication must atomically write:

- issued Invoice;
- deterministic `sale_deduction` movements;
- accepted receipt;
- commercial commit marker;
- reservation commit evidence;
- projection evidence linked to each movement.

The availability debit happens once at reservation. Publication changes its
classification from reserved to committed without debiting it again.

An aggregate-only terminal state is forbidden. A processing reservation may
exist temporarily, but it must retain enough immutable evidence for exact
recovery.
