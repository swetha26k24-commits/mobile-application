import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import * as Location from 'expo-location';
import { DEFAULT_CENTER } from '../data/seedShelters';
import { isCloudLive } from '../config/appConfig';
import { initOfflineDb } from '../database/sqliteDb';
import { fetchSheltersOnce, subscribeToShelters } from '../services/shelterService';
import type { Coordinates, Shelter, ShelterWithDistance } from '../types/shelter';
import { calculateDistanceKm } from '../utils/geo';

export type LocationStatus = 'loading' | 'granted' | 'denied' | 'fallback';

interface SheltersContextValue {
  shelters: ShelterWithDistance[];
  activeShelters: ShelterWithDistance[];
  nearestOpenShelter: ShelterWithDistance | null;
  userLocation: Coordinates;
  locationStatus: LocationStatus;
  locationLabel: string;
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  isBackendLive: boolean;
  totalFreeBeds: number;
  openShelterCount: number;
  refreshShelters: () => Promise<void>;
  refreshLocation: () => Promise<Coordinates>;
  getShelterById: (id: string) => ShelterWithDistance | undefined;
}

const SheltersContext = createContext<SheltersContextValue | undefined>(undefined);

export function SheltersProvider({ children }: { children: ReactNode }) {
  const [rawShelters, setRawShelters] = useState<Shelter[]>([]);
  const [userLocation, setUserLocation] = useState<Coordinates>(DEFAULT_CENTER);
  const [locationStatus, setLocationStatus] = useState<LocationStatus>('loading');
  const [locationLabel, setLocationLabel] = useState<string>('Finding your location...');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refreshLocation = useCallback(async (): Promise<Coordinates> => {
    setLocationStatus('loading');
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        setLocationStatus('denied');
        setLocationLabel('Location off • Using city center');
        setUserLocation(DEFAULT_CENTER);
        return DEFAULT_CENTER;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const coords: Coordinates = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      };
      setUserLocation(coords);
      setLocationStatus('granted');

      try {
        const [place] = await Location.reverseGeocodeAsync(coords);
        if (place) {
          const area = place.district || place.subregion || place.city || place.region;
          setLocationLabel(area ? `Near ${area}` : 'GPS active');
        } else {
          setLocationLabel('GPS active');
        }
      } catch {
        setLocationLabel('GPS active');
      }

      return coords;
    } catch {
      setLocationStatus('fallback');
      setLocationLabel('Using default city center');
      setUserLocation(DEFAULT_CENTER);
      return DEFAULT_CENTER;
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    initOfflineDb();
    const unsubscribe = subscribeToShelters(
      (items) => {
        if (!mounted) return;
        setRawShelters(items);
        setError(null);
        setIsLoading(false);
      },
      (err) => {
        if (!mounted) return;
        setError(err.message);
        setIsLoading(false);
      }
    );

    refreshLocation();

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [refreshLocation]);

  const refreshShelters = useCallback(async () => {
    setIsRefreshing(true);
    setError(null);
    try {
      const [items] = await Promise.all([fetchSheltersOnce(), refreshLocation()]);
      setRawShelters(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to refresh shelters');
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshLocation]);

  const shelters = useMemo<ShelterWithDistance[]>(() => {
    return rawShelters.map((shelter) => ({
      ...shelter,
      distanceKm: calculateDistanceKm(userLocation, shelter.location),
    }));
  }, [rawShelters, userLocation]);

  const activeShelters = useMemo<ShelterWithDistance[]>(() => {
    return shelters
      .filter((s) => s.isActive)
      .sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  }, [shelters]);

  const nearestOpenShelter = useMemo<ShelterWithDistance | null>(() => {
    return activeShelters.find((s) => s.availableBeds > 0) ?? null;
  }, [activeShelters]);

  const totalFreeBeds = useMemo(
    () => activeShelters.reduce((sum, s) => sum + Math.max(0, s.availableBeds), 0),
    [activeShelters]
  );

  const openShelterCount = useMemo(
    () => activeShelters.filter((s) => s.availableBeds > 0).length,
    [activeShelters]
  );

  const getShelterById = useCallback(
    (id: string) => shelters.find((s) => s.id === id),
    [shelters]
  );

  const value = useMemo<SheltersContextValue>(
    () => ({
      shelters,
      activeShelters,
      nearestOpenShelter,
      userLocation,
      locationStatus,
      locationLabel,
      isLoading,
      isRefreshing,
      error,
      isBackendLive: isCloudLive,
      totalFreeBeds,
      openShelterCount,
      refreshShelters,
      refreshLocation,
      getShelterById,
    }),
    [
      shelters,
      activeShelters,
      nearestOpenShelter,
      userLocation,
      locationStatus,
      locationLabel,
      isLoading,
      isRefreshing,
      error,
      totalFreeBeds,
      openShelterCount,
      refreshShelters,
      refreshLocation,
      getShelterById,
    ]
  );

  return <SheltersContext.Provider value={value}>{children}</SheltersContext.Provider>;
}

export function useShelters(): SheltersContextValue {
  const ctx = useContext(SheltersContext);
  if (!ctx) {
    throw new Error('useShelters must be used inside SheltersProvider');
  }
  return ctx;
}
