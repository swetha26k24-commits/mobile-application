import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

interface StatusBannerProps {
  variant: 'info' | 'warning' | 'error' | 'success';
  message: string;
}

export function StatusBanner({ variant, message }: StatusBannerProps) {
  const stylesByVariant = {
    info: { bg: COLORS.infoBg, fg: COLORS.info, icon: 'information-circle-outline' as const },
    warning: { bg: COLORS.limitedBg, fg: COLORS.limited, icon: 'alert-circle-outline' as const },
    error: { bg: COLORS.fullBg, fg: COLORS.full, icon: 'warning-outline' as const },
    success: { bg: COLORS.availableBg, fg: COLORS.available, icon: 'checkmark-circle-outline' as const },
  }[variant];

  return (
    <View style={[styles.banner, { backgroundColor: stylesByVariant.bg }]}>
      <Ionicons name={stylesByVariant.icon} size={18} color={stylesByVariant.fg} />
      <Text style={[styles.text, { color: stylesByVariant.fg }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.md,
    marginBottom: SPACING.md,
  },
  text: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
});
