# Publication Proof Integration

The V1-SYNC-007H `CanonicalDocumentNumberProof` now carries:

- Schema and allocation identity.
- Logical account and document type.
- Authorized command type and target ID.
- Final document number, business date, timezone, and sequence.
- Request checksum and trusted allocation timestamp.
- Canonical allocation checksum.

`allocationToCanonicalDocumentNumberProof` projects persisted allocation
evidence without accepting client-selected numbering fields. The publication
checksum projection matches the allocator's canonical projection.

The Return publication boundary requires the allocation ID to equal its command
ID and binds account, type, command, target, request checksum, format, sequence,
date, timestamp, and checksum. A genuine allocator proof passes
`AtomicCommercialPublicationService`; tampered number, sequence, date,
timezone, checksum, account, or document type is rejected.

This is foundation integration only. No operational handler allocates or
publishes documents, and no client-supplied proof is trusted. Invoice issue
numbering integration remains future work.
