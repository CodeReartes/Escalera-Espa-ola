# Security Specification for Escalera Argentina

## 1. Data Invariants
- Each user's data is strictly partitioned under `/users/{userId}/...` where `{userId}` must strictly equal `request.auth.uid`.
- Unauthenticated users cannot read or write to any user subcollection.
- Users cannot read or write data belonging to another user (`request.auth.uid == userId`).
- All string values must be strictly bounded in length to prevent resource exhaustion.
- Arrays must be bounded in length.
- IDs must conform to alphanumeric characters and dashes.

## 2. The Dirty Dozen Payloads (Should return PERMISSION_DENIED)
1. Anonymous write to `/users/{userId}/profile/main` without auth -> DENIED.
2. User A attempting to read `/users/userB/profile/main` -> DENIED.
3. User A attempting to write `/users/userB/stats/main` -> DENIED.
4. User A injecting 2MB payload into `gameStateJson` -> DENIED (size limit 100,000 chars).
5. User modifying `userId` inside document to spoof identity -> DENIED (`incoming().userId == request.auth.uid`).
6. User injecting arbitrary root documents `/maliciousCollection/test` -> DENIED (catch-all default deny).
7. Non-string `displayName` -> DENIED (type safety check).
8. Path injection attack using invalid document IDs -> DENIED (`isValidId(docId)`).
9. Attempting to tamper with someone else's cloud game save -> DENIED.
10. Overflow array with 10,000 items in unlockedAchievements -> DENIED (max length constraint).
11. Negative numbers in `gamesPlayed` -> DENIED.
12. Unverified or missing user ID in payload -> DENIED.
