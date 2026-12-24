import { isApiConfigured } from '../config/appConfig';
import {
  cacheSheltersLocally,
  enqueueOfflineRequest,
  getCachedSheltersLocally,
  getPendingSyncQueue,
  removePendingSyncItem,
} from '../database/sqliteDb';
import { SEED_SHELTERS } from '../data/seedShelters';
import type { Shelter, ShelterFormData } from '../types/shelter';
import { apiRequest } from './apiClient';

type Unsubscribe = () => void;
type SheltersListener = (shelters: Shelter[]) => void;

const listeners = new Set<SheltersListener>();
let latestShelters: Shelter[] = [];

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

const notifyAll = (shelters: Shelter[]): void => {
  latestShelters = shelters;
  listeners.forEach((listener) => listener(shelters));
};

async function readLocalOrSeed(): Promise<Shelter[]> {
  const cached = await getCachedSheltersLocally();
  if (cached.length > 0) return cached;
  await cacheSheltersLocally(SEED_SHELTERS);
  return [...SEED_SHELTERS];
}

/**
 * Flushes any queued offline REST mutations once connectivity returns.
 */
export async function syncPendingOfflineQueue(): Promise<number> {
  if (!isApiConfigured) return 0;
  const queue = await getPendingSyncQueue();
  let synced = 0;

  for (const item of queue) {
    try {
      const payload = JSON.parse(item.payload) as object;
      await apiRequest(item.endpoint, {
        method: item.method,
        body: payload,
        requireAuth: item.endpoint.startsWith('/api/v1/shelters'),
      });
      await removePendingSyncItem(item.id);
      synced += 1;
    } catch {
      // Stop on network failure and retry later
      break;
    }
  }
  return synced;
}

/**
 * Fetches shelters from FastAPI REST API + caches into SQLite.
 * Falls back transparently to SQLite offline cache if unreachable.
 */
export async function fetchSheltersOnce(): Promise<Shelter[]> {
  if (isApiConfigured) {
    try {
      await syncPendingOfflineQueue();
      const remote = await apiRequest<Shelter[]>('/api/v1/shelters?include_inactive=true');
      const sorted = [...remote].sort((a, b) => a.name.localeCompare(b.name));
      await cacheSheltersLocally(sorted);
      notifyAll(sorted);
      return sorted;
    } catch {
      // Network offline or backend sleeping — serve SQLite cache seamlessly
    }
  }

  const local = await readLocalOrSeed();
  notifyAll(local);
  return local;
}

/**
 * Subscribes to shelter updates (loads SQLite immediately for instant startup,
 * then refreshes from FastAPI REST API when configured).
 */
export function subscribeToShelters(
  onUpdate: SheltersListener,
  onError?: (error: Error) => void
): Unsubscribe {
  let active = true;
  listeners.add(onUpdate);

  readLocalOrSeed()
    .then((local) => {
      if (active) {
        latestShelters = local;
        onUpdate(local);
      }
      if (isApiConfigured) {
        return fetchSheltersOnce();
      }
      return local;
    })
    .catch((err) => {
      if (active) {
        onError?.(err instanceof Error ? err : new Error('Failed to load shelters'));
      }
    });

  return () => {
    active = false;
    listeners.delete(onUpdate);
  };
}

export async function updateShelterBeds(
  shelterId: string,
  availableBeds: number,
  totalBeds: number,
  updatedBy = 'Admin'
): Promise<void> {
  const safeAvailable = clampBeds(availableBeds, totalBeds);
  const safeTotal = Math.max(0, Math.round(totalBeds));
  const updatedAt = new Date().toISOString();

  // Optimistic local SQLite update for instant offline-first responsiveness
  const current = latestShelters.length ? latestShelters : await readLocalOrSeed();
  const next = current.map((shelter) =>
    shelter.id === shelterId
      ? { ...shelter, availableBeds: safeAvailable, totalBeds: safeTotal, updatedAt, updatedBy }
      : shelter
  );
  await cacheSheltersLocally(next);
  notifyAll(next);

  if (isApiConfigured) {
    const body = { availableBeds: safeAvailable, totalBeds: safeTotal };
    try {
      const updated = await apiRequest<Shelter>(`/api/v1/shelters/${shelterId}/beds`, {
        method: 'PATCH',
        body,
        requireAuth: true,
      });
      const merged = next.map((s) => (s.id === shelterId ? updated : s));
      await cacheSheltersLocally(merged);
      notifyAll(merged);
    } catch {
      await enqueueOfflineRequest('PATCH', `/api/v1/shelters/${shelterId}/beds`, body);
    }
  }
}

export async function createShelter(
  data: ShelterFormData,
  updatedBy = 'Admin'
): Promise<string> {
  const tempId = createSlugId(data.name);
  const record: Shelter = {
    ...data,
    id: tempId,
    availableBeds: clampBeds(data.availableBeds, data.totalBeds),
    totalBeds: Math.max(0, Math.round(data.totalBeds)),
    updatedAt: new Date().toISOString(),
    updatedBy,
  };

  if (isApiConfigured) {
    try {
      const created = await apiRequest<Shelter>('/api/v1/shelters', {
        method: 'POST',
        body: { ...data, id: tempId },
        requireAuth: true,
      });
      const current = latestShelters.length ? latestShelters : await readLocalOrSeed();
      const next = [created, ...current];
      await cacheSheltersLocally(next);
      notifyAll(next);
      return created.id;
    } catch {
      await enqueueOfflineRequest('POST', '/api/v1/shelters', { ...data, id: tempId });
    }
  }

  const current = latestShelters.length ? latestShelters : await readLocalOrSeed();
  const next = [record, ...current];
  await cacheSheltersLocally(next);
  notifyAll(next);
  return tempId;
}

export async function updateShelter(
  shelterId: string,
  data: ShelterFormData,
  updatedBy = 'Admin'
): Promise<void> {
  const updatedLocal: Shelter = {
    ...data,
    id: shelterId,
    availableBeds: clampBeds(data.availableBeds, data.totalBeds),
    totalBeds: Math.max(0, Math.round(data.totalBeds)),
    updatedAt: new Date().toISOString(),
    updatedBy,
  };

  const current = latestShelters.length ? latestShelters : await readLocalOrSeed();
  const next = current.map((s) => (s.id === shelterId ? updatedLocal : s));
  await cacheSheltersLocally(next);
  notifyAll(next);

  if (isApiConfigured) {
    try {
      const saved = await apiRequest<Shelter>(`/api/v1/shelters/${shelterId}`, {
        method: 'PUT',
        body: data,
        requireAuth: true,
      });
      const merged = next.map((s) => (s.id === shelterId ? saved : s));
      await cacheSheltersLocally(merged);
      notifyAll(merged);
    } catch {
      await enqueueOfflineRequest('PUT', `/api/v1/shelters/${shelterId}`, data);
    }
  }
}

export async function deleteShelter(shelterId: string): Promise<void> {
  const current = latestShelters.length ? latestShelters : await readLocalOrSeed();
  const next = current.filter((s) => s.id !== shelterId);
  await cacheSheltersLocally(next);
  notifyAll(next);

  if (isApiConfigured) {
    try {
      await apiRequest<void>(`/api/v1/shelters/${shelterId}`, {
        method: 'DELETE',
        requireAuth: true,
      });
    } catch {
      await enqueueOfflineRequest('DELETE', `/api/v1/shelters/${shelterId}`, {});
    }
  }
}

export async function seedSampleShelters(_updatedBy = 'Admin'): Promise<void> {
  if (isApiConfigured) {
    try {
      await apiRequest<Shelter[]>('/api/v1/shelters/seed', {
        method: 'POST',
        requireAuth: true,
      });
      await fetchSheltersOnce();
      return;
    } catch {
      // Fallback to local SQLite reset when offline
    }
  }

  await cacheSheltersLocally([...SEED_SHELTERS]);
  notifyAll([...SEED_SHELTERS]);
}
