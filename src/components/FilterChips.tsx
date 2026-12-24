import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import type { ShelterFilter } from '../types/shelter';

export interface FilterOption {
  id: ShelterFilter;
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
}

export const SHELTER_FILTERS: FilterOption[] = [
  { id: 'all', label: 'All', icon: 'apps-outline' },
  { id: 'open', label: 'Beds Open', icon: 'checkmark-circle-outline' },
  { id: '24h', label: '24/7', icon: 'time-outline' },
  { id: 'family', label: 'Families', icon: 'home-outline' },
  { id: 'women', label: 'Women', icon: 'woman-outline' },
  { id: 'men', label: 'Men', icon: 'man-outline' },
  { id: 'youth', label: 'Youth', icon: 'sparkles-outline' },
  { id: 'meals', label: 'Meals', icon: 'restaurant-outline' },
  { id: 'medical', label: 'Medical', icon: 'medkit-outline' },
];

interface FilterChipsProps {
  selected: ShelterFilter;
  onSelect: (filter: ShelterFilter) => void;
}

export function FilterChips({ selected, onSelect }: FilterChipsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {SHELTER_FILTERS.map((item) => {
        const isActive = selected === item.id;
        return (
          <Pressable
            key={item.id}
            onPress={() => onSelect(item.id)}
            style={({ pressed }) => [
              styles.chip,
              isActive ? styles.chipActive : styles.chipInactive,
              pressed ? styles.pressed : null,
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected: isActive }}
          >
            <Ionicons
              name={item.icon}
              size={15}
              color={isActive ? COLORS.textInverse : COLORS.textSecondary}
            />
            <Text style={[styles.label, isActive ? styles.labelActive : styles.labelInactive]}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.sm + 1,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipInactive: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
  },
  label: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  labelActive: {
    color: COLORS.textInverse,
  },
  labelInactive: {
    color: COLORS.textSecondary,
  },
  pressed: {
    opacity: 0.82,
  },
});
