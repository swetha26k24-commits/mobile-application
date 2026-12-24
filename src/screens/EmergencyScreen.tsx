import React from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  EMERGENCY_CONTACTS,
  EMERGENCY_TIPS,
  PRIMARY_EMERGENCY_NUMBER,
} from '../constants/emergency';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../constants/theme';
import { useShelters } from '../context/SheltersContext';
import {
  callPhoneNumber,
  formatDistance,
  openGpsNavigation,
  shareEmergencyLocation,
} from '../utils/geo';

export function EmergencyScreen() {
  const { nearestOpenShelter, userLocation, locationStatus, refreshLocation } = useShelters();

  const handleShareLocation = async () => {
    const coords = locationStatus === 'granted' ? userLocation : await refreshLocation();
    await shareEmergencyLocation(coords, nearestOpenShelter);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Big Urgent Call Hero */}
        <Pressable
          style={({ pressed }) => [styles.heroCard, pressed && styles.heroPressed]}
          onPress={() => callPhoneNumber(PRIMARY_EMERGENCY_NUMBER, 'Emergency Services')}
          accessibilityRole="button"
          accessibilityLabel={`Call emergency number ${PRIMARY_EMERGENCY_NUMBER}`}
        >
          <View style={styles.sosIconCircle}>
            <Ionicons name="call" size={32} color={COLORS.emergency} />
          </View>
          <Text style={styles.heroTitle}>Need Urgent Help?</Text>
          <Text style={styles.heroSubtitle}>
            Tap here to call {PRIMARY_EMERGENCY_NUMBER} right away for police, fire, or medical emergencies.
          </Text>
          <View style={styles.heroCta}>
            <Ionicons name="call" size={18} color={COLORS.emergency} />
            <Text style={styles.heroCtaText}>Call {PRIMARY_EMERGENCY_NUMBER} Now</Text>
          </View>
        </Pressable>

        {/* Share GPS Location */}
        <Pressable
          style={({ pressed }) => [styles.shareCard, pressed && styles.pressed]}
          onPress={handleShareLocation}
        >
          <View style={styles.shareIconWrap}>
            <Ionicons name="locate" size={24} color={COLORS.primary} />
          </View>
          <View style={styles.shareTextWrap}>
            <Text style={styles.shareTitle}>Share My GPS Location</Text>
            <Text style={styles.shareSubtitle}>
              Send your exact map link via text or WhatsApp to family, a friend, or an outreach worker.
            </Text>
          </View>
          <Ionicons name="share-outline" size={20} color={COLORS.primary} />
        </Pressable>

        {/* Nearest Open Shelter Smart Card */}
        {nearestOpenShelter ? (
          <View style={styles.nearestCard}>
            <View style={styles.nearestBadgeRow}>
              <View style={styles.nearestPill}>
                <Ionicons name="bed" size={13} color={COLORS.available} />
                <Text style={styles.nearestPillText}>Nearest Open Shelter</Text>
              </View>
              <Text style={styles.nearestDist}>
                {formatDistance(nearestOpenShelter.distanceKm)} away
              </Text>
            </View>
            <Text style={styles.nearestTitle}>{nearestOpenShelter.name}</Text>
            <Text style={styles.nearestMeta}>
              {nearestOpenShelter.availableBeds} of {nearestOpenShelter.totalBeds} beds free •{' '}
              {nearestOpenShelter.timings}
            </Text>
            <Text style={styles.nearestAddress}>{nearestOpenShelter.address}</Text>
            <View style={styles.nearestActions}>
              <Pressable
                style={styles.nearestNavBtn}
                onPress={() =>
                  openGpsNavigation(
                    nearestOpenShelter.location,
                    nearestOpenShelter.name,
                    nearestOpenShelter.address
                  )
                }
              >
                <Ionicons name="navigate" size={17} color={COLORS.textInverse} />
                <Text style={styles.nearestNavText}>Go Now (GPS)</Text>
              </Pressable>
              <Pressable
                style={styles.nearestCallBtn}
                onPress={() =>
                  callPhoneNumber(nearestOpenShelter.phone, nearestOpenShelter.name)
                }
              >
                <Ionicons name="call-outline" size={17} color={COLORS.primary} />
                <Text style={styles.nearestCallText}>Call</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {/* Free 24/7 Helplines */}
        <Text style={styles.sectionHeading}>Free 24/7 Helplines</Text>
        <View style={styles.contactsList}>
          {EMERGENCY_CONTACTS.map((contact) => (
            <Pressable
              key={contact.id}
              style={({ pressed }) => [
                styles.contactCard,
                contact.isPrimary && styles.contactCardPrimary,
                pressed && styles.pressed,
              ]}
              onPress={() => callPhoneNumber(contact.phone, contact.title)}
            >
              <View style={[styles.contactIcon, { backgroundColor: contact.bgColor }]}>
                <Ionicons
                  name={contact.icon as React.ComponentProps<typeof Ionicons>['name']}
                  size={22}
                  color={contact.color}
                />
              </View>
              <View style={styles.contactBody}>
                <Text style={styles.contactTitle}>{contact.title}</Text>
                <Text style={styles.contactSub}>{contact.subtitle}</Text>
                <Text style={[styles.contactPhone, { color: contact.color }]}>
                  {contact.phone}
                </Text>
              </View>
              <View style={[styles.callPill, { backgroundColor: contact.bgColor }]}>
                <Ionicons name="call" size={16} color={contact.color} />
              </View>
            </Pressable>
          ))}
        </View>

        {/* Helpful Safety Tips */}
        <View style={styles.tipsCard}>
          <View style={styles.tipsHeader}>
            <Ionicons name="information-circle" size={20} color={COLORS.primary} />
            <Text style={styles.tipsTitle}>Good to Know</Text>
          </View>
          {EMERGENCY_TIPS.map((tip, index) => (
            <View key={index} style={styles.tipRow}>
              <Text style={styles.tipBullet}>•</Text>
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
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
    backgroundColor: COLORS.emergency,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    ...SHADOWS.floating,
  },
  heroPressed: {
    backgroundColor: COLORS.emergencyDark,
  },
  sosIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  heroTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.textInverse,
    marginBottom: 6,
  },
  heroSubtitle: {
    fontSize: 14.5,
    color: '#FEE2E2',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: SPACING.lg,
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.surface,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.pill,
  },
  heroCtaText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.emergency,
  },
  shareCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    ...SHADOWS.card,
  },
  shareIconWrap: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareTextWrap: {
    flex: 1,
  },
  shareTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.text,
  },
  shareSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  nearestCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1.5,
    borderColor: COLORS.availableBorder,
    ...SHADOWS.card,
  },
  nearestBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  nearestPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.availableBg,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  nearestPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.available,
  },
  nearestDist: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  nearestTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  nearestMeta: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.available,
    marginTop: 3,
  },
  nearestAddress: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: SPACING.md,
  },
  nearestActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  nearestNavBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
  },
  nearestNavText: {
    color: COLORS.textInverse,
    fontSize: 14.5,
    fontWeight: '700',
  },
  nearestCallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
  },
  nearestCallText: {
    color: COLORS.primary,
    fontSize: 14.5,
    fontWeight: '700',
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: SPACING.xs,
  },
  contactsList: {
    gap: SPACING.sm + 2,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md + 2,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  contactCardPrimary: {
    borderColor: COLORS.emergencyBorder,
  },
  contactIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactBody: {
    flex: 1,
  },
  contactTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.text,
  },
  contactSub: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  contactPhone: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 4,
  },
  callPill: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipsCard: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    gap: SPACING.sm,
  },
  tipsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  tipsTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  tipBullet: {
    fontSize: 16,
    color: COLORS.primary,
    lineHeight: 20,
    fontWeight: '800',
  },
  tipText: {
    flex: 1,
    fontSize: 13.5,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  pressed: {
    opacity: 0.88,
  },
});
