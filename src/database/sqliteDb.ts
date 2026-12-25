import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { BedBooking, Shelter } from '../types/shelter';

const WEB_SHELTERS_KEY = '@shelter_finder:sqlite_fallback_shelters_v2';
const WEB_BOOKINGS_KEY = '@shelter_finder:sqlite_fallback_bookings_v2';
const WEB_QUEUE_KEY = '@shelter_finder:sqlite_fallback_queue_v2';

export interface SyncQueueItem {
  id: number;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  endpoint: string;
  payload: string;
  createdAt: string;
}

type SqliteDbLike = {
  execSync: (sql: string) => void;
  runSync: (sql: string, params?: (string | number | null)[]) => void;
  getAllSync: <T>(sql: string, params?: (string | number | null)[]) => T[];
};

let nativeDb: SqliteDbLike | null = null;
let sqliteDisabled = false;
let initialized = false;

function getNativeDb(): SqliteDbLike | null {
  if (Platform.OS === 'web' || sqliteDisabled) return null;
  if (nativeDb) return nativeDb;
  try {
    // Dynamically required so web bundles never crash on missing native SQLite binary
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const SQLite = require('expo-sqlite') as {
      openDatabaseSync: (name: string) => SqliteDbLike;
    };
    nativeDb = SQLite.openDatabaseSync('shelter_finder_offline.db');
    return nativeDb;
  } catch {
    sqliteDisabled = true;
    return null;
  }
}

function disableSqlite(): void {
  sqliteDisabled = true;
  nativeDb = null;
}

export function initOfflineDb(): void {
  if (initialized) return;
  const db = getNativeDb();
  if (db) {
    try {
      db.execSync(
        'CREATE TABLE IF NOT EXISTS shelters_cache (id TEXT PRIMARY KEY NOT NULL, data TEXT NOT NULL, updated_at TEXT NOT NULL);'
      );
      db.execSync(
        'CREATE TABLE IF NOT EXISTS bookings_cache (id TEXT PRIMARY KEY NOT NULL, data TEXT NOT NULL, created_at TEXT NOT NULL);'
      );
      db.execSync(
        'CREATE TABLE IF NOT EXISTS sync_queue (id INTEGER PRIMARY KEY AUTOINCREMENT, method TEXT NOT NULL, endpoint TEXT NOT NULL, payload TEXT NOT NULL, created_at TEXT NOT NULL);'
      );
    } catch {
      disableSqlite();
    }
  }
  initialized = true;
}

export async function cacheSheltersLocally(shelters: Shelter[]): Promise<void> {
  initOfflineDb();
  const db = getNativeDb();
  if (db) {
    try {
      db.execSync('DELETE FROM shelters_cache;');
      for (const s of shelters) {
        db.runSync(
          'INSERT OR REPLACE INTO shelters_cache (id, data, updated_at) VALUES (?, ?, ?)',
          [s.id, JSON.stringify(s), s.updatedAt]
        );
      }
      return;
    } catch {
      disableSqlite();
    }
  }
  await AsyncStorage.setItem(WEB_SHELTERS_KEY, JSON.stringify(shelters));
}

export async function getCachedSheltersLocally(): Promise<Shelter[]> {
  initOfflineDb();
  const db = getNativeDb();
  if (db) {
    try {
      const rows = db.getAllSync<{ data: string }>(
        'SELECT data FROM shelters_cache ORDER BY id ASC'
      );
      return rows
        .map((row) => {
          try {
            return JSON.parse(row.data) as Shelter;
          } catch {
            return null;
          }
        })
        .filter((item): item is Shelter => item !== null);
    } catch {
      disableSqlite();
    }
  }
  const raw = await AsyncStorage.getItem(WEB_SHELTERS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as Shelter[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function cacheBookingsLocally(bookings: BedBooking[]): Promise<void> {
  initOfflineDb();
  const db = getNativeDb();
  if (db) {
    try {
      db.execSync('DELETE FROM bookings_cache;');
      for (const b of bookings) {
        db.runSync(
          'INSERT OR REPLACE INTO bookings_cache (id, data, created_at) VALUES (?, ?, ?)',
          [b.id, JSON.stringify(b), b.createdAt]
        );
      }
      return;
    } catch {
      disableSqlite();
    }
  }
  await AsyncStorage.setItem(WEB_BOOKINGS_KEY, JSON.stringify(bookings));
}

export async function getCachedBookingsLocally(): Promise<BedBooking[]> {
  initOfflineDb();
  const db = getNativeDb();
  if (db) {
    try {
      const rows = db.getAllSync<{ data: string }>(
        'SELECT data FROM bookings_cache ORDER BY created_at DESC'
      );
      return rows
        .map((row) => {
          try {
            return JSON.parse(row.data) as BedBooking;
          } catch {
            return null;
          }
        })
        .filter((item): item is BedBooking => item !== null);
    } catch {
      disableSqlite();
    }
  }
  const raw = await AsyncStorage.getItem(WEB_BOOKINGS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as BedBooking[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function enqueueOfflineRequest(
  method: SyncQueueItem['method'],
  endpoint: string,
  payload: object
): Promise<void> {
  initOfflineDb();
  const createdAt = new Date().toISOString();
  const db = getNativeDb();
  if (db) {
    try {
      db.runSync(
        'INSERT INTO sync_queue (method, endpoint, payload, created_at) VALUES (?, ?, ?, ?)',
        [method, endpoint, JSON.stringify(payload), createdAt]
      );
      return;
    } catch {
      disableSqlite();
    }
  }
  const current = await getPendingSyncQueue();
  const next: SyncQueueItem[] = [
    ...current,
    { id: Date.now(), method, endpoint, payload: JSON.stringify(payload), createdAt },
  ];
  await AsyncStorage.setItem(WEB_QUEUE_KEY, JSON.stringify(next));
}

export async function getPendingSyncQueue(): Promise<SyncQueueItem[]> {
  initOfflineDb();
  const db = getNativeDb();
  if (db) {
    try {
      return db.getAllSync<SyncQueueItem>(
        'SELECT id, method, endpoint, payload, created_at as createdAt FROM sync_queue ORDER BY id ASC'
      );
    } catch {
      disableSqlite();
    }
  }
  const raw = await AsyncStorage.getItem(WEB_QUEUE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as SyncQueueItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function removePendingSyncItem(id: number): Promise<void> {
  initOfflineDb();
  const db = getNativeDb();
  if (db) {
    try {
      db.runSync('DELETE FROM sync_queue WHERE id = ?', [id]);
      return;
    } catch {
      disableSqlite();
    }
  }
  const current = await getPendingSyncQueue();
  await AsyncStorage.setItem(
    WEB_QUEUE_KEY,
    JSON.stringify(current.filter((item) => item.id !== id))
  );
}
