import React, { useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { Region } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { canUseNativeMapView } from '../config/appConfig';
import { BedAvailabilityBadge } from '../components/BedAvailabilityBadge';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../constants/theme';
import { useShelters } from '../context/SheltersContext';
import type {
  RootTabParamList,
  SheltersStackParamList,
  ShelterWithDistance,
} from '../types/shelter';
import { callPhoneNumber, formatDistance, openGpsNavigation } from '../utils/geo';
import { getBedStatus } from '../utils/time';

type MapNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<RootTabParamList, 'MapTab'>,
  NativeStackNavigationProp<SheltersStackParamList>
>;

type NativeMapsModule = {
  default: React.ComponentType<Record<string, unknown>>;
  Marker: React.ComponentType<Record<string, unknown>>;
};

function loadNativeMaps(): NativeMapsModule | null {
  if (!canUseNativeMapView || Platform.OS === 'web') return null;
  try {
    // Lazily required so Android APKs without a Google Maps key never load native map code
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('react-native-maps') as NativeMapsModule;
  } catch {
    return null;
  }
}

export function MapScreen() {
  const navigation = useNavigation<MapNavProp>();
  const mapRef = useRef<{ animateToRegion?: (region: Region, duration?: number) => void } | null>(null);
  const { activeShelters, userLocation, refreshLocation } = useShelters();
  const nativeMaps = useMemo(() => loadNativeMaps(), []);

  const [openOnly, setOpenOnly] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const visibleShelters = useMemo(() => {
    return openOnly
      ? activeShelters.filter((s) => s.availableBeds > 0)
      : activeShelters;
  }, [activeShelters, openOnly]);

  const selectedShelter: ShelterWithDistance | null = useMemo(() => {
    if (!selectedId) return visibleShelters[0] ?? null;
    return visibleShelters.find((s) => s.id === selectedId) ?? visibleShelters[0] ?? null;
  }, [selectedId, visibleShelters]);

  const initialRegion: Region = {
    latitude: userLocation.latitude,
    longitude: userLocation.longitude,
    latitudeDelta: 0.055,
    longitudeDelta: 0.055,
  };

  const handleRecenter = async () => {
    const coords = await refreshLocation();
    mapRef.current?.animateToRegion?.(
      {
        latitude: coords.latitude,
        longitude: coords.longitude,
        latitudeDelta: 0.045,
        longitudeDelta: 0.045,
      },
      500
    );
  };

  const handleOpenDetail = (shelterId: string) => {
    navigation.navigate('SheltersTab', {
      screen: 'ShelterDetail',
      params: { shelterId },
    } as never);
  };

  if (!nativeMaps || Platform.OS === 'web') {
    return (
      <SafeAreaView style={styles.webSafe} edges={['bottom']}>
        <View style={styles.webNotice}>
          <Ionicons name="map-outline" size={26} color={COLORS.primary} />
          <View style={styles.webNoticeTextWrap}>
            <Text style={styles.webNoticeTitle}>Nearby Shelter Locations</Text>
            <Text style={styles.webNoticeBody}>
              Tap any shelter below to open turn-by-turn GPS navigation directly in
              Google Maps, or call right away.
            </Text>
          </View>
        </View>
        <View style={{ paddingHorizontal: SPACING.lg, marginBottom: SPACING.sm, flexDirection: 'row', gap: SPACING.sm }}>
          <Pressable
            style={[styles.filterPill, openOnly ? styles.filterPillActive : null]}
            onPress={() => setOpenOnly((prev) => !prev)}
          >
            <Ionicons
              name={openOnly ? 'checkmark-circle' : 'filter-outline'}
              size={16}
              color={openOnly ? COLORS.textInverse : COLORS.primary}
            />
            <Text style={[styles.filterPillText, openOnly ? styles.filterPillTextActive : null]}>
              {openOnly ? 'Beds Open Only' : 'All Shelters'}
            </Text>
          </Pressable>
          <Pressable style={styles.filterPill} onPress={handleRecenter}>
            <Ionicons name="locate" size={16} color={COLORS.primary} />
            <Text style={styles.filterPillText}>Refresh GPS</Text>
          </Pressable>
        </View>
        <FlatList
          data={visibleShelters}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.webList}
          renderItem={({ item }) => (
            <View style={styles.webCard}>
              <View style={styles.previewHeader}>
                <View style={styles.previewTitleWrap}>
                  <Text style={styles.previewTitle}>{item.name}</Text>
                  <Text style={styles.previewSub}>
                    {formatDistance(item.distanceKm)} • {item.address}
                  </Text>
                </View>
                <BedAvailabilityBadge
                  availableBeds={item.availableBeds}
                  totalBeds={item.totalBeds}
                  size="compact"
                />
              </View>
              <View style={styles.previewActions}>
                <Pressable
                  style={styles.navBtn}
                  onPress={() => openGpsNavigation(item.location, item.name, item.address)}
                >
                  <Ionicons name="navigate" size={16} color={COLORS.textInverse} />
                  <Text style={styles.navBtnText}>Open Maps</Text>
                </Pressable>
                <Pressable
                  style={styles.callBtn}
                  onPress={() => callPhoneNumber(item.phone, item.name)}
                >
                  <Ionicons name="call-outline" size={16} color={COLORS.primary} />
                  <Text style={styles.callBtnText}>Call</Text>
                </Pressable>
                <Pressable
                  style={styles.detailBtn}
                  onPress={() => handleOpenDetail(item.id)}
                >
                  <Text style={styles.detailBtnText}>Details</Text>
                  <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
                </Pressable>
              </View>
            </View>
          )}
        />
      </SafeAreaView>
    );
  }

  const NativeMapView = nativeMaps.default;
  const NativeMarker = nativeMaps.Marker;

  return (
    <View style={styles.container}>
      <NativeMapView
        ref={mapRef}
        style={styles.map}
        initialRegion={initialRegion}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {visibleShelters.map((shelter) => {
          const { status } = getBedStatus(shelter.availableBeds, shelter.totalBeds);
          const pinColor =
            status === 'available'
              ? COLORS.available
              : status === 'limited'
                ? COLORS.limited
                : COLORS.full;
          return (
            <NativeMarker
              key={shelter.id}
              coordinate={shelter.location}
              title={shelter.name}
              description={`${shelter.availableBeds} / ${shelter.totalBeds} beds free`}
              pinColor={pinColor}
              onPress={() => setSelectedId(shelter.id)}
            />
          );
        })}
      </NativeMapView>

      {/* Top overlay controls */}
      <View style={styles.topOverlay}>
        <Pressable
          style={[styles.filterPill, openOnly ? styles.filterPillActive : null]}
          onPress={() => setOpenOnly((prev) => !prev)}
        >
          <Ionicons
            name={openOnly ? 'checkmark-circle' : 'filter-outline'}
            size={16}
            color={openOnly ? COLORS.textInverse : COLORS.primary}
          />
          <Text style={[styles.filterPillText, openOnly ? styles.filterPillTextActive : null]}>
            {openOnly ? 'Showing Beds Open' : 'Beds Open Only'}
          </Text>
        </Pressable>

        <View style={styles.legendCard}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.available }]} />
            <Text style={styles.legendText}>Open</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.limited }]} />
            <Text style={styles.legendText}>Low</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: COLORS.full }]} />
            <Text style={styles.legendText}>Full</Text>
          </View>
        </View>
      </View>

      {/* Recenter button */}
      <Pressable
        style={styles.recenterBtn}
        onPress={handleRecenter}
        accessibilityLabel="Center map on my location"
      >
        <Ionicons name="locate" size={22} color={COLORS.primary} />
      </Pressable>

      {/* Bottom Selected Shelter Card */}
      {selectedShelter ? (
        <View style={styles.previewCard}>
          <View style={styles.previewHeader}>
            <View style={styles.previewTitleWrap}>
              <Text style={styles.previewTitle} numberOfLines={1}>
                {selectedShelter.name}
              </Text>
              <Text style={styles.previewSub} numberOfLines={1}>
                {formatDistance(selectedShelter.distanceKm)} • {selectedShelter.timings}
              </Text>
            </View>
            <BedAvailabilityBadge
              availableBeds={selectedShelter.availableBeds}
              totalBeds={selectedShelter.totalBeds}
              size="compact"
            />
          </View>

          <Text style={styles.previewAddress} numberOfLines={1}>
            {selectedShelter.address}
          </Text>

          <View style={styles.previewActions}>
            <Pressable
              style={styles.navBtn}
              onPress={() =>
                openGpsNavigation(
                  selectedShelter.location,
                  selectedShelter.name,
                  selectedShelter.address
                )
              }
            >
              <Ionicons name="navigate" size={16} color={COLORS.textInverse} />
              <Text style={styles.navBtnText}>Navigate</Text>
            </Pressable>

            <Pressable
              style={styles.callBtn}
              onPress={() => callPhoneNumber(selectedShelter.phone, selectedShelter.name)}
            >
              <Ionicons name="call-outline" size={16} color={COLORS.primary} />
              <Text style={styles.callBtnText}>Call</Text>
            </Pressable>

            <Pressable
              style={styles.detailBtn}
              onPress={() => handleOpenDetail(selectedShelter.id)}
            >
              <Text style={styles.detailBtnText}>Details</Text>
              <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  map: {
    flex: 1,
  },
  topOverlay: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
    right: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 1,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  filterPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  filterPillTextActive: {
    color: COLORS.textInverse,
  },
  legendCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    ...SHADOWS.card,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  recenterBtn: {
    position: 'absolute',
    right: SPACING.md,
    bottom: 176,
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.floating,
  },
  previewCard: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    bottom: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.floating,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  previewTitleWrap: {
    flex: 1,
  },
  previewTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: COLORS.text,
  },
  previewSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
    marginTop: 2,
  },
  previewAddress: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginTop: SPACING.xs + 2,
    marginBottom: SPACING.md,
  },
  previewActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  navBtn: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
  },
  navBtnText: {
    color: COLORS.textInverse,
    fontSize: 14,
    fontWeight: '700',
  },
  callBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
  },
  callBtnText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  detailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: SPACING.sm,
  },
  detailBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  webSafe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  webNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    margin: SPACING.lg,
    marginBottom: SPACING.sm,
    padding: SPACING.lg,
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
  },
  webNoticeTextWrap: {
    flex: 1,
  },
  webNoticeTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  webNoticeBody: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
    marginTop: 2,
  },
  webList: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  webCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: SPACING.md,
    ...SHADOWS.card,
  },
});
