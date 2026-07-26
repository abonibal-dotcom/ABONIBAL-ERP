# V1-SYNC-007J Canonical Inventory Availability Options

## Non-Negotiable Authority

StockMovement remains the legal inventory source of truth. Any aggregate or
reservation is a transactional availability projection, not a mutable balance
replacement.

The canonical derived quantity is the sum of immutable movement effects for
the Product. The model uses actual signed `quantityDelta` values and supports
the current movement types without assigning invented financial semantics.

## Option Comparison

| Option | Concurrency | Multi-line atomicity | Recovery and cost | Decision |
| --- | --- | --- | --- | --- |
| A. Per-Product aggregate transaction | Correct for one Product | No common transaction across Products | Low contention, but distributed partial reservation recovery required | Reject for V1 |
| B. Reservation evidence plus aggregates | Correct when one common root is used | Yes | Strong retry/recovery evidence; bootstrap required | Core recommendation |
| C. Transaction re-reads every StockMovement | Potentially correct at a very broad root | Possible but expensive | Transaction size grows with ledger; high retry and validation cost | Reject |
| D. Per-Invoice sale allocation | Stops duplicate issue of one Invoice | Does not arbitrate different Invoices | Simple but does not solve overselling | Reject |
| E. Per-Product/location allocation subtree | Correct per shard | Distributed coordination needed | Future-friendly, but there is no location dimension today | Defer |
| F. Trusted serialized account queue | Correct if strictly serialized | Yes | Operational queue and stuck-worker complexity; limits throughput | Fallback only |
| G. Common authority root with reservation evidence and ledger reconciliation | Correct | Yes | Account-level contention, deterministic recovery, verifiable bootstrap | Recommend |

## Recommended Model

Use a hybrid reservation/projection model under:

```text
accounts/{accountId}/commercialInventoryAuthority
```

Each Product projection contains:

- Product ID;
- projected on-hand quantity;
- reserved sale quantity;
- available quantity;
- projection revision;
- last verified ledger checkpoint;
- canonical projection checksum.

Each command reservation contains:

- command ID;
- Invoice ID;
- request checksum;
- stable line/member allocations;
- Product ID and quantity for each line;
- source Invoice revision/checksum;
- status;
- created/updated timestamps from trusted time;
- committed publication ID and evidence checksum when completed.

## Projection Invariants

```text
available = projectedOnHand - reservedSaleQuantity
```

`projectedOnHand` must equal the verified StockMovement ledger sum at its
checkpoint. A final published movement changes the projection by exactly its
immutable `quantityDelta`.

For current movement types, projection changes follow the movement's signed
effect. No caller may infer a sign from a label and no client may edit the
projection directly.

Every projection change must reference immutable evidence:

- StockMovement ID and checksum for committed changes; or
- command ID and reservation checksum for processing sale reservations.

Malformed state, missing evidence, duplicate evidence with a different
checksum, or ledger/projection mismatch results in conflict. Silent repair is
forbidden.

## Negative Inventory Recommendation

For trusted commercial issue, reject a reservation that would make available
stock negative. This is a recommendation requiring owner approval, not a
policy silently introduced by this audit.

Manual negative adjustments and reversal can currently produce a negative
local quantity. Before active cutover, their policy must be aligned with the
same authority. The recommended baseline rejects any non-commercial command
that would violate the approved floor unless a later explicit owner policy
allows negative stock.

## Manual Adjustment and Reversal

The current active cloud model lets the client publish exact
`manualAdjustment` and `reversal` actions. That cannot remain the final active
model if availability is a canonical transaction projection:

- a negative adjustment can race an issue reservation;
- a reversal can increase or decrease stock;
- publishing movement and projection in separate commands can diverge.

Before commercial cutover, both commands must enter the same trusted
projection-aware transaction/publication contract, or be disabled in active
mode. Disabled mode retains current local behavior.

This is an explicit additional implementation gate; V1-SYNC-007J does not
expand trusted runtime scope.

## Opening Stock

Existing Product/opening groups remain local and client-cloud-capable today.
They cannot create a canonical availability baseline implicitly.

Bootstrap must derive opening and all later effects from canonical
StockMovements. After cutover, opening stock must publish its immutable
movement and projection evidence through the same authority contract. Exact
retry uses `opening-{productId}` and must not add the opening quantity twice.

`Product.quantity` is never a bootstrap source.

## Future Purchase Movements

`purchase_receipt` and `purchase_return` are currently legacy/unconfigured.
The projection schema must accept future immutable movement evidence and signed
deltas for those types without redesigning Product authority.

No Purchase route, transport, or integration is approved or implemented here.

## Bootstrap Verification

Before activation:

1. Read canonical StockMovement envelopes through trusted tooling.
2. Validate account/path identity, immutable IDs, schema, and checksums.
3. Derive Product totals deterministically.
4. Build the projection and checkpoint without deleting source data.
5. Compare Product counts, movement counts, IDs, hashes, and derived totals.
6. Prove no unresolved commercial processing state exists.
7. Record owner-approved migration and cutover evidence.

Any mismatch blocks activation.
