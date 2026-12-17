# TuitionConnect Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **No Self-Assigned Admin**: Users may only create `/users/{uid}` with `role` in `['student', 'parent', 'teacher']` and cannot mutate `role` afterward.
2. **PII Isolation**: Emails, phone numbers, localities, and school names live exclusively in `/users/{uid}/private/{docId}` readable only by the owner or verified admin. `/teachers_public` never contains PII.
3. **No Self-Verification**: Teachers creating `/teachers_public/{id}` must start with `verificationStatus == 'Pending'`, `rating == 0`, `reviewCount == 0`. Only `isAdmin()` can set `verificationStatus` to `'Verified'`.
4. **No Self-Approved Ads**: Teachers can only create ads with `status` in `['Draft', 'Pending Approval']`. Only `isAdmin()` can transition to `'Approved'` or `'Suspended'`.
5. **Booking Ownership & Terminal Locking**: Only the student may create a `Pending` booking. Once `Completed`, `Cancelled`, or `Rejected`, non-admins cannot modify the booking.
6. **Verified Reviews Only**: A review can only be created by the student who owns the referenced booking AND only when that booking's status is `'Completed'`.
7. **Approval-Gated Parent Linking**: Parents create `Pending` links and cannot read student records or self-approve; only the target student (`studentId == uid`) can set `status` to `'Approved'` or `'Rejected'`.
8. **Immutable Audit Logs**: Only verified admins can read or create `/audit_logs/{id}`; updates and deletes are universally denied.
9. **Temporal Integrity**: `createdAt == request.time` on create and `updatedAt == request.time` on update across all timestamped collections.
10. **Strict Keys & Bounded Sizes**: Every string has `.size() <= maxLength`, every array is bounded (`.size() <= MAX`), and `hasOnly()` blocks ghost/shadow fields on both create and update.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Admin Self-Escalation**: `SET /users/u1 { ..., role: "admin" }`
2. **Role Mutation**: `UPDATE /users/u1 { role: "teacher" }`
3. **PII Cross-Read**: `GET /users/u2/private/info` as `u1`
4. **Teacher Self-Verify on Create**: `SET /teachers_public/t1 { ..., ownerId: "u1", verificationStatus: "Verified" }`
5. **Teacher Self-Verify on Update (Shadow/Field)**: `UPDATE /teachers_public/t1 { verificationStatus: "Verified", rating: 5.0 }` as `u1`
6. **Ad Self-Approval**: `UPDATE /advertisements/a1 { status: "Approved" }` as teacher owner
7. **Ghost Field Injection**: `SET /favorites/u1_t1 { userId: "u1", teacherId: "t1", teacherName: "Anil", isVip: true, createdAt: serverTimestamp() }`
8. **Spoofed Booking Creation**: `SET /bookings/b1 { ..., studentId: "victimUid", status: "Confirmed" }` as `attackerUid`
9. **Terminal Booking Tampering**: `UPDATE /bookings/b_done { status: "Pending" }` when existing `status == "Completed"`
10. **Uneligible Review**: `SET /reviews/r1 { bookingId: "b_pending", ... }` where booking is not `Completed`
11. **Parent Self-Approval**: `UPDATE /parent_links/l1 { status: "Approved" }` as `parentId`
12. **Unverified Admin Email Spoof & Audit Tampering**: Read/write `/audit_logs` when `email == "varungowdabdvteng@gmail.com"` and `email_verified == false`, or `DELETE /audit_logs/log1` as admin.
