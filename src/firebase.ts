import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import type { BadapatraData } from './types/badapatra';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const BOOTSTRAPPED_ADMIN_EMAIL = 'mrkoirala.12@gmail.com';
export const CHARTER_COLLECTION = 'charters';
export const CHARTER_DOC_ID = 'main';
export const CHARTER_DOC_PATH = `${CHARTER_COLLECTION}/${CHARTER_DOC_ID}`;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}

/**
 * Subscribe to the live public Citizen Charter document (/charters/main).
 * Never writes back inside the snapshot callback.
 */
export function subscribeToLiveCharter(
  onData: (data: Partial<BadapatraData> | null) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const ref = doc(db, CHARTER_COLLECTION, CHARTER_DOC_ID);
  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      onData(snapshot.data() as Partial<BadapatraData>);
    },
    (error) => {
      const wrappedError = new Error(error.message);
      if (onError) {
        onError(wrappedError);
        return;
      }
      handleFirestoreError(error, OperationType.GET, CHARTER_DOC_PATH);
    }
  );
}

/**
 * Check whether the signed-in Firebase user is authorized to publish live charter updates.
 */
export async function checkIsAuthorizedAdmin(uid: string, email?: string | null, emailVerified?: boolean | null): Promise<boolean> {
  if (!uid || !emailVerified) return false;
  if (email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

function clampString(value: unknown, maxLen: number): string {
  const str = typeof value === 'string' ? value : '';
  return str.length > maxLen ? str.slice(0, maxLen) : str;
}

function sanitizeHospitalInfo(h: BadapatraData['hospital']): BadapatraData['hospital'] {
  return {
    name: { ne: clampString(h.name.ne, 160), en: clampString(h.name.en, 160) },
    municipality: {
      ne: clampString(h.municipality.ne, 200),
      en: clampString(h.municipality.en, 200),
    },
    charterTitle: {
      ne: clampString(h.charterTitle.ne, 160),
      en: clampString(h.charterTitle.en, 160),
    },
    emergencyPhone: clampString(h.emergencyPhone, 60),
    emergencyPhoneNe: clampString(h.emergencyPhoneNe, 60),
    ambulancePhone: clampString(h.ambulancePhone, 60),
    ambulancePhoneNe: clampString(h.ambulancePhoneNe, 60),
    grievanceOfficer: {
      ne: clampString(h.grievanceOfficer.ne, 160),
      en: clampString(h.grievanceOfficer.en, 160),
    },
    grievancePhone: clampString(h.grievancePhone, 60),
    websiteNote: {
      ne: clampString(h.websiteNote.ne, 240),
      en: clampString(h.websiteNote.en, 240),
    },
    autoCycleSeconds: Math.min(120, Math.max(5, Number(h.autoCycleSeconds) || 15)),
    lastUpdated: {
      ne: clampString(h.lastUpdated.ne, 100),
      en: clampString(h.lastUpdated.en, 100),
    },
  };
}

/**
 * Publish the full charter document live to /charters/main.
 * Enforces exact schema keys, bounds, and server timestamps matching firestore.rules.
 */
export async function publishLiveCharter(data: BadapatraData): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('कृपया पहिले गुगल खाताबाट साइन इन गर्नुहोस् / Please sign in with Google first.');
  }

  const ref = doc(db, CHARTER_COLLECTION, CHARTER_DOC_ID);

  const sanitizedCore = {
    schemaVersion: 1,
    hospital: sanitizeHospitalInfo(data.hospital),
    departments: data.departments.slice(0, 10),
    officials: data.officials.slice(0, 10),
    notices: data.notices.slice(0, 20),
    insuranceSteps: data.insuranceSteps.slice(0, 8),
    criticalServices: data.criticalServices.slice(0, 6),
    doctorsOnDuty: (data.doctorsOnDuty || []).slice(0, 20),
    updatedBy: uid,
  };

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...sanitizedCore,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...sanitizedCore,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, CHARTER_DOC_PATH);
  }
}
