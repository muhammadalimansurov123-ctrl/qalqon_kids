# QALQON KIDS — Security Specification & Invariants

## 1. Core Data Invariants
1. **Authenticated & Verified Access Only**: Unauthenticated users cannot read or write any Firestore collection (`verifications`, `documents`, `cases`, `audit_logs`, `users`, `ai_analyses`, `system_settings`).
2. **RBAC Role Integrity**: Users cannot self-assign `SUPER_ADMIN` or elevate their own `role` or `status` in `/users/{userId}`. Only `SUPER_ADMIN` can modify roles or account statuses.
3. **Immutable Audit Trail**: `/audit_logs/{logId}` is strictly append-only (`allow update, delete: if false;`) and every entry binds `actorUid == request.auth.uid`.
4. **Auditor Read-Only Enforcement**: `AUDITOR` role has zero write permissions on `/verifications`, `/documents`, `/cases`, `/users`, and `/system_settings`.
5. **Terminal State Locking**: Closed cases (`status == 'CLOSED'`) and finalized verifications (`status == 'VERIFIED'` or `'UNABLE_TO_VERIFY'`) cannot be modified by non-admins.
6. **Temporal & Payload Bounds**: Every string field enforces strict `.size()` bounds; IDs match `^[a-zA-Z0-9_\-]+$`; `createdAt` and `updatedAt` use server `request.time`.

## 2. Adversarial Test Matrix ("Dirty Dozen" Payloads)
1. Unauthenticated read on `/verifications/v1` -> `PERMISSION_DENIED`
2. Unverified email user creating `/verifications/v2` -> `PERMISSION_DENIED`
3. Officer self-promoting `role: "SUPER_ADMIN"` in `/users/{uid}` -> `PERMISSION_DENIED`
4. Shadow field injection (`isAdmin: true`) on `/verifications/v3` -> `PERMISSION_DENIED`
5. Auditor attempting `updateDoc` on `/verifications/v1` -> `PERMISSION_DENIED`
6. Spoofed `createdByUid` on `/cases/c1` -> `PERMISSION_DENIED`
7. Modifying or deleting an `/audit_logs/log1` entry -> `PERMISSION_DENIED`
8. Updating a `CLOSED` case without `SUPER_ADMIN` role -> `PERMISSION_DENIED`
9. Oversized string (> 2000 chars) in `notes` or `description` -> `PERMISSION_DENIED`
10. Invalid path ID (`../admin` or 200-char ID) -> `PERMISSION_DENIED`
11. Mutating immutable `createdAt` or `referenceCode` on update -> `PERMISSION_DENIED`
12. Non-admin updating `/system_settings/global` -> `PERMISSION_DENIED`
