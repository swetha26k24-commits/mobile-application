import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../constants/theme';

interface EmergencyFabProps {
  onPress: () => void;
  bottomOffset?: number;
}

export function EmergencyFab({ onPress, bottomOffset = 18 }: EmergencyFabProps) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.fab,
        { bottom: bottomOffset },
        pressed ? styles.fabPressed : null,
      ]}
      accessibilityRole="button"
      accessibilityLabel="Emergency Help SOS"
      accessibilityHint="Opens emergency numbers, nearest open shelter, and location sharing"
    >
      <Ionicons name="alert-circle" size={22} color={COLORS.textInverse} />
      <Text style={styles.label}>SOS Help</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.emergency,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.pill,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    ...SHADOWS.floating,
  },
  fabPressed: {
    backgroundColor: COLORS.emergencyDark,
    transform: [{ scale: 0.96 }],
  },
  label: {
    color: COLORS.textInverse,
    fontSize: 14.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
