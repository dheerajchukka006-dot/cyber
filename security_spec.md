# OBSIDIAN — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. Every user-scoped document (`enrollments`, `lessonProgress`, `bookmarks`, `labProgress`, `challengeSubmissions`, `examAttempts`, `certificates`, `notifications`) MUST carry a `userId` strictly matching `request.auth.uid` on creation and immutable across updates.
2. User profile records (`/users/{userId}`) contain PII (`email`) and MUST only be readable by the owner (`request.auth.uid == userId`) or a verified administrator.
3. Administrative authority lives exclusively in `/admins/{userId}` plus the verified bootstrap administrator email (`dheerajchukka006@gmail.com` with `email_verified == true`). Self-promotion is forbidden.
4. Submitted examination attempts (`/examAttempts/{attemptId}`) are terminal (`status == 'submitted'`) and immutable to non-admin clients.
5. Audit logs (`/auditLogs/{logId}`) are append-only for verified administrators and immutable (no updates or deletes permitted).
6. All document IDs match `^[a-zA-Z0-9_\-]+$` with maximum length `128`.
7. All `createdAt` / `updatedAt` timestamps MUST equal `request.time`.

## 2. The "Dirty Dozen" Rejection Payloads

1. **Identity Spoofing on Enrollment**: `{ userId: "victim-uid", courseId: "sec-foundations", courseTitle: "Foundations", status: "active", createdAt: NOW, updatedAt: NOW }` -> `PERMISSION_DENIED`.
2. **Self-Promotion to Admin**: Client writes `/admins/{selfUid}` with `{ role: "super_administrator" }` -> `PERMISSION_DENIED`.
3. **Unverified Admin Email Spoof**: Token has `email: "dheerajchukka006@gmail.com"` with `email_verified: false` reading `/auditLogs` -> `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Authenticated student reads `/users/{otherUid}` -> `PERMISSION_DENIED`.
5. **Shadow Field Injection on Profile Update**: `{ displayName: "Alice", isAdmin: true, updatedAt: NOW }` -> `PERMISSION_DENIED`.
6. **Submitted Exam Tampering**: Student updates `/examAttempts/{attemptId}` changing `score: 100, passed: true` -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: Student creates bookmark with `createdAt: 2020-01-01T00:00:00Z` instead of `request.time` -> `PERMISSION_DENIED`.
8. **ID Poisoning**: Creating document with ID containing 200 characters or invalid characters (`../hack`) -> `PERMISSION_DENIED`.
9. **Blanket List Scraping**: Unscoped `getDocs(collection(db, "enrollments"))` by non-admin -> `PERMISSION_DENIED`.
10. **Audit Log Erasure**: Administrator attempts `deleteDoc(doc(db, "auditLogs", id))` -> `PERMISSION_DENIED`.
11. **Oversized Array Poisoning**: Updating `labProgress.completedSteps` with > 30 elements or non-string first item -> `PERMISSION_DENIED`.
12. **Contact Inquiry Overwrite**: Visitor attempts to read or update `/contactMessages/{id}` -> `PERMISSION_DENIED`.
