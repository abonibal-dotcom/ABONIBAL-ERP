# Canonical Account Business Timezone Record Schema

## Path and Identity

The canonical record path is:

`accounts/{accountId}/settings/businessTimezone`

The setting identity is the logical `accountId` plus the fixed
`businessTimezone` key. Firebase UID is not part of the operational identity
and is never accepted as an account fallback.

## Schema

Schema version `1` is a record envelope:

```text
{
  schemaVersion: 1,
  accountId,
  timezone,
  revision,
  createdAt,
  updatedAt,
  sourceCommandId,
  requestChecksum,
  checksum
}
```

- `timezone` is the exact validated IANA value.
- `revision` is `1` on create and increments by exactly one on update.
- `createdAt` and `updatedAt` are injected trusted timestamps.
- `sourceCommandId` is a stable, key-safe trusted command identity.
- `requestChecksum` binds schema, account, timezone, and command identity.
- `checksum` binds every record field except itself.

Canonical JSON sorts object keys before SHA-256 calculation, so field ordering
does not affect either checksum.

## Create and Update Contract

Create requires an absent record and `expectedRevision = 0`. The persisted
revision is `1`.

Update requires a present valid baseline and an exact expected revision. It
preserves `accountId`, setting identity, and `createdAt`; revision increments
once and `updatedAt` comes from the trusted clock.

An exact retry with the same command identity, timezone, and request checksum
returns `exactMatch` without a write or revision increment. Reusing the command
identity with different content returns
`ACCOUNT_BUSINESS_TIMEZONE_COMMAND_CONFLICT`. A stale expected revision returns
`ACCOUNT_BUSINESS_TIMEZONE_REVISION_CONFLICT`.

No delete, tombstone, fallback, auto-seed, migration, or historical rewrite is
defined by this foundation.

## Validation Outcomes

- Missing record:
  `ACCOUNT_BUSINESS_TIMEZONE_NOT_CONFIGURED`.
- Invalid timezone:
  `ACCOUNT_BUSINESS_TIMEZONE_INVALID`.
- Corrupt schema, account identity, revision, timestamps, request checksum, or
  record checksum: `ACCOUNT_BUSINESS_TIMEZONE_STATE_CONFLICT`.

The record stores no Auth token, App Check token, secret, device locale,
browser locale, or browser timezone.
