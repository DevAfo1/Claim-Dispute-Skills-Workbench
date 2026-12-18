import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import type { AppealLevel, DenialCategory } from '../dispute/types';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  ALLOWED_APPEAL_LEVELS,
  ALLOWED_DENIAL_CATEGORIES,
  ALLOWED_DISPUTE_STATUSES,
  BLUEPRINT_LIMITS,
  clampText,
  sanitizeCarcCodes,
  sanitizeOptionalIsoDate,
  sanitizeStateCode,
  type DisputeStatus,
} from './validation';

export interface SavedDisputeRecord {
  id: string;
  ownerId: string;
  title: string;
  claimId: string;
  payerName: string;
  patientName: string;
  providerName: string;
  stateCode: string;
  appealLevel: AppealLevel;
  denialDateOverride: string;
  primaryReason: DenialCategory;
  carcCodes: string[];
  appealable: boolean;
  deadlineDate: string;
  status: DisputeStatus;
  eobText: string;
  additionalEvidence: string;
  letterMarkdown: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SaveDisputePayload {
  title: string;
  claimId: string;
  payerName: string;
  patientName: string;
  providerName: string;
  stateCode: string;
  appealLevel: AppealLevel;
  denialDateOverride: string;
  primaryReason: DenialCategory;
  carcCodes: string[];
  appealable: boolean;
  deadlineDate: string;
  status: DisputeStatus;
  eobText: string;
  additionalEvidence: string;
  letterMarkdown: string;
}

function normalizeDisputeFields(input: SaveDisputePayload): SaveDisputePayload {
  const safeAppealLevel = ALLOWED_APPEAL_LEVELS.includes(input.appealLevel)
    ? input.appealLevel
    : 'internal_review';
  const safePrimaryReason = ALLOWED_DENIAL_CATEGORIES.includes(input.primaryReason)
    ? input.primaryReason
    : 'other';
  const safeStatus = ALLOWED_DISPUTE_STATUSES.includes(input.status)
    ? input.status
    : 'draft';
  const eobText = clampText(input.eobText, BLUEPRINT_LIMITS.eobTextMax);
  if (!eobText) {
    throw new Error('EOB text is required before saving a dispute.');
  }

  return {
    title: clampText(input.title, BLUEPRINT_LIMITS.titleMax) || 'Saved Claim Dispute',
    claimId: clampText(input.claimId, BLUEPRINT_LIMITS.claimIdMax),
    payerName: clampText(input.payerName, BLUEPRINT_LIMITS.payerNameMax),
    patientName: clampText(input.patientName, BLUEPRINT_LIMITS.patientNameMax),
    providerName: clampText(input.providerName, BLUEPRINT_LIMITS.providerNameMax),
    stateCode: sanitizeStateCode(input.stateCode),
    appealLevel: safeAppealLevel,
    denialDateOverride: sanitizeOptionalIsoDate(input.denialDateOverride),
    primaryReason: safePrimaryReason,
    carcCodes: sanitizeCarcCodes(input.carcCodes),
    appealable: Boolean(input.appealable),
    deadlineDate: sanitizeOptionalIsoDate(input.deadlineDate),
    status: safeStatus,
    eobText,
    additionalEvidence: clampText(input.additionalEvidence, BLUEPRINT_LIMITS.additionalEvidenceMax),
    letterMarkdown: clampText(input.letterMarkdown, BLUEPRINT_LIMITS.letterMarkdownMax),
  };
}

export async function ensureUserProfile(
  user: User,
  defaults?: { stateCode?: string; appealLevel?: AppealLevel },
): Promise<void> {
  if (!user.email || !user.emailVerified) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const email = clampText(user.email, BLUEPRINT_LIMITS.emailMax);
    const displayName = clampText(user.displayName ?? '', BLUEPRINT_LIMITS.displayNameMax);
    const defaultState = sanitizeStateCode(defaults?.stateCode ?? 'CA');
    const defaultAppealLevel = ALLOWED_APPEAL_LEVELS.includes(defaults?.appealLevel ?? 'internal_review')
      ? (defaults?.appealLevel ?? 'internal_review')
      : 'internal_review';

    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email,
        displayName,
        defaultState,
        defaultAppealLevel,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        email,
        displayName,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listUserDisputes(uid: string): Promise<SavedDisputeRecord[]> {
  const path = 'disputes';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', uid),
      orderBy('updatedAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SavedDisputeRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveNewDispute(input: SaveDisputePayload): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in to save disputes.');
  const path = 'disputes';
  const payload = normalizeDisputeFields(input);
  try {
    const docRef = await addDoc(collection(db, path), {
      ownerId: user.uid,
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateDisputeRecord(
  disputeId: string,
  input: SaveDisputePayload,
): Promise<void> {
  const path = `disputes/${disputeId}`;
  const payload = normalizeDisputeFields(input);
  try {
    await updateDoc(doc(db, 'disputes', disputeId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateDisputeStatus(
  disputeId: string,
  status: DisputeStatus,
): Promise<void> {
  const safeStatus = ALLOWED_DISPUTE_STATUSES.includes(status) ? status : 'draft';
  const path = `disputes/${disputeId}`;
  try {
    await updateDoc(doc(db, 'disputes', disputeId), {
      status: safeStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDisputeRecord(disputeId: string): Promise<void> {
  const path = `disputes/${disputeId}`;
  try {
    await deleteDoc(doc(db, 'disputes', disputeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
