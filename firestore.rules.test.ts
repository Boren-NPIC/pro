/**
 * Firestore Security Rules Verification Specification
 * Covers the "Dirty Dozen" adversarial payloads defined in security_spec.md.
 * Run against Firebase Emulator Suite when validating locally:
 *   npx firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts"
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Cross-User Read Attempt',
    path: '/users/user_a/transactions/tx_001',
    operation: 'get',
    authUid: 'user_b',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Unverified Email Write Attempt',
    path: '/users/user_a/accounts/acc_001',
    operation: 'create',
    authUid: 'user_a',
    emailVerified: false,
    payload: {
      ownerId: 'user_a',
      name: 'Checking',
      type: 'checking',
      balance: 1000,
      institution: 'ABA Bank',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Shadow Admin Field Injection',
    path: '/users/user_a',
    operation: 'create',
    authUid: 'user_a',
    emailVerified: true,
    payload: {
      uid: 'user_a',
      email: 'a@example.com',
      displayName: 'User A',
      currency: 'USD',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Owner Spoofing on Subcollection',
    path: '/users/user_a/accounts/acc_002',
    operation: 'create',
    authUid: 'user_a',
    emailVerified: true,
    payload: {
      ownerId: 'user_b',
      name: 'Spoofed',
      type: 'cash',
      balance: 50,
      institution: 'Wallet',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Immutable CreatedAt Tampering',
    path: '/users/user_a/accounts/acc_001',
    operation: 'update',
    authUid: 'user_a',
    emailVerified: true,
    payload: {
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Client-Forged Timestamp on Create',
    path: '/users/user_a/transactions/tx_002',
    operation: 'create',
    authUid: 'user_a',
    emailVerified: true,
    payload: {
      ownerId: 'user_a',
      accountId: 'acc_001',
      type: 'expense',
      amount: 12.5,
      category: 'Dining',
      merchant: 'Cafe',
      note: '',
      date: '2026-12-01',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Orphaned Transaction Account Reference',
    path: '/users/user_a/transactions/tx_003',
    operation: 'create',
    authUid: 'user_a',
    emailVerified: true,
    payload: {
      ownerId: 'user_a',
      accountId: 'missing_acc_999',
      type: 'expense',
      amount: 45,
      category: 'Utilities',
      merchant: 'Electric Co',
      note: 'Monthly bill',
      date: '2026-12-01',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Negative Transaction Amount',
    path: '/users/user_a/transactions/tx_004',
    operation: 'create',
    authUid: 'user_a',
    emailVerified: true,
    payload: {
      ownerId: 'user_a',
      accountId: 'acc_001',
      type: 'expense',
      amount: -500,
      category: 'Dining',
      merchant: 'Cafe',
      note: '',
      date: '2026-12-01',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Path ID Poisoning',
    path: '/users/user_a/accounts/bad$id!@#',
    operation: 'create',
    authUid: 'user_a',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Oversized Note String',
    path: '/users/user_a/transactions/tx_005',
    operation: 'create',
    authUid: 'user_a',
    emailVerified: true,
    payload: {
      note: 'x'.repeat(5000),
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Global User Collection List Enumeration',
    path: '/users',
    operation: 'list',
    authUid: 'user_a',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Type Poisoning on Account Balance Update',
    path: '/users/user_a/accounts/acc_001',
    operation: 'update',
    authUid: 'user_a',
    emailVerified: true,
    payload: {
      balance: '999999',
    },
    expected: 'PERMISSION_DENIED',
  },
];
