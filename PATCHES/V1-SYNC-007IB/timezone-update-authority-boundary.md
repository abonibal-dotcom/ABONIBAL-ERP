# Timezone Update Authority Boundary

## Current Authority Audit

No canonical owner/admin authorizer exists in Functions.

- `accountMembers/{accountId}/{firebaseUid} = true` proves membership only.
- The browser Firestore account mapping has `owner` or `user`, but it is a
  session-mapping source, has no `admin` role, and is not a trusted Functions
  update-authority repository.
- No suitable custom claims, owner/admin role repository, or trusted
  authorization service was found.

The boolean membership record is explicitly not treated as owner/admin proof.

## Operational Consequence

- Canonical owner/admin source: `ABSENT`.
- Operational timezone update service: `NOT IMPLEMENTED`.
- Operational timezone update callable: `NOT REGISTERED`.
- Configuration update authority gate: `PENDING`.

The read/provider foundation remains safe and complete because it does not
grant update authority. `setForTrustedBootstrap` is an internal Admin
repository primitive, not an operational service and not callable from the
browser.

Before any operational update path is added, a separate approved mission must
define a canonical owner/admin authority source and prove:

- Owner allowed.
- Admin allowed.
- Ordinary member denied.
- Foreign account denied.
- Membership self-escalation denied.
- Audited update identity.

No success result for owner/admin authorization is claimed by V1-SYNC-007IB.
