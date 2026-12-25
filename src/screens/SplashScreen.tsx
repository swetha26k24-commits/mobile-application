import React, { useEffect, useRef } from 'react';
import { Animated, Image, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

export function SplashScreen() {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.94)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 420,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 7,
        tension: 65,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, scale]);

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.brandBlock, { opacity, transform: [{ scale }] }]}>
        <View style={styles.logoCard}>
          <Image
            source={require('../../assets/icon.png')}
            style={styles.logo}
            resizeMode="cover"
          />
        </View>
        <Text style={styles.title}>Shelter Finder</Text>
        <Text style={styles.subtitle}>Safe beds, live availability & emergency help</Text>
      </Animated.View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Offline-ready • Tamil Nadu & Worldwide</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xxl,
  },
  brandBlock: {
    alignItems: 'center',
    gap: SPACING.md,
  },
  logoCard: {
    width: 104,
    height: 104,
    borderRadius: RADIUS.xl + 4,
    backgroundColor: COLORS.surface,
    overflow: 'hidden',
    elevation: 10,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.textInverse,
    letterSpacing: 0.3,
    marginTop: SPACING.xs,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.primaryLight,
    textAlign: 'center',
    lineHeight: 22,
  },
  footer: {
    position: 'absolute',
    bottom: 44,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: 'rgba(204, 251, 241, 0.85)',
    letterSpacing: 0.3,
  },
});
