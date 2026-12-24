import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { FACILITY_MAP } from '../constants/facilities';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import type { FacilityId } from '../types/shelter';

interface FacilityChipProps {
  facilityId: FacilityId;
  compact?: boolean;
}

export function FacilityChip({ facilityId, compact = false }: FacilityChipProps) {
  const meta = FACILITY_MAP[facilityId];
  if (!meta) return null;

  return (
    <View style={[styles.chip, compact ? styles.chipCompact : styles.chipFull]}>
      <Ionicons
        name={meta.icon}
        size={compact ? 13 : 16}
        color={COLORS.primary}
      />
      <Text style={[styles.label, compact ? styles.labelCompact : styles.labelFull]}>
        {compact ? meta.shortLabel : meta.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.borderLight,
    borderWidth: 1,
    borderRadius: RADIUS.sm,
  },
  chipCompact: {
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
  },
  chipFull: {
    gap: 7,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.md,
  },
  label: {
    color: COLORS.primaryDark,
    fontWeight: '600',
  },
  labelCompact: {
    fontSize: 12,
  },
  labelFull: {
    fontSize: 13.5,
  },
});
