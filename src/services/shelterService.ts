import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebaseConfig';
import { SEED_SHELTERS } from '../data/seedShelters';
import type { Shelter, ShelterFormData } from '../types/shelter';

const SHELTERS_COLLECTION = 'shelters';
const DEMO_STORAGE_KEY = '@shelter_finder:demo_shelters_v1';

type SheltersListener = (shelters: Shelter[]) => void;
const demoListeners = new Set<SheltersListener>();

const clampBeds = (available: number, total: number): number => {
  const safeTotal = Math.max(0, Math.round(total));
  return Math.max(0, Math.min(safeTotal, Math.round(available)));
};

const createSlugId = (name: string): string => {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${slug || 'shelter'}-${suffix}`;
};

const notifyDemoListeners = (shelters: Shelter[]): void => {
  demoListeners.forEach((listener) => listener(shelters));
};

async function readDemoShelters(): Promise<Shelter[]> {
  try {
    const raw = await AsyncStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) {
      await AsyncStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(SEED_SHELTERS));
      return [...SEED_SHELTERS];
    }
    const parsed = JSON.parse(raw) as Shelter[];
    if (!Array.isArray(parsed)) {
      throw new Error('Invalid demo cache');
    }
    return parsed;
  } catch {
    return [...SEED_SHELTERS];
  }
}

async function writeDemoShelters(shelters: Shelter[]): Promise<void> {
  await AsyncStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(shelters));
  notifyDemoListeners(shelters);
}

/**
 * Normalizes a Firestore document so missing optional fields never crash UI.
 */
function normalizeShelter(id: string, raw: Record<string, unknown>): Shelter {
  const totalBeds = Number(raw.totalBeds ?? 0);
  const availableBeds = clampBeds(Number(raw.availableBeds ?? 0), totalBeds);
  const locationRaw = (raw.location ?? {}) as Record<string, unknown>;

  return {
    id,
    name: String(raw.name ?? 'Unnamed Shelter'),
    category: (raw.category as Shelter['category']) ?? 'all',
    description: String(raw.description ?? ''),
    address: String(raw.address ?? ''),
    neighborhood: String(raw.neighborhood ?? ''),
    location: {
      latitude: Number(locationRaw.latitude ?? 45.5231),
      longitude: Number(locationRaw.longitude ?? -122.6765),
    },
    totalBeds,
    availableBeds,
    timings: String(raw.timings ?? 'Contact shelter for hours'),
    checkInTime: String(raw.checkInTime ?? ''),
    checkOutTime: String(raw.checkOutTime ?? ''),
    isOpen24Hours: Boolean(raw.isOpen24Hours),
    isActive: raw.isActive !== false,
    phone: String(raw.phone ?? ''),
    backupPhone: raw.backupPhone ? String(raw.backupPhone) : undefined,
    contactName: raw.contactName ? String(raw.contactName) : undefined,
    email: raw.email ? String(raw.email) : undefined,
    website: raw.website ? String(raw.website) : undefined,
    facilities: Array.isArray(raw.facilities) ? (raw.facilities as Shelter['facilities']) : [],
    rules: Array.isArray(raw.rules) ? raw.rules.map(String) : [],
    updatedAt: String(raw.updatedAt ?? new Date().toISOString()),
    updatedBy: raw.updatedBy ? String(raw.updatedBy) : undefined,
  };
}

/**
 * Subscribes to live shelter updates from Cloud Firestore, or from the
 * reactive local AsyncStorage store when running in Demo Mode.
 */
export function subscribeToShelters(
  onUpdate: SheltersListener,
  onError?: (error: Error) => void
): Unsubscribe {
  if (isFirebaseConfigured && db) {
    const sheltersRef = collection(db, SHELTERS_COLLECTION);
    return onSnapshot(
      sheltersRef,
      (snapshot) => {
        const items = snapshot.docs.map((docSnap) =>
          normalizeShelter(docSnap.id, docSnap.data() as Record<string, unknown>)
        );
        items.sort((a, b) => a.name.localeCompare(b.name));
        onUpdate(items);
      },
      (err) => {
        onError?.(err instanceof Error ? err : new Error('Failed to load shelters'));
      }
    );
  }

  // Demo Mode subscription
  let active = true;
  demoListeners.add(onUpdate);
  readDemoShelters()
    .then((items) => {
      if (active) {
        onUpdate(items);
      }
    })
    .catch((err) => {
      if (active) {
        onError?.(err instanceof Error ? err : new Error('Failed to read local shelters'));
      }
    });

  return () => {
    active = false;
    demoListeners.delete(onUpdate);
  };
}

export async function fetchSheltersOnce(): Promise<Shelter[]> {
  if (!isFirebaseConfigured || !db) {
    return readDemoShelters();
  }
  return new Promise<Shelter[]>((resolve, reject) => {
    const unsub = subscribeToShelters(
      (items) => {
        unsub();
        resolve(items);
      },
      (err) => {
        unsub();
        reject(err);
      }
    );
  });
}

export async function updateShelterBeds(
  shelterId: string,
  availableBeds: number,
  totalBeds: number,
  updatedBy = 'Admin'
): Promise<void> {
  const safeAvailable = clampBeds(availableBeds, totalBeds);
  const updatedAt = new Date().toISOString();

  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, SHELTERS_COLLECTION, shelterId), {
      availableBeds: safeAvailable,
      totalBeds: Math.max(0, Math.round(totalBeds)),
      updatedAt,
      updatedBy,
    });
    return;
  }

  const current = await readDemoShelters();
  const next = current.map((shelter) =>
    shelter.id === shelterId
      ? {
          ...shelter,
          availableBeds: safeAvailable,
          totalBeds: Math.max(0, Math.round(totalBeds)),
          updatedAt,
          updatedBy,
        }
      : shelter
  );
  await writeDemoShelters(next);
}

export async function createShelter(
  data: ShelterFormData,
  updatedBy = 'Admin'
): Promise<string> {
  const id = createSlugId(data.name);
  const record: Shelter = {
    ...data,
    id,
    availableBeds: clampBeds(data.availableBeds, data.totalBeds),
    totalBeds: Math.max(0, Math.round(data.totalBeds)),
    updatedAt: new Date().toISOString(),
    updatedBy,
  };

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, SHELTERS_COLLECTION, id), stripUndefined(record));
    return id;
  }

  const current = await readDemoShelters();
  await writeDemoShelters([record, ...current]);
  return id;
}

export async function updateShelter(
  shelterId: string,
  data: ShelterFormData,
  updatedBy = 'Admin'
): Promise<void> {
  const updated: Shelter = {
    ...data,
    id: shelterId,
    availableBeds: clampBeds(data.availableBeds, data.totalBeds),
    totalBeds: Math.max(0, Math.round(data.totalBeds)),
    updatedAt: new Date().toISOString(),
    updatedBy,
  };

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, SHELTERS_COLLECTION, shelterId), stripUndefined(updated), {
      merge: true,
    });
    return;
  }

  const current = await readDemoShelters();
  const next = current.map((shelter) => (shelter.id === shelterId ? updated : shelter));
  await writeDemoShelters(next);
}

export async function deleteShelter(shelterId: string): Promise<void> {
  if (isFirebaseConfigured && db) {
    await deleteDoc(doc(db, SHELTERS_COLLECTION, shelterId));
    return;
  }

  const current = await readDemoShelters();
  const next = current.filter((shelter) => shelter.id !== shelterId);
  await writeDemoShelters(next);
}

/**
 * Seeds sample shelters into Firestore (useful on first setup) or resets Demo Mode data.
 */
export async function seedSampleShelters(updatedBy = 'Admin'): Promise<void> {
  if (isFirebaseConfigured && db) {
    const batch = writeBatch(db);
    const now = new Date().toISOString();
    for (const shelter of SEED_SHELTERS) {
      const ref = doc(db, SHELTERS_COLLECTION, shelter.id);
      batch.set(ref, stripUndefined({ ...shelter, updatedAt: now, updatedBy }));
    }
    await batch.commit();
    return;
  }

  await writeDemoShelters([...SEED_SHELTERS]);
}

function stripUndefined(obj: object): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      clean[key] = value;
    }
  }
  return clean;
}
