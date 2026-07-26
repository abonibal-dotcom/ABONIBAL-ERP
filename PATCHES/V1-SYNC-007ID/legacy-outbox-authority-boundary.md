# Legacy Outbox Authority Boundary

Legacy StockMovement outbox records without `cloudAction` remain readable
through the existing normalization contract.

They are not:

- rewritten;
- assigned a route;
- re-checksummed;
- migrated;
- backfilled;
- auto-enqueued;
- uploaded automatically.

Because the runtime no longer registers generic `stockMovements:append`,
legacy operations without `cloudAction` are cloud blocked. This includes
legacy commercial operations, which cannot dispatch through either the
capability registry or transport registry.

Existing operation IDs and write-set checksums are unchanged. V1-SYNC-007DA
continues to treat a changed `cloudAction` under the same operation identity as
a durable conflict.

Any future repair or route assignment requires a separate, owner-approved,
non-destructive migration mission.
