# Security Specification & Payload-First TDD — FASTAG SOLUTIONS

## 1. Data Invariants
1. **Strict Role Separation**: Users registering via Citizen Portal can only create `users/{uid}` with `role == 'citizen'`. Only the bootstrapped CEO (`rushikeahkamble7498@gmail.com` with `email_verified == true`) or an existing `admin`/`ceo` may assign `staff`, `admin`, or `ceo` roles.
2. **PII Isolation**: Citizen `users/{uid}` records (email, phone, address) are readable only by the owning user (`request.auth.uid == userId`) or active Staff/Admin/CEO. Public unauthenticated reads of `users` are forbidden.
3. **Application Ownership & State Integrity**: Citizens can only create applications with `citizenId == request.auth.uid`, `status == 'submitted'`, `staffRemarks == ''`, `assignedStaffId == ''`, and `createdAt == request.time`. Citizens cannot update `status`, `staffRemarks`, or `assignedStaffId`, and cannot edit an application once it reaches terminal state (`completed` or `rejected`).
4. **Master Gate on Documents**: Access to `/applications/{applicationId}/documents/{docId}` requires checking the parent `/applications/{applicationId}` document via `get()` so only the owning citizen (`citizenId == request.auth.uid`) or active Staff/Admin/CEO can read or attach documents.
5. **Verified Email Mandate**: All authenticated mutations require `request.auth.token.email_verified == true`.
6. **Immutable Audit Logs**: `auditLogs` can only be created by active Staff/Admin/CEO with `actorId == request.auth.uid` and `createdAt == request.time`. Update and delete are permanently denied.
7. **Server Timestamps**: All `createdAt` (on create) and `updatedAt` (on create/update) fields must strictly equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Promotion on Signup**: Citizen creates `/users/{uid}` with `{ role: "ceo" }` or `{ role: "admin" }` -> **DENIED**.
2. **Role Escalation via Update**: Citizen updates own `/users/{uid}` changing `role` from `"citizen"` to `"admin"` -> **DENIED**.
3. **Shadow Ghost Field Injection**: Citizen creates `/applications/{id}` with extra field `{ isApprovedBypass: true }` -> **DENIED** by `keys().hasOnly(...)`.
4. **Unverified Email Spoofing**: Attacker with `email == "rushikeahkamble7498@gmail.com"` and `email_verified == false` attempts admin read/write -> **DENIED**.
5. **Cross-Citizen PII Read**: Citizen A attempts `get(/users/citizenB)` or `list(/users)` -> **DENIED**.
6. **Cross-Citizen Application Scraping**: Citizen A runs `list(/applications)` without `where('citizenId', '==', uid)` -> **DENIED**.
7. **Status Shortcutting**: Citizen updates own `/applications/{id}` setting `status: "approved"` -> **DENIED** by `affectedKeys().hasOnly(...)`.
8. **Terminal State Tampering**: Citizen attempts to modify `/applications/{id}` after `status == "completed"` -> **DENIED**.
9. **Path Variable ID Poisoning**: Attacker writes to `/applications/..%2F..%2Fevil` or 500-char ID -> **DENIED** by `isValidId()`.
10. **Fake Server Timestamp**: Client sends `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> **DENIED**.
11. **Orphaned Document Upload**: Citizen attempts to create `/applications/nonexistent/documents/doc1` -> **DENIED** by `exists()`/`get()` Master Gate.
12. **Audit Log Tampering**: Staff or Admin attempts `update` or `delete` on `/auditLogs/{logId}` -> **DENIED**.
