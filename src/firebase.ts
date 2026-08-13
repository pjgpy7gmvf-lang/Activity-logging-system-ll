import { initializeApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  doc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  getDocFromServer,
} from 'firebase/firestore';
import appletConfig from '../firebase-applet-config.json';
import { AttendanceRecord } from './types';

export const firebaseConfig = {
  apiKey: appletConfig.apiKey,
  authDomain: appletConfig.authDomain,
  projectId: appletConfig.projectId,
  storageBucket: appletConfig.storageBucket,
  messagingSenderId: appletConfig.messagingSenderId,
  appId: appletConfig.appId,
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

const customDbId = appletConfig.firestoreDatabaseId && appletConfig.firestoreDatabaseId !== '(default)'
  ? appletConfig.firestoreDatabaseId
  : null;

const primaryDb = customDbId ? getFirestore(app, customDbId) : getFirestore(app);
const fallbackDb = customDbId ? getFirestore(app) : null;

let activeDb = primaryDb;

export function getDb() {
  return activeDb;
}

export const db = primaryDb;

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
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Connection test helper
export async function testFirestoreConnection() {
  try {
    await getDocFromServer(doc(activeDb, 'attendance_records', 'connection_test'));
    return true;
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.warn('Primary Firestore connection test note:', errMsg);

    if (fallbackDb && (errMsg.includes('NOT_FOUND') || errMsg.includes('not found') || errMsg.includes('database'))) {
      console.log('Switching to default Firestore database fallback...');
      activeDb = fallbackDb;
      try {
        await getDocFromServer(doc(activeDb, 'attendance_records', 'connection_test'));
        return true;
      } catch (fbErr) {
        console.warn('Fallback Firestore connection test note:', fbErr);
      }
    }
    return false;
  }
}

const COLLECTION_NAME = 'attendance_records';

/**
 * Check if a record already exists for the same Date, Dorm, and Activity
 */
export async function checkDuplicateRecord(
  date: string,
  dormName: string,
  activityType: string,
  excludeId?: string
): Promise<AttendanceRecord | null> {
  try {
    const currentDb = getDb();
    const q = query(
      collection(currentDb, COLLECTION_NAME),
      where('date', '==', date),
      where('dormName', '==', dormName),
      where('activityType', '==', activityType)
    );
    const querySnapshot = await getDocs(q);
    
    for (const docSnap of querySnapshot.docs) {
      if (excludeId && docSnap.id === excludeId) continue;
      return { id: docSnap.id, ...docSnap.data() } as AttendanceRecord;
    }
    return null;
  } catch (error) {
    // Return null if offline or indexed query requires fallback
    console.warn('Check duplicate query warning:', error);
    return null;
  }
}

/**
 * Save new attendance record to Firestore
 */
export async function saveRecord(record: Omit<AttendanceRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  try {
    const currentDb = getDb();
    const docRef = await addDoc(collection(currentDb, COLLECTION_NAME), {
      ...record,
      timestamp: serverTimestamp(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, COLLECTION_NAME);
  }
}

/**
 * Update an existing attendance record
 */
export async function updateRecord(
  id: string,
  record: Partial<AttendanceRecord>,
  updatedBy: string = 'ผู้ใช้งาน'
): Promise<void> {
  try {
    const currentDb = getDb();
    const docRef = doc(currentDb, COLLECTION_NAME, id);
    await updateDoc(docRef, {
      ...record,
      updatedAt: serverTimestamp(),
      updatedBy: updatedBy,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${COLLECTION_NAME}/${id}`);
  }
}

/**
 * Delete an attendance record
 */
export async function deleteRecord(id: string): Promise<void> {
  try {
    const currentDb = getDb();
    const docRef = doc(currentDb, COLLECTION_NAME, id);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${COLLECTION_NAME}/${id}`);
  }
}

/**
 * Fetch attendance records with optional filtering
 */
export async function fetchRecords(): Promise<AttendanceRecord[]> {
  try {
    const currentDb = getDb();
    const q = query(collection(currentDb, COLLECTION_NAME), orderBy('date', 'desc'));
    const snapshot = await getDocs(q);
    const records: AttendanceRecord[] = [];
    snapshot.forEach((docSnap) => {
      records.push({
        id: docSnap.id,
        ...docSnap.data(),
      } as AttendanceRecord);
    });
    return records;
  } catch (error) {
    // If orderby query fails due to index or network, fallback to plain collection query
    try {
      const currentDb = getDb();
      const snapshot = await getDocs(collection(currentDb, COLLECTION_NAME));
      const records: AttendanceRecord[] = [];
      snapshot.forEach((docSnap) => {
        records.push({
          id: docSnap.id,
          ...docSnap.data(),
        } as AttendanceRecord);
      });
      // Sort client-side by date desc
      return records.sort((a, b) => (b.date > a.date ? 1 : -1));
    } catch (fallbackErr) {
      handleFirestoreError(fallbackErr, OperationType.LIST, COLLECTION_NAME);
    }
  }
}

/**
 * Seed initial sample records if database is empty
 */
export async function seedSampleRecordsIfEmpty(): Promise<boolean> {
  try {
    const records = await fetchRecords();
    if (records.length > 0) return false;

    const today = new Date().toISOString().split('T')[0];
    const nowTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });

    const sampleData: Omit<AttendanceRecord, 'id' | 'createdAt' | 'updatedAt'>[] = [
      {
        date: today,
        time: '07:00',
        batchNumber: 1,
        activityType: 'exercise',
        dormName: 'ชงโค',
        totalCount: 40,
        presentCount: 38,
        sickCount: 1,
        homeCount: 0,
        trayCount: 40,
        activityCount: 1,
        absentCount: 0,
        absentStudentNames: '',
        recordedBy: 'เวรพัฒนาเช้า',
      },
      {
        date: today,
        time: '07:30',
        batchNumber: 1,
        activityType: 'breakfast',
        dormName: 'ทานตะวัน',
        totalCount: 35,
        presentCount: 32,
        sickCount: 1,
        homeCount: 1,
        trayCount: 35,
        activityCount: 0,
        absentCount: 1,
        absentStudentNames: 'นายสมชาย ใจดี',
        recordedBy: 'เวรประจำวัน',
      },
      {
        date: today,
        time: '07:35',
        batchNumber: 2,
        activityType: 'breakfast',
        dormName: 'ไทรย้อย',
        totalCount: 42,
        presentCount: 40,
        sickCount: 0,
        homeCount: 2,
        trayCount: 42,
        activityCount: 0,
        absentCount: 0,
        absentStudentNames: '',
        recordedBy: 'เวรพัฒนาเช้า',
      },
      {
        date: today,
        time: '12:00',
        batchNumber: 1,
        activityType: 'lunch',
        dormName: 'ชงโค',
        totalCount: 40,
        presentCount: 37,
        sickCount: 1,
        homeCount: 0,
        trayCount: 40,
        activityCount: 2,
        absentCount: 0,
        absentStudentNames: '',
        recordedBy: 'เวรประจำวัน',
      },
    ];

    for (const item of sampleData) {
      await saveRecord(item);
    }
    return true;
  } catch (err) {
    console.error('Failed to seed sample records:', err);
    return false;
  }
}

/**
 * Fetch School Config from Firestore or LocalStorage
 */
export async function fetchSchoolConfig(): Promise<{ name: string; subtitle: string; systemName: string; province: string; logoUrl?: string }> {
  try {
    const currentDb = getDb();
    const docSnap = await getDocs(query(collection(currentDb, 'settings')));
    let cloudConfig = null;
    docSnap.forEach((d) => {
      if (d.id === 'school_config') {
        cloudConfig = d.data();
      }
    });

    if (cloudConfig) {
      localStorage.setItem('school_config', JSON.stringify(cloudConfig));
      return cloudConfig as any;
    }
  } catch (err) {
    console.warn('Failed to load school config from Firestore, checking localStorage:', err);
  }

  const local = localStorage.getItem('school_config');
  if (local) {
    try {
      return JSON.parse(local);
    } catch (e) {
      // fallback
    }
  }

  return {
    name: 'โรงเรียนราชประชานุเคราะห์ ๕๓ จังหวัดสกลนคร',
    subtitle: 'สังกัดสำนักบริหารงานการศึกษาพิเศษ สำนักงานคณะกรรมการการศึกษาขั้นพื้นฐาน',
    systemName: 'ระบบบันทึกข้อมูลการเข้าร่วมกิจกรรมของนักเรียนประจำ',
    province: 'จังหวัดสกลนคร',
    logoUrl: '',
  };
}

/**
 * Save School Config to Firestore and LocalStorage
 */
export async function saveSchoolConfig(config: { name: string; subtitle: string; systemName: string; province: string; logoUrl?: string }): Promise<void> {
  try {
    localStorage.setItem('school_config', JSON.stringify(config));
    const currentDb = getDb();
    const docRef = doc(currentDb, 'settings', 'school_config');
    await setDoc(docRef, { ...config, updatedAt: serverTimestamp() }, { merge: true });
  } catch (err) {
    console.error('Error saving school config:', err);
    // Even if Firestore write fails, local storage holds it
    localStorage.setItem('school_config', JSON.stringify(config));
  }
}
