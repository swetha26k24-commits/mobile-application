import React, { useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRoute, type RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { canUseNativeMapView } from '../config/appConfig';
import { BedAvailabilityBadge } from '../components/BedAvailabilityBadge';
import { BookingModal } from '../components/BookingModal';
import { EmptyState } from '../components/EmptyState';
import { FacilityChip } from '../components/FacilityChip';
import { CATEGORY_META, COLORS, RADIUS, SHADOWS, SPACING } from '../constants/theme';
import { useShelters } from '../context/SheltersContext';
import type { SheltersStackParamList } from '../types/shelter';
import {
  callPhoneNumber,
  formatDistance,
  openGpsNavigation,
  openWebsite,
  shareShelterInfo,
} from '../utils/geo';
import { formatUpdatedAgo, getBedStatus } from '../utils/time';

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

export function ShelterDetailScreen() {
  const route = useRoute<RouteProp<SheltersStackParamList, 'ShelterDetail'>>();
  const { getShelterById } = useShelters();
  const [bookingVisible, setBookingVisible] = useState(false);
  const nativeMaps = useMemo(() => loadNativeMaps(), []);
  const shelter = getShelterById(route.params.shelterId);

  if (!shelter) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <EmptyState
          icon="alert-circle-outline"
          title="Shelter not found"
          description="This shelter may have been updated or removed. Please return to the list."
        />
      </SafeAreaView>
    );
  }

  const category = CATEGORY_META[shelter.category] ?? CATEGORY_META.all;
  const bedStatus = getBedStatus(shelter.availableBeds, shelter.totalBeds);
  const pinColor =
    bedStatus.status === 'available'
      ? COLORS.available
      : bedStatus.status === 'limited'
        ? COLORS.limited
        : COLORS.full;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.badgesRow}>
            <View style={[styles.pill, { backgroundColor: category.bgColor }]}>
              <Ionicons name={category.icon} size={13} color={category.color} />
              <Text style={[styles.pillText, { color: category.color }]}>
                {category.label}
              </Text>
            </View>
            {shelter.isOpen24Hours ? (
              <View style={[styles.pill, { backgroundColor: COLORS.primarySoft }]}>
                <Ionicons name="time-outline" size={13} color={COLORS.primary} />
                <Text style={[styles.pillText, { color: COLORS.primary }]}>Open 24/7</Text>
              </View>
            ) : null}
            <View style={[styles.pill, { backgroundColor: COLORS.surfaceMuted }]}>
              <Ionicons name="location-outline" size={13} color={COLORS.textSecondary} />
              <Text style={[styles.pillText, { color: COLORS.textSecondary }]}>
                {formatDistance(shelter.distanceKm)} away
              </Text>
            </View>
          </View>

          <Text style={styles.title}>{shelter.name}</Text>
          {shelter.neighborhood ? (
            <Text style={styles.neighborhood}>{shelter.neighborhood}</Text>
          ) : null}

          {shelter.description ? (
            <Text style={styles.description}>{shelter.description}</Text>
          ) : null}

          <BedAvailabilityBadge
            availableBeds={shelter.availableBeds}
            totalBeds={shelter.totalBeds}
            size="large"
            showProgressBar
          />

          <Text style={styles.updatedMeta}>
            {formatUpdatedAgo(shelter.updatedAt)}
            {shelter.updatedBy ? ` • by ${shelter.updatedBy}` : ''}
          </Text>

          {/* Primary Actions */}
          <View style={styles.ctaRow}>
            <Pressable
              style={({ pressed }) => [styles.ctaPrimary, pressed && styles.pressed]}
              onPress={() => openGpsNavigation(shelter.location, shelter.name, shelter.address)}
            >
              <Ionicons name="navigate" size={19} color={COLORS.textInverse} />
              <Text style={styles.ctaPrimaryText}>GPS Directions</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.ctaSecondary, pressed && styles.pressed]}
              onPress={() => callPhoneNumber(shelter.phone, shelter.name)}
            >
              <Ionicons name="call" size={19} color={COLORS.primary} />
              <Text style={styles.ctaSecondaryText}>Call Now</Text>
            </Pressable>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.bookBtn,
              shelter.availableBeds <= 0 && styles.bookBtnDisabled,
              pressed && shelter.availableBeds > 0 && styles.pressed,
            ]}
            disabled={shelter.availableBeds <= 0}
            onPress={() => setBookingVisible(true)}
          >
            <Ionicons name="bed" size={19} color={COLORS.textInverse} />
            <Text style={styles.bookBtnText}>
              {shelter.availableBeds > 0 ? 'Book a Free Bed Now' : 'Currently Full — Call Waitlist'}
            </Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.shareBtn, pressed && styles.pressed]}
            onPress={() => shareShelterInfo(shelter)}
          >
            <Ionicons name="share-social-outline" size={17} color={COLORS.textSecondary} />
            <Text style={styles.shareBtnText}>Share Shelter Details</Text>
          </Pressable>
        </View>

        {/* Location & Timings */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="map-outline" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Location & Timings</Text>
          </View>

          <Text style={styles.addressText}>{shelter.address}</Text>

          {nativeMaps && Platform.OS !== 'web' ? (
            <Pressable
              style={styles.mapPreviewWrap}
              onPress={() => openGpsNavigation(shelter.location, shelter.name, shelter.address)}
            >
              <nativeMaps.default
                style={styles.mapPreview}
                initialRegion={{
                  latitude: shelter.location.latitude,
                  longitude: shelter.location.longitude,
                  latitudeDelta: 0.012,
                  longitudeDelta: 0.012,
                }}
                scrollEnabled={false}
                zoomEnabled={false}
                pitchEnabled={false}
                rotateEnabled={false}
              >
                <nativeMaps.Marker
                  coordinate={shelter.location}
                  title={shelter.name}
                  description={`${shelter.availableBeds} beds free`}
                  pinColor={pinColor}
                />
              </nativeMaps.default>
              <View style={styles.mapOverlayHint}>
                <Ionicons name="open-outline" size={13} color={COLORS.textInverse} />
                <Text style={styles.mapOverlayHintText}>Tap to navigate</Text>
              </View>
            </Pressable>
          ) : (
            <Pressable
              style={styles.webMapFallback}
              onPress={() => openGpsNavigation(shelter.location, shelter.name, shelter.address)}
            >
              <Ionicons name="navigate-circle-outline" size={26} color={COLORS.primary} />
              <Text style={styles.webMapFallbackText}>Open location in Google Maps</Text>
            </Pressable>
          )}

          <View style={styles.infoList}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Hours</Text>
              <Text style={styles.infoValue}>{shelter.timings}</Text>
            </View>
            {shelter.checkInTime ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Check-in</Text>
                <Text style={styles.infoValue}>{shelter.checkInTime}</Text>
              </View>
            ) : null}
            {shelter.checkOutTime ? (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Check-out</Text>
                <Text style={styles.infoValue}>{shelter.checkOutTime}</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Facilities */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="sparkles-outline" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Facilities & Services</Text>
          </View>
          {shelter.facilities.length > 0 ? (
            <View style={styles.facilitiesGrid}>
              {shelter.facilities.map((id) => (
                <FacilityChip key={id} facilityId={id} />
              ))}
            </View>
          ) : (
            <Text style={styles.mutedNote}>Contact the shelter for available facilities.</Text>
          )}
        </View>

        {/* Rules */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="list-outline" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Rules & Guidelines</Text>
          </View>
          {shelter.rules.length > 0 ? (
            <View style={styles.rulesList}>
              {shelter.rules.map((rule, index) => (
                <View key={`${index}-${rule.slice(0, 12)}`} style={styles.ruleRow}>
                  <Ionicons
                    name="checkmark-circle"
                    size={18}
                    color={COLORS.primary}
                    style={styles.ruleIcon}
                  />
                  <Text style={styles.ruleText}>{rule}</Text>
                </View>
              ))}
            </View>
          ) : (
            <Text style={styles.mutedNote}>
              Please ask staff at check-in for current house guidelines.
            </Text>
          )}
        </View>

        {/* Contact Info */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="call-outline" size={20} color={COLORS.primary} />
            <Text style={styles.sectionTitle}>Contact Numbers</Text>
          </View>

          <Pressable
            style={styles.contactRow}
            onPress={() => callPhoneNumber(shelter.phone, shelter.name)}
          >
            <View style={styles.contactIcon}>
              <Ionicons name="call" size={18} color={COLORS.primary} />
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactLabel}>Main Phone</Text>
              <Text style={styles.contactValue}>{shelter.phone}</Text>
            </View>
            <Text style={styles.contactAction}>Call</Text>
          </Pressable>

          {shelter.backupPhone ? (
            <Pressable
              style={styles.contactRow}
              onPress={() => callPhoneNumber(shelter.backupPhone!, `${shelter.name} (Backup)`)}
            >
              <View style={styles.contactIcon}>
                <Ionicons name="call-outline" size={18} color={COLORS.primary} />
              </View>
              <View style={styles.contactInfo}>
                <Text style={styles.contactLabel}>Backup Phone</Text>
                <Text style={styles.contactValue}>{shelter.backupPhone}</Text>
              </View>
              <Text style={styles.contactAction}>Call</Text>
            </Pressable>
          ) : null}

          {shelter.contactName ? (
            <View style={styles.contactStaticRow}>
              <Ionicons name="person-outline" size={18} color={COLORS.textSecondary} />
              <Text style={styles.contactStaticText}>Coordinator: {shelter.contactName}</Text>
            </View>
          ) : null}

          {shelter.email ? (
            <View style={styles.contactStaticRow}>
              <Ionicons name="mail-outline" size={18} color={COLORS.textSecondary} />
              <Text style={styles.contactStaticText}>{shelter.email}</Text>
            </View>
          ) : null}

          {shelter.website ? (
            <Pressable
              style={styles.contactStaticRow}
              onPress={() => openWebsite(shelter.website!)}
            >
              <Ionicons name="globe-outline" size={18} color={COLORS.primary} />
              <Text style={[styles.contactStaticText, styles.linkText]}>
                {shelter.website}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <BookingModal
        visible={bookingVisible}
        shelter={shelter}
        onClose={() => setBookingVisible(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
    gap: SPACING.md,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: SPACING.sm + 2,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.text,
    lineHeight: 29,
  },
  neighborhood: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  description: {
    fontSize: 15,
    color: COLORS.textSecondary,
    lineHeight: 22,
    marginTop: SPACING.sm + 2,
    marginBottom: SPACING.lg,
  },
  updatedMeta: {
    fontSize: 12.5,
    color: COLORS.textMuted,
    marginTop: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  ctaRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  ctaPrimary: {
    flex: 1.3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
  },
  ctaPrimaryText: {
    color: COLORS.textInverse,
    fontSize: 15.5,
    fontWeight: '700',
  },
  ctaSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.md,
  },
  ctaSecondaryText: {
    color: COLORS.primary,
    fontSize: 15.5,
    fontWeight: '700',
  },
  bookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 52,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.available,
    marginTop: SPACING.sm + 2,
  },
  bookBtnDisabled: {
    backgroundColor: COLORS.textMuted,
  },
  bookBtnText: {
    color: COLORS.textInverse,
    fontSize: 15.5,
    fontWeight: '800',
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: SPACING.sm + 2,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceMuted,
  },
  shareBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  pressed: {
    opacity: 0.85,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  addressText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  mapPreviewWrap: {
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    height: 170,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  mapPreview: {
    width: '100%',
    height: '100%',
  },
  mapOverlayHint: {
    position: 'absolute',
    right: SPACING.sm,
    bottom: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 118, 110, 0.92)',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  mapOverlayHintText: {
    color: COLORS.textInverse,
    fontSize: 12,
    fontWeight: '700',
  },
  webMapFallback: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primarySoft,
    padding: SPACING.lg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    marginBottom: SPACING.md,
  },
  webMapFallbackText: {
    color: COLORS.primaryDark,
    fontWeight: '700',
    fontSize: 14.5,
  },
  infoList: {
    gap: SPACING.sm,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textMuted,
    minWidth: 82,
  },
  infoValue: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
    textAlign: 'right',
  },
  facilitiesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  rulesList: {
    gap: SPACING.sm + 2,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  ruleIcon: {
    marginTop: 2,
  },
  ruleText: {
    flex: 1,
    fontSize: 14.5,
    color: COLORS.textSecondary,
    lineHeight: 21,
  },
  mutedNote: {
    fontSize: 14,
    color: COLORS.textMuted,
    fontStyle: 'italic',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.sm,
  },
  contactIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactInfo: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  contactValue: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  contactAction: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
    paddingHorizontal: SPACING.sm,
  },
  contactStaticRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingVertical: 7,
  },
  contactStaticText: {
    fontSize: 14.5,
    color: COLORS.textSecondary,
    fontWeight: '500',
    flex: 1,
  },
  linkText: {
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
});
