import { Alert, Linking, Platform, Share } from 'react-native';
import type { Coordinates, Shelter, ShelterWithDistance } from '../types/shelter';

const EARTH_RADIUS_KM = 6371;

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/**
 * Great-circle Haversine distance in kilometers between two GPS points.
 */
export function calculateDistanceKm(from: Coordinates, to: Coordinates): number {
  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);
  const lat1 = toRadians(from.latitude);
  const lat2 = toRadians(to.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export function formatDistance(distanceKm: number | null): string {
  if (distanceKm === null || Number.isNaN(distanceKm)) {
    return '—';
  }
  if (distanceKm < 1) {
    return `${Math.max(50, Math.round(distanceKm * 1000))} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

export function buildGoogleMapsDirectionsUrl(
  destination: Coordinates,
  label?: string
): string {
  const coords = `${destination.latitude},${destination.longitude}`;
  const encodedQuery = label ? encodeURIComponent(label) : coords;
  return `https://www.google.com/maps/dir/?api=1&destination=${coords}&destination_place_id=&travelmode=walking&query=${encodedQuery}`;
}

/**
 * Opens native GPS navigation (Apple Maps on iOS, Google Maps on Android)
 * with a reliable web Google Maps fallback.
 */
export async function openGpsNavigation(
  destination: Coordinates,
  shelterName: string,
  address?: string
): Promise<void> {
  const { latitude, longitude } = destination;
  const encodedLabel = encodeURIComponent(shelterName);
  const webUrl = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}&travelmode=walking`;

  try {
    if (Platform.OS === 'ios') {
      const appleUrl = `http://maps.apple.com/?daddr=${latitude},${longitude}&dirflg=w&q=${encodedLabel}`;
      const canOpenApple = await Linking.canOpenURL(appleUrl);
      if (canOpenApple) {
        await Linking.openURL(appleUrl);
        return;
      }
    }

    if (Platform.OS === 'android') {
      const googleNavUrl = `google.navigation:q=${latitude},${longitude}&mode=w`;
      const canOpenGoogleNav = await Linking.canOpenURL(googleNavUrl);
      if (canOpenGoogleNav) {
        await Linking.openURL(googleNavUrl);
        return;
      }
      const geoUrl = `geo:${latitude},${longitude}?q=${latitude},${longitude}(${encodedLabel})`;
      const canOpenGeo = await Linking.canOpenURL(geoUrl);
      if (canOpenGeo) {
        await Linking.openURL(geoUrl);
        return;
      }
    }

    await Linking.openURL(webUrl);
  } catch {
    Alert.alert(
      'Unable to Open Maps',
      address
        ? `Please search for this address in your maps app:\n\n${shelterName}\n${address}`
        : `Coordinates: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`
    );
  }
}

/**
 * Opens the device phone dialer for a shelter or emergency number.
 */
export async function callPhoneNumber(phone: string, label?: string): Promise<void> {
  const cleaned = phone.replace(/[^\d+]/g, '');
  if (!cleaned) {
    Alert.alert('No Phone Number', 'This contact does not have a valid phone number listed.');
    return;
  }

  const telUrl = `tel:${cleaned}`;
  try {
    const supported = await Linking.canOpenURL(telUrl);
    if (supported) {
      await Linking.openURL(telUrl);
    } else {
      Alert.alert(
        label ?? 'Call Number',
        `Dial this number from your phone:\n\n${phone}`,
        [{ text: 'OK' }]
      );
    }
  } catch {
    Alert.alert(
      label ?? 'Call Number',
      `Please dial:\n\n${phone}`,
      [{ text: 'OK' }]
    );
  }
}

export async function openWebsite(url: string): Promise<void> {
  const normalized = url.startsWith('http') ? url : `https://${url}`;
  try {
    await Linking.openURL(normalized);
  } catch {
    Alert.alert('Cannot Open Link', normalized);
  }
}

export async function shareShelterInfo(shelter: Shelter | ShelterWithDistance): Promise<void> {
  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${shelter.location.latitude},${shelter.location.longitude}`;
  const message = [
    `🏠 ${shelter.name}`,
    `🛏 Available beds: ${shelter.availableBeds} / ${shelter.totalBeds}`,
    `🕒 Hours: ${shelter.timings}`,
    `📍 Address: ${shelter.address}`,
    `📞 Phone: ${shelter.phone}`,
    `🗺 Map: ${mapsLink}`,
    '',
    'Shared via Shelter Finder',
  ].join('\n');

  try {
    await Share.share({
      title: shelter.name,
      message,
    });
  } catch {
    // User dismissed share sheet
  }
}

export async function shareEmergencyLocation(
  coords: Coordinates,
  nearestShelter?: ShelterWithDistance | null
): Promise<void> {
  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${coords.latitude},${coords.longitude}`;
  const lines = [
    '🚨 I need help finding shelter. Here is my current location:',
    `📍 ${mapsLink}`,
    `Coordinates: ${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`,
  ];

  if (nearestShelter) {
    lines.push(
      '',
      `Nearest open shelter: ${nearestShelter.name} (${formatDistance(nearestShelter.distanceKm)} away)`,
      `Beds free: ${nearestShelter.availableBeds} | Phone: ${nearestShelter.phone}`
    );
  }

  try {
    await Share.share({
      title: 'My Current Location — Need Shelter Help',
      message: lines.join('\n'),
    });
  } catch {
    // User dismissed share sheet
  }
}
