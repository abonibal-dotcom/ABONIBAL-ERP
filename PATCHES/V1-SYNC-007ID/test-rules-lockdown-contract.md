# TEST Rules Lockdown Contract

## Local Rule Change

The local `database.test.rules.json` StockMovement create rule now denies
authenticated clients when:

- `data.type == sale_deduction`; or
- `data.type == sale_return`.

Membership, path/account identity, record identity, envelope validation, and
append-only restrictions remain in force.

The rule does not trust client-writable metadata. Spoofed trusted/Admin/source
fields remain denied.

## Emulator Evidence

- Opening balance create: PASS.
- Manual adjustment create: PASS.
- Reversal create: PASS.
- Sale deduction create: DENIED.
- Sale return create: DENIED.
- Spoofed trusted metadata: DENIED.
- Foreign account: DENIED.
- Unauthenticated: DENIED.
- Update/delete: DENIED.
- Admin-context synthetic commercial publication: PASS.
- Receipt/allocation/number/publication client writes: DENIED.

Master-data, Invoice, InvoiceReturn, and StockMovement regression rules all
passed.

## Deployment Boundary

Database Rules deployment: NO.

The deployed TEST rule state was not modified or revalidated with a live
write. Therefore the local lockdown is proven only in Emulator until a
separate coordinated TEST rules deployment mission.
