import { isApiConfigured } from '../config/appConfig';
import {
  cacheBookingsLocally,
  enqueueOfflineRequest,
  getCachedBookingsLocally,
} from '../database/sqliteDb';
import type { BedBooking, BookingFormData, BookingStatus } from '../types/shelter';
import { apiRequest } from './apiClient';
import { fetchSheltersOnce, updateShelterBeds } from './shelterService';

type Unsubscribe = () => void;
type BookingsListener = (bookings: BedBooking[]) => void;

const listeners = new Set<BookingsListener>();

function generateReferenceCode(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `SF-${new Date().getFullYear()}-${digits}`;
}

function notifyAll(bookings: BedBooking[]): void {
  listeners.forEach((listener) => listener(bookings));
}

export async function fetchBookingsOnce(): Promise<BedBooking[]> {
  if (isApiConfigured) {
    try {
      const remote = await apiRequest<BedBooking[]>('/api/v1/bookings');
      await cacheBookingsLocally(remote);
      notifyAll(remote);
      return remote;
    } catch {
      // Serve offline SQLite cache
    }
  }
  const cached = await getCachedBookingsLocally();
  notifyAll(cached);
  return cached;
}

export function subscribeToBookings(
  onUpdate: BookingsListener,
  onError?: (error: Error) => void
): Unsubscribe {
  let active = true;
  listeners.add(onUpdate);

  getCachedBookingsLocally()
    .then((local) => {
      if (active) onUpdate(local);
      if (isApiConfigured) return fetchBookingsOnce();
      return local;
    })
    .catch((err) => {
      if (active) {
        onError?.(err instanceof Error ? err : new Error('Failed to load bookings'));
      }
    });

  return () => {
    active = false;
    listeners.delete(onUpdate);
  };
}

/**
 * Reserves 1 bed through the FastAPI REST endpoint (atomic PostgreSQL RPC).
 * Saves to SQLite cache & queues offline if disconnected.
 */
export async function createBedBooking(input: BookingFormData): Promise<BedBooking> {
  const guestName = input.guestName.trim();
  const nativePlace = input.nativePlace.trim();
  const age = Math.round(input.age);

  if (!guestName) throw new Error('Please enter your full name.');
  if (!Number.isFinite(age) || age < 1 || age > 120) {
    throw new Error('Please enter a valid age between 1 and 120.');
  }
  if (!nativePlace) throw new Error('Please enter your native place / hometown.');

  if (isApiConfigured) {
    try {
      const created = await apiRequest<BedBooking>('/api/v1/bookings', {
        method: 'POST',
        body: {
          shelterId: input.shelterId,
          guestName,
          age,
          nativePlace,
          gender: input.gender,
          phone: input.phone?.trim() || undefined,
        },
      });
      const current = await getCachedBookingsLocally();
      const next = [created, ...current.filter((b) => b.id !== created.id)];
      await cacheBookingsLocally(next);
      notifyAll(next);
      // Refresh shelters so updated free bed count appears everywhere
      await fetchSheltersOnce();
      return created;
    } catch (err) {
      // Only fall back offline if server is unreachable (network error); surface real validation errors
      const status = (err as { status?: number })?.status;
      if (status && status >= 400 && status < 500) {
        throw err;
      }
      await enqueueOfflineRequest('POST', '/api/v1/bookings', input);
    }
  }

  // Offline / SQLite fallback booking
  const shelters = await fetchSheltersOnce();
  const shelter = shelters.find((s) => s.id === input.shelterId);
  if (!shelter) throw new Error('Shelter not found.');
  if (shelter.availableBeds <= 0) {
    throw new Error('Sorry, no beds are currently free at this shelter.');
  }

  const nextAvailable = shelter.availableBeds - 1;
  await updateShelterBeds(shelter.id, nextAvailable, shelter.totalBeds, 'Guest Booking (Offline)');

  const booking: BedBooking = {
    id: `bk-${Date.now()}`,
    referenceCode: generateReferenceCode(),
    shelterId: shelter.id,
    shelterName: shelter.name,
    shelterAddress: shelter.address,
    shelterPhone: shelter.phone,
    shelterTimings: shelter.timings,
    guestName,
    age,
    nativePlace,
    gender: input.gender,
    phone: input.phone?.trim() || undefined,
    status: 'confirmed',
    bedsAfterBooking: nextAvailable,
    totalBedsAtBooking: shelter.totalBeds,
    createdAt: new Date().toISOString(),
  };

  const current = await getCachedBookingsLocally();
  const next = [booking, ...current];
  await cacheBookingsLocally(next);
  notifyAll(next);
  return booking;
}

export async function cancelBedBooking(booking: BedBooking): Promise<void> {
  if (booking.status === 'cancelled') return;

  if (isApiConfigured) {
    try {
      await apiRequest<BedBooking>(`/api/v1/bookings/${booking.id}/cancel`, {
        method: 'POST',
      });
      await fetchBookingsOnce();
      await fetchSheltersOnce();
      return;
    } catch {
      await enqueueOfflineRequest('POST', `/api/v1/bookings/${booking.id}/cancel`, {});
    }
  }

  const shelters = await fetchSheltersOnce();
  const shelter = shelters.find((s) => s.id === booking.shelterId);
  if (shelter) {
    await updateShelterBeds(
      shelter.id,
      Math.min(shelter.totalBeds, shelter.availableBeds + 1),
      shelter.totalBeds,
      'Booking Cancelled'
    );
  }

  const current = await getCachedBookingsLocally();
  const next = current.map((b) =>
    b.id === booking.id ? { ...b, status: 'cancelled' as BookingStatus } : b
  );
  await cacheBookingsLocally(next);
  notifyAll(next);
}

export async function updateBookingStatus(
  bookingId: string,
  status: BookingStatus
): Promise<void> {
  if (isApiConfigured) {
    try {
      await apiRequest<BedBooking>(`/api/v1/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: { status },
        requireAuth: true,
      });
      await fetchBookingsOnce();
      return;
    } catch {
      await enqueueOfflineRequest('PATCH', `/api/v1/bookings/${bookingId}/status`, { status });
    }
  }

  const current = await getCachedBookingsLocally();
  const next = current.map((b) => (b.id === bookingId ? { ...b, status } : b));
  await cacheBookingsLocally(next);
  notifyAll(next);
}

export async function deleteBookingFromHistory(bookingId: string): Promise<void> {
  const current = await getCachedBookingsLocally();
  const next = current.filter((b) => b.id !== bookingId);
  await cacheBookingsLocally(next);
  notifyAll(next);
}

export async function clearCancelledBookings(): Promise<void> {
  const current = await getCachedBookingsLocally();
  const next = current.filter((b) => b.status !== 'cancelled');
  await cacheBookingsLocally(next);
  notifyAll(next);
}
