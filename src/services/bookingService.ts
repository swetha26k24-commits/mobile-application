import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebaseConfig';
import { fetchSheltersOnce, updateShelterBeds } from './shelterService';
import type { BedBooking, BookingFormData, BookingStatus } from '../types/shelter';

const BOOKINGS_COLLECTION = 'bookings';
const DEMO_BOOKINGS_KEY = '@shelter_finder:demo_bookings_v1';

type BookingsListener = (bookings: BedBooking[]) => void;
const demoBookingListeners = new Set<BookingsListener>();

function generateReferenceCode(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `SF-${new Date().getFullYear()}-${digits}`;
}

function notifyDemoBookings(bookings: BedBooking[]): void {
  demoBookingListeners.forEach((listener) => listener(bookings));
}

async function readDemoBookings(): Promise<BedBooking[]> {
  try {
    const raw = await AsyncStorage.getItem(DEMO_BOOKINGS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BedBooking[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeDemoBookings(bookings: BedBooking[]): Promise<void> {
  await AsyncStorage.setItem(DEMO_BOOKINGS_KEY, JSON.stringify(bookings));
  notifyDemoBookings(bookings);
}

export function subscribeToBookings(
  onUpdate: BookingsListener,
  onError?: (error: Error) => void
): Unsubscribe {
  if (isFirebaseConfigured && db) {
    const q = query(collection(db, BOOKINGS_COLLECTION), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const items = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<BedBooking, 'id'>),
        }));
        onUpdate(items);
      },
      (err) => onError?.(err instanceof Error ? err : new Error('Failed to load bookings'))
    );
  }

  let active = true;
  demoBookingListeners.add(onUpdate);
  readDemoBookings()
    .then((items) => {
      if (active) onUpdate(items);
    })
    .catch((err) => {
      if (active) onError?.(err instanceof Error ? err : new Error('Failed to read bookings'));
    });

  return () => {
    active = false;
    demoBookingListeners.delete(onUpdate);
  };
}

/**
 * Atomically reserves 1 bed and creates a booking record.
 * Works with Cloud Firestore transactions when live, or AsyncStorage in Demo Mode.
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

  const referenceCode = generateReferenceCode();
  const createdAt = new Date().toISOString();

  if (isFirebaseConfigured && db) {
    const firestore = db;
    const shelterRef = doc(firestore, 'shelters', input.shelterId);
    const bookingRef = doc(collection(firestore, BOOKINGS_COLLECTION));

    return runTransaction(firestore, async (tx) => {
      const shelterSnap = await tx.get(shelterRef);
      if (!shelterSnap.exists()) {
        throw new Error('This shelter is no longer available.');
      }

      const data = shelterSnap.data();
      const totalBeds = Number(data.totalBeds ?? 0);
      const currentAvailable = Number(data.availableBeds ?? 0);
      if (currentAvailable <= 0) {
        throw new Error('Sorry, no beds are currently free at this shelter.');
      }

      const nextAvailable = currentAvailable - 1;
      tx.update(shelterRef, {
        availableBeds: nextAvailable,
        updatedAt: createdAt,
        updatedBy: 'Guest Booking',
      });

      const booking: BedBooking = {
        id: bookingRef.id,
        referenceCode,
        shelterId: input.shelterId,
        shelterName: String(data.name ?? 'Shelter'),
        shelterAddress: String(data.address ?? ''),
        shelterPhone: String(data.phone ?? ''),
        shelterTimings: String(data.timings ?? ''),
        guestName,
        age,
        nativePlace,
        gender: input.gender,
        phone: input.phone?.trim() || undefined,
        status: 'confirmed',
        bedsAfterBooking: nextAvailable,
        totalBedsAtBooking: totalBeds,
        createdAt,
      };

      const cleanBooking: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(booking)) {
        if (v !== undefined && k !== 'id') cleanBooking[k] = v;
      }
      tx.set(bookingRef, cleanBooking);

      return booking;
    });
  }

  // Demo Mode local booking
  const shelters = await fetchSheltersOnce();
  const shelter = shelters.find((s) => s.id === input.shelterId);
  if (!shelter) throw new Error('Shelter not found.');
  if (shelter.availableBeds <= 0) {
    throw new Error('Sorry, no beds are currently free at this shelter.');
  }

  const nextAvailable = shelter.availableBeds - 1;
  await updateShelterBeds(shelter.id, nextAvailable, shelter.totalBeds, 'Guest Booking');

  const booking: BedBooking = {
    id: `bk-${Date.now()}`,
    referenceCode,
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
    createdAt,
  };

  const current = await readDemoBookings();
  await writeDemoBookings([booking, ...current]);
  return booking;
}

/**
 * Cancels a booking and restores 1 available bed back to the shelter.
 */
export async function cancelBedBooking(booking: BedBooking): Promise<void> {
  if (booking.status === 'cancelled') return;

  if (isFirebaseConfigured && db) {
    const firestore = db;
    const bookingRef = doc(firestore, BOOKINGS_COLLECTION, booking.id);
    const shelterRef = doc(firestore, 'shelters', booking.shelterId);

    await runTransaction(firestore, async (tx) => {
      const shelterSnap = await tx.get(shelterRef);
      tx.update(bookingRef, { status: 'cancelled' });
      if (shelterSnap.exists()) {
        const data = shelterSnap.data();
        const total = Number(data.totalBeds ?? 0);
        const avail = Number(data.availableBeds ?? 0);
        tx.update(shelterRef, {
          availableBeds: Math.min(total, avail + 1),
          updatedAt: new Date().toISOString(),
          updatedBy: 'Booking Cancelled',
        });
      }
    });
    return;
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

  const current = await readDemoBookings();
  const next = current.map((b) =>
    b.id === booking.id ? { ...b, status: 'cancelled' as BookingStatus } : b
  );
  await writeDemoBookings(next);
}

export async function updateBookingStatus(
  bookingId: string,
  status: BookingStatus
): Promise<void> {
  if (isFirebaseConfigured && db) {
    await updateDoc(doc(db, BOOKINGS_COLLECTION, bookingId), { status });
    return;
  }
  const current = await readDemoBookings();
  const next = current.map((b) => (b.id === bookingId ? { ...b, status } : b));
  await writeDemoBookings(next);
}
