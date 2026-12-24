import type { Coordinates } from '../types/shelter';
import { calculateDistanceKm } from '../utils/geo';

export type NearbyPlaceKind =
  | 'shelter'
  | 'food'
  | 'hospital'
  | 'police'
  | 'park'
  | 'worship';

export interface GeocodedPlace {
  displayName: string;
  shortName: string;
  location: Coordinates;
  countryCode?: string;
}

export interface WorldwideNearbyPlace {
  id: string;
  name: string;
  kind: NearbyPlaceKind;
  address: string;
  location: Coordinates;
  distanceKm: number;
  phone?: string;
  openingHours?: string;
  website?: string;
}

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

/**
 * Searches any country, state, district, city, town, village, street, park,
 * or garden worldwide using OpenStreetMap Nominatim (free, no API key).
 */
export async function searchGlobalPlace(query: string): Promise<GeocodedPlace[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const url = `${NOMINATIM_BASE}/search?format=json&addressdetails=1&limit=6&q=${encodeURIComponent(trimmed)}`;
  const res = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'ShelterFinderApp/1.0',
    },
  });
  if (!res.ok) {
    throw new Error('Location search failed. Please check your connection.');
  }

  const rows = (await res.json()) as Array<{
    display_name: string;
    name?: string;
    lat: string;
    lon: string;
    address?: { country_code?: string };
  }>;

  return rows.map((row) => ({
    displayName: row.display_name,
    shortName: row.name || row.display_name.split(',')[0],
    location: {
      latitude: Number(row.lat),
      longitude: Number(row.lon),
    },
    countryCode: row.address?.country_code?.toUpperCase(),
  }));
}

/**
 * Reverse geocodes a GPS coordinate into a readable street/town/district/country label.
 */
export async function reverseGeocodeGlobal(coords: Coordinates): Promise<string | null> {
  try {
    const url = `${NOMINATIM_BASE}/reverse?format=json&zoom=16&lat=${coords.latitude}&lon=${coords.longitude}`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'ShelterFinderApp/1.0',
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { display_name?: string };
    return data.display_name ?? null;
  } catch {
    return null;
  }
}

function classifyOsmTags(tags: Record<string, string>): NearbyPlaceKind | null {
  if (tags.social_facility === 'shelter' || tags.amenity === 'shelter') return 'shelter';
  if (tags.social_facility === 'soup_kitchen' || tags.social_facility === 'food_bank') return 'food';
  if (tags.amenity === 'hospital' || tags.amenity === 'clinic') return 'hospital';
  if (tags.amenity === 'police') return 'police';
  if (tags.leisure === 'park' || tags.leisure === 'garden') return 'park';
  if (tags.amenity === 'place_of_worship') return 'worship';
  if (tags.social_facility === 'homeless_shelter' || tags.amenity === 'community_centre') return 'shelter';
  return null;
}

/**
 * Queries real nearby shelters, food kitchens, hospitals, police stations,
 * parks/gardens, and places of worship around any GPS point worldwide.
 */
export async function fetchNearbyWorldwidePlaces(
  center: Coordinates,
  radiusMeters = 5000
): Promise<WorldwideNearbyPlace[]> {
  const r = Math.min(25000, Math.max(500, Math.round(radiusMeters)));
  const { latitude: lat, longitude: lon } = center;

  const query = `
[out:json][timeout:20];
(
  nwr["amenity"="shelter"](around:${r},${lat},${lon});
  nwr["social_facility"="shelter"](around:${r},${lat},${lon});
  nwr["social_facility"="homeless_shelter"](around:${r},${lat},${lon});
  nwr["social_facility"="soup_kitchen"](around:${r},${lat},${lon});
  nwr["social_facility"="food_bank"](around:${r},${lat},${lon});
  nwr["amenity"="community_centre"](around:${r},${lat},${lon});
  nwr["amenity"="hospital"](around:${r},${lat},${lon});
  nwr["amenity"="clinic"](around:${r},${lat},${lon});
  nwr["amenity"="police"](around:${r},${lat},${lon});
  nwr["leisure"="park"](around:${r},${lat},${lon});
  nwr["leisure"="garden"](around:${r},${lat},${lon});
  nwr["amenity"="place_of_worship"](around:${r},${lat},${lon});
);
out center 80;
`.trim();

  const res = await fetch(OVERPASS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
    body: `data=${encodeURIComponent(query)}`,
  });

  if (!res.ok) {
    throw new Error('Nearby OpenStreetMap lookup is busy. Try again shortly.');
  }

  const json = (await res.json()) as {
    elements?: Array<{
      type: string;
      id: number;
      lat?: number;
      lon?: number;
      center?: { lat: number; lon: number };
      tags?: Record<string, string>;
    }>;
  };

  const results: WorldwideNearbyPlace[] = [];
  for (const el of json.elements ?? []) {
    const tags = el.tags ?? {};
    const kind = classifyOsmTags(tags);
    const ptLat = el.lat ?? el.center?.lat;
    const ptLon = el.lon ?? el.center?.lon;
    if (!kind || ptLat === undefined || ptLon === undefined) continue;

    const name = tags.name || tags['name:en'] || `${kind.charAt(0).toUpperCase() + kind.slice(1)}`;
    const addressParts = [
      tags['addr:street'],
      tags['addr:suburb'] || tags['addr:neighbourhood'],
      tags['addr:city'] || tags['addr:district'] || tags['addr:town'],
      tags['addr:state'],
    ].filter(Boolean);

    const loc: Coordinates = { latitude: ptLat, longitude: ptLon };
    results.push({
      id: `osm-${el.type}-${el.id}`,
      name,
      kind,
      address: addressParts.join(', ') || `${ptLat.toFixed(4)}, ${ptLon.toFixed(4)}`,
      location: loc,
      distanceKm: calculateDistanceKm(center, loc),
      phone: tags.phone || tags['contact:phone'] || tags['phone:mobile'] || undefined,
      openingHours: tags.opening_hours || undefined,
      website: tags.website || tags['contact:website'] || undefined,
    });
  }

  return results.sort((a, b) => a.distanceKm - b.distanceKm);
}
