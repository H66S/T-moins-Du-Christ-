# Security Specification — Récits de Grâce

## 1. Data Invariants
1. **User Profile Privacy**: `/users/{userId}` contains PII (`email`) and may only be read, created, or updated by the verified owner (`request.auth.uid == userId`).
2. **Owner-Only Interactions Cache**: `/users/{userId}/private/interactions` is strictly restricted to `isOwner(userId)` with bounded array sizes (`<= 500` items for IDs, `<= 100` for favorite verses) and element type checks.
3. **Testimony Ownership & Initial Integrity**: A testimony in `/testimonies/{testimonyId}` must always have `authorId == request.auth.uid`, `amensCount == 0` on creation, `createdAt == request.time`, and `updatedAt == request.time`.
4. **Strict Visibility Isolation**: A testimony with `status == 'private'` may only be read or listed by its `authorId` (or admin). Public queries must filter by `status == 'published'`.
5. **Atomic Amen Synchronization**: Creating `/testimonies/{testimonyId}/amens/{userId}` requires atomically incrementing `amensCount` by exactly `1` on the parent testimony (`getAfter`), and deleting it requires atomically decrementing `amensCount` by exactly `1` (or deleting the parent testimony in the same batch).
6. **Parent Gate on Encouragements**: Encouragements may only be created on existing testimonies whose `status == 'published'`, and `isPublicParent` must be `true`.
7. **Prayer Request Integrity & Atomic Commitment Progression**:
   - Creating `/prayerRequests/{requestId}` requires `authorId == request.auth.uid`, `prayersCount == 0`, `status == 'open'`, `isPublic == true`, and server timestamps.
   - Confirming prayer completion (`"Dieu a déjà entendu tes prières"`) must atomically transition `commitments/{userId}.stage` from `'committed'` to `'prayed'` AND increment `prayerRequests/{requestId}.prayersCount` by exactly `1`.
8. **Moderation & Reports**: Any verified user may create a report in `/reports/{reportId}` (`reporterId == request.auth.uid`, `status == 'pending'`), and only verified admins (`isAdmin()` checking `email_verified == true`) may list, read, update, or delete reports.
9. **Real-Time Notifications Integrity & Privacy**: `/users/{userId}/notifications/{notificationId}` may only be read, listed, marked as read (`read: false -> true`), or deleted by `isOwner(userId)`. Notification creation is restricted to verified actors (`actorId == request.auth.uid`, `actorId != userId`, `read == false`, `createdAt == request.time`) atomically coupled to either an Amen creation (`existsAfter` + `amensCount + 1`) or a prayer confirmation (`committed -> prayed` + `prayersCount + 1`) targeting a document authored by `userId`.

## 2. The "Dirty Dozen" + Extended Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Testimony Creation**: Anonymous/signed-out client attempts `create` on `/testimonies/t1`.
2. **Identity Spoofing on Testimony**: Signed-in user `alice` creates testimony with `authorId: "bob"`.
3. **Unverified Email Bypass**: Signed-in user with `email_verified: false` attempts to create a testimony or impersonate admin.
4. **Ghost Field Injection (Shadow Write)**: User creates testimony including an extra undocumented key `isFeatured: true`.
5. **Initial Amen Count Inflation**: User creates a new testimony with `amensCount: 999` instead of `0`.
6. **Client Timestamp Forgery**: User creates a testimony with a backdated `createdAt` not equal to `request.time`.
7. **ID Poisoning**: User attempts to create a document with an invalid ID containing `/` or exceeding 128 characters.
8. **Cross-User Testimony Edit**: User `bob` attempts to update `title` or `story` of a testimony owned by `alice`.
9. **Unauthorized Amen Count Manipulation**: User `bob` updates `amensCount` on `alice`'s testimony by `+5` without creating a matching `/amens/bob` document in the same batch.
10. **PII Leak Read**: User `bob` attempts `get` on `/users/alice` to read Alice's `email`.
11. **Private Testimony Scraping**: User `bob` attempts `get` or `list` on `/testimonies` without restricting to `status == 'published'` or `authorId == 'bob'`.
12. **Encouragement on Private Testimony**: User `bob` attempts to create an encouragement under a `private` testimony owned by `alice`.
13. **Prayer Count Bypass**: User `bob` updates `prayersCount` on `/prayerRequests/req1` by `+1` without transitioning `/commitments/bob` from `'committed'` to `'prayed'` in the same batch.
14. **Prayer Commitment State Shortcutting**: User `bob` attempts to create `/prayerRequests/req1/commitments/bob` directly with `stage: 'prayed'` instead of `'committed'`.
15. **Non-Admin Report Scraping**: User `bob` attempts `list` or `update` on `/reports` to view moderation reports or resolve them.
16. **Unbounded Array Exhaustion**: User `bob` attempts to write 1000 items to `/users/bob/private/interactions.amenedTestimonyIds`.
17. **Cross-User Notification Snooping**: User `bob` attempts `get` or `list` on `/users/alice/notifications`.
18. **Notification Spam Without Atomic Amen**: User `bob` attempts to create a fake `amen` notification on `/users/alice/notifications/n1` without atomically creating `/testimonies/{id}/amens/bob` and incrementing `amensCount`.
19. **Wrong-Recipient Notification Spoofing**: User `bob` gives an Amen on Alice's testimony while targeting `/users/charlie/notifications/n2`.
20. **Notification Tampering After Read**: User `alice` attempts to mutate `actorName` or flip `read` back from `true` to `false` on `/users/alice/notifications/n1`.
