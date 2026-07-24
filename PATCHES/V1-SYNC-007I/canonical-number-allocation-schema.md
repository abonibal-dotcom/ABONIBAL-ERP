# Canonical Number Allocation Schema

## Scope

V1-SYNC-007I adds an internal trusted Functions foundation for final commercial
document numbers. It does not register a callable or operational command
handler.

## Canonical Root

`accounts/{accountId}/documentNumberAllocations/{documentType}`

The transaction root is the document-type subtree, never the account root.
Schema version `1` contains:

- `accountId` and `documentType`.
- A monotonically increasing root `revision`.
- `days/{businessDate}/lastSequence`.
- Immutable `allocations/{commandId}` evidence.

Each allocation binds the logical account, document and command types, command
and target IDs, request checksum, business date, timezone, sequence, formatted
number, trusted allocation timestamp, and canonical allocation checksum.

Supported types are `invoice` and `invoiceReturn`. Their authorized commands
and prefixes are respectively `invoice.issue` / `INV` and
`invoiceReturn.execute` / `RET`. UUID/domain record identity remains separate
from the displayed commercial number.

Firebase UID is not present in the schema and is never an `accountId`.
