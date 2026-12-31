# Security Specification — Gaidakot Basic Hospital Digital Citizen Charter

## 1. Data Invariants
1. Only the single signage document `/charters/main` is publicly readable (`get`); collection listing (`list`) is denied.
2. Only verified hospital admins (`request.auth.token.email_verified == true` matching the bootstrapped admin email `mrkoirala.12@gmail.com` or an existing `/admins/{uid}` marker document) may create or update `/charters/main`.
3. Every write must include `updatedBy == request.auth.uid`, strict key allowlisting (`hasAll` + `hasOnly`), bounded list sizes (`departments <= 10`, `officials <= 10`, `notices <= 20`, `insuranceSteps <= 8`, `criticalServices <= 6`), and server timestamps (`createdAt == request.time` on create, immutable on update; `updatedAt == request.time`).
4. Deletion of `/charters/main` is denied to prevent accidental kiosk outages.
5. Clients cannot self-assign or modify `/admins/{adminId}` documents.
6. No arbitrary `allow list` queries are exposed anywhere in the ruleset.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)
1. **Unauthenticated Write**: Anonymous `setDoc('/charters/main', ...)` without `request.auth`.
2. **Unverified Admin Email Spoof**: Signed-in user with `email: 'mrkoirala.12@gmail.com'` and `email_verified: false`.
3. **Non-Admin Verified User Write**: Signed-in user with `email: 'visitor@example.com'`, `email_verified: true`.
4. **Shadow/Ghost Field Injection**: Admin update adding `isSuperAdmin: true` or `extraField: 'x'`.
5. **Identity Spoofing**: Admin write setting `updatedBy: 'some-other-uid'`.
6. **Client Timestamp Tampering**: Admin create/update sending a hardcoded timestamp instead of `serverTimestamp()`.
7. **Immutable `createdAt` Overwrite**: Admin update changing `createdAt` to a new timestamp.
8. **ID Poisoning**: Reading or writing `/charters/invalid..id!123` or `/charters/other`.
9. **Oversized Array Attack**: Admin write with `notices` array of 25 items (> max 20).
10. **Collection Enumeration**: Running `getDocs(collection(db, 'charters'))` (`list`).
11. **Charter Deletion**: Admin calling `deleteDoc('/charters/main')`.
12. **Self-Admin Privilege Escalation**: Signed-in user calling `setDoc('/admins/{ownUid}', { role: 'admin' })`.
