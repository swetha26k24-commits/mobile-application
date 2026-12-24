import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORY_META, COLORS, RADIUS, SHADOWS, SPACING } from '../constants/theme';
import type { ShelterWithDistance } from '../types/shelter';
import { callPhoneNumber, formatDistance, openGpsNavigation } from '../utils/geo';
import { formatUpdatedAgo } from '../utils/time';
import { BedAvailabilityBadge } from './BedAvailabilityBadge';
import { FacilityChip } from './FacilityChip';

interface ShelterCardProps {
  shelter: ShelterWithDistance;
  onPress: () => void;
}

export function ShelterCard({ shelter, onPress }: ShelterCardProps) {
  const category = CATEGORY_META[shelter.category] ?? CATEGORY_META.all;
  const visibleFacilities = shelter.facilities.slice(0, 4);
  const extraCount = Math.max(0, shelter.facilities.length - visibleFacilities.length);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed ? styles.cardPressed : null]}
      accessibilityRole="button"
      accessibilityLabel={`${shelter.name}, ${shelter.availableBeds} of ${shelter.totalBeds} beds available`}
    >
      {/* Top row: Category + Distance + Bed Badge */}
      <View style={styles.topRow}>
        <View style={styles.metaRow}>
          <View style={[styles.categoryPill, { backgroundColor: category.bgColor }]}>
            <Ionicons name={category.icon} size={12} color={category.color} />
            <Text style={[styles.categoryText, { color: category.color }]}>
              {category.shortLabel}
            </Text>
          </View>
          {shelter.isOpen24Hours ? (
            <View style={styles.open24Pill}>
              <Text style={styles.open24Text}>24/7</Text>
            </View>
          ) : null}
          <View style={styles.distanceWrap}>
            <Ionicons name="location-outline" size={13} color={COLORS.textMuted} />
            <Text style={styles.distanceText}>{formatDistance(shelter.distanceKm)}</Text>
          </View>
        </View>
        <BedAvailabilityBadge
          availableBeds={shelter.availableBeds}
          totalBeds={shelter.totalBeds}
          showProgressBar
        />
      </View>

      {/* Shelter name & address */}
      <Text style={styles.title} numberOfLines={2}>
        {shelter.name}
      </Text>
      <Text style={styles.address} numberOfLines={1}>
        {shelter.address}
      </Text>

      {/* Timings + updated time */}
      <View style={styles.timingRow}>
        <Ionicons name="time-outline" size={15} color={COLORS.textSecondary} />
        <Text style={styles.timingText} numberOfLines={1}>
          {shelter.timings}
        </Text>
      </View>

      {/* Facilities preview */}
      {visibleFacilities.length > 0 ? (
        <View style={styles.facilitiesRow}>
          {visibleFacilities.map((id) => (
            <FacilityChip key={id} facilityId={id} compact />
          ))}
          {extraCount > 0 ? (
            <View style={styles.moreChip}>
              <Text style={styles.moreChipText}>+{extraCount} more</Text>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Updated timestamp */}
      <Text style={styles.updatedText}>{formatUpdatedAgo(shelter.updatedAt)}</Text>

      {/* Action buttons */}
      <View style={styles.actionsRow}>
        <Pressable
          style={({ pressed }) => [styles.actionBtn, styles.callBtn, pressed && styles.btnPressed]}
          onPress={(e) => {
            e.stopPropagation();
            callPhoneNumber(shelter.phone, shelter.name);
          }}
          accessibilityLabel={`Call ${shelter.name}`}
        >
          <Ionicons name="call-outline" size={17} color={COLORS.primary} />
          <Text style={styles.callBtnText}>Call</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.actionBtn, styles.navBtn, pressed && styles.btnPressed]}
          onPress={(e) => {
            e.stopPropagation();
            openGpsNavigation(shelter.location, shelter.name, shelter.address);
          }}
          accessibilityLabel={`Navigate to ${shelter.name}`}
        >
          <Ionicons name="navigate" size={16} color={COLORS.textInverse} />
          <Text style={styles.navBtnText}>Directions</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.detailsBtn, pressed && styles.btnPressed]}
          onPress={onPress}
          accessibilityLabel={`View details for ${shelter.name}`}
        >
          <Text style={styles.detailsBtnText}>Details</Text>
          <Ionicons name="chevron-forward" size={16} color={COLORS.textSecondary} />
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.card,
  },
  cardPressed: {
    opacity: 0.96,
    transform: [{ scale: 0.992 }],
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  categoryText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  open24Pill: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  open24Text: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  distanceWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  distanceText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 3,
    lineHeight: 23,
  },
  address: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  timingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: SPACING.sm + 2,
  },
  timingText: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    fontWeight: '500',
    flex: 1,
  },
  facilitiesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: SPACING.sm,
  },
  moreChip: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  moreChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  updatedText: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginBottom: SPACING.md,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
  },
  callBtn: {
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    flex: 1,
  },
  callBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  navBtn: {
    backgroundColor: COLORS.primary,
    flex: 1.35,
  },
  navBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textInverse,
  },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: SPACING.sm,
  },
  detailsBtnText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  btnPressed: {
    opacity: 0.85,
  },
});
