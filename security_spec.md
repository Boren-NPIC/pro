# ClearLedger Security Specification (Phase 0)

## 1. Core Data Invariants
1. **Strict Single-Tenant User Isolation**: Every financial record (`accounts`, `transactions`, `budgets`, `goals`, `profile`) resides under `/users/{userId}/...` and requires `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. **Zero Admin Backdoor**: No admin role or global list permission exists on financial collections. Even project administrators cannot query or view another user's private balances or transactions via client SDKs.
3. **Referential Account Integrity**: A transaction cannot be created without referencing an existing account owned by the same `userId` (`existsAfter(...)`).
4. **Temporal & Ownership Immutability**: `createdAt`, `uid`, and `ownerId` are immutable after document creation. Timestamps must match server `request.time`.
5. **Strict Schema Enforcement**: Unknown or shadow fields (`role`, `isAdmin`, `verified`) are rejected via `.keys().hasAll(...)` and `.keys().hasOnly(...)` as well as `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-User Read/Write**: User B (`uid: "user_b"`) attempts to read or write `/users/user_a/transactions/tx1`. Expected: `PERMISSION_DENIED`.
2. **Unverified Email Bypass**: Authenticated user with `email_verified: false` attempts to create an account. Expected: `PERMISSION_DENIED`.
3. **Privilege Escalation / Shadow Field**: User A attempts to create `/users/user_a` with `{ uid: "user_a", ..., isAdmin: true }`. Expected: `PERMISSION_DENIED`.
4. **Owner Spoofing on Subcollection**: User A creates `/users/user_a/accounts/acc1` with `ownerId: "user_b"`. Expected: `PERMISSION_DENIED`.
5. **Immutable Field Tampering**: User A updates `/users/user_a/accounts/acc1` to change `ownerId` or `createdAt`. Expected: `PERMISSION_DENIED`.
6. **Client-Forged Timestamp**: User A creates a transaction with `createdAt` set to a past date instead of `request.time`. Expected: `PERMISSION_DENIED`.
7. **Orphaned Transaction**: User A creates a transaction pointing to `accountId: "nonexistent_acc"`. Expected: `PERMISSION_DENIED`.
8. **Negative / Zero Transaction Amount**: User A creates a transaction with `amount: -500` or `amount: 0`. Expected: `PERMISSION_DENIED`.
9. **Path ID Poisoning**: User A attempts to create `/users/user_a/accounts/bad$id!@#` or a 500-char ID. Expected: `PERMISSION_DENIED`.
10. **Denial-of-Wallet Oversized String**: User A submits a `note` field of 5,000 characters (> 300 limit). Expected: `PERMISSION_DENIED`.
11. **Global Users Enumeration**: User A attempts `list` on `/users`. Expected: `PERMISSION_DENIED`.
12. **Type Poisoning on Update**: User A updates `balance` of an account to a string `"99999"`. Expected: `PERMISSION_DENIED`.
