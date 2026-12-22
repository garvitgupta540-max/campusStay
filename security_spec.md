# CampusStay Firestore Security Specification

## Data Invariants
1. **Default Deny**: Any unmatched path (including `/test/{docId}` and `/admins/{docId}` writes) denies all reads and writes.
2. **Verified Identity**: Write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **PII Isolation**: `/users/{userId}` holds `email` and `phone` and is readable strictly by `request.auth.uid == userId` or verified admin (`garvitgupta540@gmail.com` or `/admins/{uid}`). Public `/listings` and `/roommates` never expose emails or phone numbers.
4. **Moderation Integrity**: Non-admin users creating a listing MUST set `moderationStatus == 'Pending Review'`. Only verified admins can transition a listing to `'Approved'` or `'Rejected'`.
5. **Relational Sync & Master Gate**:
   - Accommodation requests must reference an existing `/listings/{listingId}` and copy its actual `ownerUid`.
   - Messages inside `/conversations/{conversationId}/messages/{messageId}` must verify membership (`memberAUid` or `memberBUid`) via `get()` on the parent conversation and block writes if `blockedBy != ''`.
6. **Immutability & Temporal Integrity**: `createdAt`, `ownerUid`, `studentUid`, `reporterUid`, `senderUid`, and `uid` cannot change on update. `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
7. **Terminal State Locking**: Reports reaching `'Resolved'` or `'Dismissed'` and requests reaching `'Declined'` are locked from further non-admin updates.

## Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on User Profile**: Create `/users/u1` with `{ ..., isAdmin: true }` → `PERMISSION_DENIED` (`hasOnly` rejects ghost key).
2. **Email Spoofing Admin Escalation**: Request with `email: 'garvitgupta540@gmail.com'`, `email_verified: false` approving a listing → `PERMISSION_DENIED` (`email_verified == true` check blocks).
3. **Listing Self-Approval**: Student creates `/listings/l1` with `moderationStatus: 'Approved'` → `PERMISSION_DENIED`.
4. **Owner Spoofing on Listing**: User `u1` creates `/listings/l2` with `ownerUid: 'u2'` → `PERMISSION_DENIED`.
5. **ID Poisoning**: Creating `/listings/<1500 char junk string>` → `PERMISSION_DENIED` (`isValidId`).
6. **PII Blanket Read**: User `u2` calls `get('/users/u1')` → `PERMISSION_DENIED`.
7. **Cross-Tenant Saved Item Write**: User `u2` creates `/users/u1/savedListings/l1` → `PERMISSION_DENIED`.
8. **Orphaned Accommodation Request**: Student creates `/requests/r1` referencing nonexistent `listingId: 'ghost-listing'` → `PERMISSION_DENIED` (`exists()` check).
9. **Request Owner Mismatch**: Student creates `/requests/r2` for listing owned by `u2` but sets `ownerUid: 'u3'` → `PERMISSION_DENIED` (`get()` check).
10. **Non-Participant Message Injection**: User `u3` creates `/conversations/c1/messages/m1` where `c1` is between `u1` and `u2` → `PERMISSION_DENIED` (Master Gate).
11. **Blocked Conversation Message Bypass**: User `u1` posts message after `blockedBy` is set on parent conversation → `PERMISSION_DENIED`.
12. **Client Timestamp Tampering & Value Poisoning**: Creating `/listings/l3` with `createdAt: '2020-01-01'` or `title: 12345` or `amenities` of length 50 → `PERMISSION_DENIED`.
