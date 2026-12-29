# Meridian Firestore Security Specification

## 1. Data Invariants
1. Every document lives under `/users/{userId}/...` and is strictly isolated to `request.auth.uid == userId` with `request.auth.token.email_verified == true`.
2. Every document enforces an immutable `ownerId` (or `uid` on profile) equal to `request.auth.uid` on create and unchanged on update.
3. Every single-document path variable is validated with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
4. Every string field enforces strict `.size()` upper bounds matching `firebase-blueprint.json`.
5. Every `create` validates exact required + allowed keys via `hasAll` and `hasOnly`, and every `update` validates `affectedKeys().hasOnly(...)` inside the validation wrapper.
6. All `createdAt` and `updatedAt` timestamps must match `request.time`.
7. Archived `DecisionEntry` items (`status == 'archived'`) and closed `CrmDeal` items (`stage == 'closed'`) reject further status mutations to enforce terminal state locking.
8. `ActivityEvent` records are append-only (no `update` allowed) and strictly owned by `request.auth.uid`.
9. `AutomationRule` enforces bounded `runCount` increments and strict `triggerType` enum validation.
10. `WorkspaceSettings` only permits document ID `org` and enforces valid `orgSlug` regex (`^[a-z0-9\-]+$`), `planTier`, `billingCycle`, and bounded `seatCount` (1..5000).
11. Verified owners may delete their own `/users/{userId}/profile/info` and `/users/{userId}/settings/org` documents to complete full account and data deletion.
12. Collaborative `/teams/{teamId}` workspaces are strictly isolated: zero public reads, bounded `memberUids` list (`1..20` entries, always containing `ownerId`), owner-only member management and team deletion, and master-gate membership checks on every `/teams/{teamId}/notes/{noteId}` operation.

## 2. Dirty Dozen Payloads (Must All Be Denied)
1. Unauthenticated read of `/users/u1/profile/info`.
2. Cross-user read of `/users/u2/ventureStates/v1` while signed in as `u1`.
3. Unverified email user writing `/users/u1/deals/d1`.
4. Shadow field injection (`isAdmin: true`) on `/users/u1/profile/info`.
5. Identity spoofing (`ownerId: 'u2'`) on `/users/u1/deals/d1`.
6. Client-forged timestamp (`createdAt: '2020-01-01'`) on `/users/u1/decisions/dec1`.
7. Oversized `thesisNotes` (5000 chars) on `/users/u1/ventureStates/v1`.
8. Invalid `ventureNumber: 999` (outside 1..67) on `/users/u1/ventureStates/v1`.
9. Poisoned path ID containing spaces or > 128 characters.
10. Modifying immutable `ownerId` or `createdAt` during an `update`.
11. Mutating an `archived` decision entry back to `open`.
12. Value poisoning `valueMillions: "one million"` (wrong type) on `/users/u1/deals/d1`.
13. Mutating an existing `ActivityEvent` document (append-only enforcement).
14. Setting invalid `orgSlug: "My Org!"` or `seatCount: 99999` on `/users/u1/settings/org`.
15. Writing `/users/u1/settings/arbitrary` instead of `docId == 'org'`.
16. Deleting `/users/u2/profile/info` or `/users/u2/settings/org` while signed in as `u1`.
17. Reading or listing `/teams/{teamId}` when `request.auth.uid` is not in `memberUids`.
18. Adding a 21st member to `/teams/{teamId}` or removing `ownerId` from `memberUids`.
19. Creating a `/teams/{teamId}/notes/{noteId}` note as a non-member or with spoofed `authorId`.
20. Calling `GET /api/auth/session` or `POST /api/gemini/form-questions` without a valid verified Firebase ID token.

