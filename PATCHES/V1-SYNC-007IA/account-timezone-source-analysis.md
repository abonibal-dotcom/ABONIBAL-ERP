# Account Business Timezone Source Analysis

## Current Source

There is no canonical, logical-account-scoped business timezone in the
operational data model.

`Config.store.timezone` is currently hardcoded as `Asia/Baghdad`. It is not
account-scoped, persisted, revisioned, audited, or read by trusted Functions.
It must not be used by canonical document-number allocation.

V1-SYNC-007I provides only the strict
`AccountBusinessTimezoneProvider` interface and test providers. Missing and
invalid values already fail without a device-locale, UTC, UID, or hardcoded
fallback.

## Options

| Option | Assessment |
| --- | --- |
| Existing account settings | No such account/store settings repository exists |
| Existing account profile | No suitable canonical profile record exists |
| Trusted-only configuration path | Smallest safe addition and recommended |
| Device/browser locale | Rejected because devices can disagree |
| Command-supplied timezone | Rejected because a caller can change numbering date |

## Recommended Canonical Path

Use:

`accounts/{accountId}/settings/businessTimezone`

The value should be a revisioned record containing at least:

- `value`: a valid IANA timezone name.
- `revision`: positive integer with exact increment.
- `updatedAt`: trusted server timestamp.
- `updatedByCommandId`: stable trusted update identity.

Write an append-only audit event in the same trusted update:

`accounts/{accountId}/settingsAudit/{eventId}`

The logical `accountId` remains independent from Firebase UID. The existing
Firebase account mapping and membership model remain the identity boundary.

## Authority and Validation

- Read authority: trusted Functions; an account member may receive a safe
  display value only if needed by future UI.
- Write authority: owner/admin-only trusted command.
- Direct ordinary-client write: denied.
- Self-provisioning or UID-derived account ownership: denied.
- Value validation: trim, reject placeholders, and prove
  `Intl.DateTimeFormat` accepts the IANA timezone.
- Missing value: block with `ACCOUNT_BUSINESS_TIMEZONE_REQUIRED`.
- Invalid value: block with `ACCOUNT_BUSINESS_TIMEZONE_INVALID`.
- Default/fallback: none.

The current RTDB membership map is boolean and does not prove owner/admin role.
The implementation mission must identify a trusted role source before exposing
the update command.

## Command Processing Contract

1. Resolve membership and logical account.
2. Read and validate the canonical timezone.
3. Capture timezone, timezone revision, and trusted server time when the
   command is claimed or allocated.
4. Persist timezone and business date in the allocation proof.
5. Exact retry reuses the persisted allocation even after a timezone change or
   date rollover.

A timezone change affects future commands only. It never rewrites historical
documents, allocations, counters, proofs, or business dates. A command already
processing continues with its captured timezone revision; a conflicting
configuration change cannot silently alter that command.

## Rules Versus Trusted Validation

RTDB Rules can enforce membership, path/account consistency, direct-client
write denial, required shape, and revision increments. Rules cannot reliably
validate the complete IANA database, owner/admin business authority, audit
semantics, or command-time capture. Those checks belong in trusted Functions.
