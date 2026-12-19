# Firestore Security Specification (`security_spec.md`)

## 1. Data Invariants
1. **Default-Deny Catch-All**: Any path not explicitly matched (`/test/connection` or unknown collections) is denied read and write access (`allow read, write: if false;`).
2. **Strict User Isolation & Verified Identity**: Every user document `/users/{userId}` and every subcollection document (`/sessions/{sessionId}`, `/memories/{memoryId}`, `/todos/{todoId}`, `/blueprintProgress/{stageId}`) is readable and writable exclusively by the authenticated user whose `request.auth.uid == userId` and (for writes) `request.auth.token.email_verified == true`.
3. **Master Gate Relational Sync**: Every subcollection document creation/update verifies via `get(/databases/$(database)/documents/users/$(userId))` that the parent user document exists and `ownerId == request.auth.uid`.
4. **Identity & Temporal Immutability**: `ownerId`, `id`, `stageId` (for `blueprintProgress`), and `createdAt` are set once at creation (`createdAt == request.time`, `updatedAt == request.time`) and cannot be modified afterward; `updatedAt` must always equal `request.time`.
5. **Path ID & Payload Boundary Hardening**: All document IDs (`userId`, `sessionId`, `memoryId`, `todoId`, `stageId`) match `^[a-zA-Z0-9_\-]+$` and `<= 128` chars; all strings and arrays enforce strict `.size()` caps and `keys().hasOnly(...)` / `affectedKeys().hasOnly(...)` schema allowlists. `blueprintProgress` list queries are bounded to `request.query.limit <= 200`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Cross-User Profile Read (`get`)**: Authenticated User B reads `/users/userA`. Expected: `PERMISSION_DENIED`.
2. **Shadow Field Injection on Profile (`create`)**: User A creates `/users/userA` with `{ ownerId: userA, name: "A", cognitiveMode: "companion", isAdmin: true, createdAt: serverTimestamp, updatedAt: serverTimestamp }`. Expected: `PERMISSION_DENIED` (`keys().hasOnly(...)` rejects `isAdmin`).
3. **Owner Spoofing on Session (`create`)**: User A writes `/users/userA/sessions/s1` with `{ ownerId: "userB", ... }`. Expected: `PERMISSION_DENIED`.
4. **Unverified Email Write**: Authenticated user with `email_verified: false` writes `/users/userA`. Expected: `PERMISSION_DENIED`.
5. **Orphaned Subcollection Write**: User A creates `/users/userA/todos/t1` before `/users/userA` exists. Expected: `PERMISSION_DENIED` (Master Gate `get()`).
6. **ID Poisoning**: User A attempts `create` on `/users/userA/todos/bad.id$1500chars...`. Expected: `PERMISSION_DENIED` (`isValidId`).
7. **Timestamp Forgery**: User A writes `createdAt: Timestamp(2020-01-01)` instead of `request.time`. Expected: `PERMISSION_DENIED`.
8. **Immutable Field Mutation**: User A updates `/users/userA/memories/m1` attempting to mutate `ownerId` or `createdAt`. Expected: `PERMISSION_DENIED`.
9. **Oversized String Denial-of-Wallet**: User A creates `/users/userA/memories/m1` with `text` > 8,000 characters. Expected: `PERMISSION_DENIED`.
10. **Unbounded Array Flood**: User A updates `/users/userA` with `personalityTraits` list of 100 strings (limit 25). Expected: `PERMISSION_DENIED`.
11. **Malformed Array Element Type**: User A creates `/users/userA/memories/m1` with `tags: [12345]`. Expected: `PERMISSION_DENIED` (`data.tags[0] is string`).
12. **Unauthorized Collection List Scraping**: User B queries `/users/userA/sessions` without owning `userA` or `resource.data.ownerId`. Expected: `PERMISSION_DENIED`.
13. **Blueprint Progress Invalid Status Enum (`create`)**: User A writes `/users/userA/blueprintProgress/bp-1-project-vision-and-mission` with `stageStatus: "trained"`. Expected: `PERMISSION_DENIED`.
14. **Blueprint Progress Oversized Note (`update`)**: User A updates `/users/userA/blueprintProgress/bp-1-project-vision-and-mission` with `note` > 1,000 characters. Expected: `PERMISSION_DENIED`.
15. **Blueprint Progress Immutable Stage ID Mutation (`update`)**: User A updates `stageId` from `bp-1-project-vision-and-mission` to `bp-2-neural-networks`. Expected: `PERMISSION_DENIED`.
