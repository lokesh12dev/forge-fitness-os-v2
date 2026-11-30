# Coaching and marketplace security

## Boundaries

- Better Auth verifies credentials and manages session cookies. A database
  role is required for business access. The business login route associates
  that role with the current database session for up to 12 hours. Owners and
  admins must complete a fresh authenticator challenge. Client sessions
  alone do not grant business access.
- Chat queries check both participant membership and the current coach role.
  Guests, other users and admins have no implicit conversation access.
  Administrative record access, abuse moderation and encrypted media are
  still pending. There is no claim of end-to-end encryption.
- The client must explicitly confirm a coach's estimate. The original
  portion and nutrient values are saved with the card and never recalculated
  from later catalog changes. Confirmation creates one food log in the same
  database transaction as the confirmation marker.
- Marketplace drafts are unreadable publicly. Owners can edit and check in
  visitors only for their listings. Admin approval is a separate action.
  Booking capacity and deduplication are enforced in one write. Review
  eligibility requires a checked-in reservation belonging to the author.

## Threats and release gates

| Threat | Implemented control | Remaining work |
| --- | --- | --- |
| Role spoofing | Server-managed role, session grant, MFA for sensitive roles | Distributed throttling, durable security audit and provisioning workflow |
| Conversation disclosure | Per-query membership, no-store APIs, revocation | Consent ledger, browser queue encryption, moderation, retention and export |
| Send replay or spam | Unique request key, DB rate cap per sender | Push, multi-device delivery and load testing |
| Booking oversell | Capacity check in atomic SQL statement, unique slot/member pair | Independent concurrency and load verification against the chosen production DB |
| Misleading prices | Store a price on each visit slot, pay-at-gym flow | Online payment, tax invoicing, refunds and provider reconciliation |
| Unlicensed media | Exercise feed requires an explicitly configured HTTPS origin | Confirm asset-level rights and implement upload, captions and transcoding |

On incident, revoke the business assignment or coaching link as appropriate,
rotate affected credentials, preserve access logs, and follow the published
privacy and incident process once approved.
