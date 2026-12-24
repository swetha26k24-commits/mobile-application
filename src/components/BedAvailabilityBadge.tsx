import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { getBedStatus } from '../utils/time';

interface BedAvailabilityBadgeProps {
  availableBeds: number;
  totalBeds: number;
  size?: 'compact' | 'default' | 'large';
  showProgressBar?: boolean;
}

export function BedAvailabilityBadge({
  availableBeds,
  totalBeds,
  size = 'default',
  showProgressBar = false,
}: BedAvailabilityBadgeProps) {
  const { status, label, ratio } = getBedStatus(availableBeds, totalBeds);

  const palette =
    status === 'available'
      ? { fg: COLORS.available, bg: COLORS.availableBg, border: COLORS.availableBorder }
      : status === 'limited'
        ? { fg: COLORS.limited, bg: COLORS.limitedBg, border: COLORS.limitedBorder }
        : { fg: COLORS.full, bg: COLORS.fullBg, border: COLORS.fullBorder };

  if (size === 'large') {
    return (
      <View style={[styles.largeWrap, { backgroundColor: palette.bg, borderColor: palette.border }]}>
        <View style={styles.largeRow}>
          <View style={[styles.dot, { backgroundColor: palette.fg }]} />
          <Text style={[styles.largeStatus, { color: palette.fg }]}>{label}</Text>
        </View>
        <Text style={[styles.largeCount, { color: palette.fg }]}>
          {availableBeds}
          <Text style={styles.largeTotal}> / {totalBeds} beds free</Text>
        </Text>
        {showProgressBar ? (
          <View style={styles.progressTrackLarge}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.round(ratio * 100)}%`, backgroundColor: palette.fg },
              ]}
            />
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View style={showProgressBar ? styles.columnWrap : undefined}>
      <View
        style={[
          styles.badge,
          size === 'compact' ? styles.badgeCompact : null,
          { backgroundColor: palette.bg, borderColor: palette.border },
        ]}
      >
        <View style={[styles.dot, { backgroundColor: palette.fg }]} />
        <Text
          style={[
            styles.badgeText,
            size === 'compact' ? styles.badgeTextCompact : null,
            { color: palette.fg },
          ]}
        >
          {availableBeds > 0 ? `${availableBeds} free` : 'Full'}
          {size === 'default' ? ` of ${totalBeds}` : ''}
        </Text>
      </View>
      {showProgressBar ? (
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${Math.round(ratio * 100)}%`, backgroundColor: palette.fg },
            ]}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  columnWrap: {
    alignItems: 'flex-end',
    gap: 5,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  badgeCompact: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    gap: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  badgeTextCompact: {
    fontSize: 12,
  },
  progressTrack: {
    width: 84,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.surfaceMuted,
    overflow: 'hidden',
  },
  progressTrackLarge: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.75)',
    overflow: 'hidden',
    marginTop: SPACING.sm,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  largeWrap: {
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  largeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  largeStatus: {
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  largeCount: {
    fontSize: 30,
    fontWeight: '800',
  },
  largeTotal: {
    fontSize: 16,
    fontWeight: '600',
  },
});
