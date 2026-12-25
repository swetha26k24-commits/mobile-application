import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { createBedBooking } from '../services/bookingService';
import type { BedBooking, GuestGender, ShelterWithDistance } from '../types/shelter';
import { callPhoneNumber, openGpsNavigation } from '../utils/geo';
import { StatusBanner } from './StatusBanner';

const GENDERS: GuestGender[] = ['Male', 'Female', 'Transgender / Other'];

interface BookingModalProps {
  visible: boolean;
  shelter: ShelterWithDistance;
  onClose: () => void;
  onBooked?: (booking: BedBooking) => void;
}

export function BookingModal({
  visible,
  shelter,
  onClose,
  onBooked,
}: BookingModalProps) {
  const { user } = useAuth();
  const [guestName, setGuestName] = useState('');
  const [age, setAge] = useState('');
  const [nativePlace, setNativePlace] = useState('');
  const [gender, setGender] = useState<GuestGender>('Male');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<BedBooking | null>(null);

  useEffect(() => {
    if (visible && user && !confirmation) {
      setGuestName((prev) => prev || user.displayName || '');
      setNativePlace((prev) => prev || user.nativePlace || '');
      setPhone((prev) => prev || user.phone || '');
    }
  }, [visible, user, confirmation]);

  const resetAndClose = () => {
    setError(null);
    if (confirmation) {
      setGuestName('');
      setAge('');
      setNativePlace('');
      setPhone('');
      setConfirmation(null);
    }
    onClose();
  };

  const handleConfirmBooking = async () => {
    setError(null);
    const parsedAge = Number(age.trim());
    if (!guestName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!Number.isFinite(parsedAge) || parsedAge < 1 || parsedAge > 120) {
      setError('Please enter a valid age (1–120).');
      return;
    }
    if (!nativePlace.trim()) {
      setError('Please enter your native place / hometown.');
      return;
    }

    setIsSubmitting(true);
    try {
      const booking = await createBedBooking({
        shelterId: shelter.id,
        guestName,
        age: parsedAge,
        nativePlace,
        gender,
        phone,
      });
      setConfirmation(booking);
      onBooked?.(booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book bed right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSharePass = async (booking: BedBooking) => {
    const text = [
      `✅ Shelter Bed Booking Confirmed`,
      `Ref ID: ${booking.referenceCode}`,
      `Guest: ${booking.guestName} (${booking.age}, ${booking.gender})`,
      `Native Place: ${booking.nativePlace}`,
      `Shelter: ${booking.shelterName}`,
      `Address: ${booking.shelterAddress}`,
      `Phone: ${booking.shelterPhone}`,
      `Beds still available: ${booking.bedsAfterBooking} / ${booking.totalBedsAtBooking}`,
    ].join('\n');
    try {
      await Share.share({ message: text });
    } catch {
      // dismissed
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={resetAndClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>
              {confirmation ? 'Booking Confirmed!' : 'Book a Free Bed'}
            </Text>
            <Pressable onPress={resetAndClose} hitSlop={10} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={COLORS.text} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
            {confirmation ? (
              <View style={styles.resultWrap}>
                <View style={styles.successCircle}>
                  <Ionicons name="checkmark" size={34} color={COLORS.textInverse} />
                </View>

                <Text style={styles.refCode}>Ref: {confirmation.referenceCode}</Text>
                <Text style={styles.successSub}>
                  Your bed is reserved at {confirmation.shelterName}.
                </Text>

                {/* Live Availability Result */}
                <View style={styles.liveResultBox}>
                  <Text style={styles.liveResultLabel}>Available Beds Remaining</Text>
                  <Text style={styles.liveResultValue}>
                    {confirmation.bedsAfterBooking} / {confirmation.totalBedsAtBooking} beds free
                  </Text>
                </View>

                {/* Guest Details Summary */}
                <View style={styles.summaryCard}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.sumLabel}>Name</Text>
                    <Text style={styles.sumValue}>{confirmation.guestName}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.sumLabel}>Age</Text>
                    <Text style={styles.sumValue}>{confirmation.age} years</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.sumLabel}>Gender</Text>
                    <Text style={styles.sumValue}>{confirmation.gender}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.sumLabel}>Native Place</Text>
                    <Text style={styles.sumValue}>{confirmation.nativePlace}</Text>
                  </View>
                  {confirmation.phone ? (
                    <View style={styles.summaryRow}>
                      <Text style={styles.sumLabel}>Phone</Text>
                      <Text style={styles.sumValue}>{confirmation.phone}</Text>
                    </View>
                  ) : null}
                </View>

                <View style={styles.resultActions}>
                  <Pressable
                    style={styles.primaryBtn}
                    onPress={() =>
                      openGpsNavigation(shelter.location, shelter.name, shelter.address)
                    }
                  >
                    <Ionicons name="navigate" size={18} color={COLORS.textInverse} />
                    <Text style={styles.primaryBtnText}>GPS Directions</Text>
                  </Pressable>
                  <Pressable
                    style={styles.secondaryBtn}
                    onPress={() => callPhoneNumber(shelter.phone, shelter.name)}
                  >
                    <Ionicons name="call" size={18} color={COLORS.primary} />
                    <Text style={styles.secondaryBtnText}>Call</Text>
                  </Pressable>
                </View>

                <Pressable
                  style={styles.shareBtn}
                  onPress={() => handleSharePass(confirmation)}
                >
                  <Ionicons name="share-social-outline" size={17} color={COLORS.textSecondary} />
                  <Text style={styles.shareBtnText}>Share / Save Booking Pass</Text>
                </Pressable>

                <Pressable style={styles.doneBtn} onPress={resetAndClose}>
                  <Text style={styles.doneBtnText}>Done — View in Saved History</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.formWrap}>
                <View style={styles.shelterBanner}>
                  <Text style={styles.shelterBannerName}>{shelter.name}</Text>
                  <Text style={styles.shelterBannerMeta}>
                    {shelter.availableBeds} / {shelter.totalBeds} beds available right now
                  </Text>
                </View>

                {error ? <StatusBanner variant="error" message={error} /> : null}

                <Text style={styles.label}>Full Name *</Text>
                <TextInput
                  value={guestName}
                  onChangeText={setGuestName}
                  placeholder="Enter your name"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />

                <Text style={styles.label}>Age *</Text>
                <TextInput
                  value={age}
                  onChangeText={setAge}
                  placeholder="e.g. 28"
                  keyboardType="number-pad"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />

                <Text style={styles.label}>Native Place / Hometown *</Text>
                <TextInput
                  value={nativePlace}
                  onChangeText={setNativePlace}
                  placeholder="e.g. Madurai, Tamil Nadu"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />

                <Text style={styles.label}>Gender *</Text>
                <View style={styles.genderRow}>
                  {GENDERS.map((g) => {
                    const active = gender === g;
                    return (
                      <Pressable
                        key={g}
                        onPress={() => setGender(g)}
                        style={[styles.genderChip, active && styles.genderChipActive]}
                      >
                        <Text style={[styles.genderText, active && styles.genderTextActive]}>
                          {g}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.label}>Phone Number (Optional)</Text>
                <TextInput
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="Optional contact number"
                  keyboardType="phone-pad"
                  placeholderTextColor={COLORS.textMuted}
                  style={styles.input}
                />

                <Pressable
                  style={[styles.submitBtn, isSubmitting && styles.btnDisabled]}
                  onPress={handleConfirmBooking}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color={COLORS.textInverse} />
                  ) : (
                    <>
                      <Ionicons name="bed" size={19} color={COLORS.textInverse} />
                      <Text style={styles.primaryBtnText}>Confirm Bed Booking</Text>
                    </>
                  )}
                </Pressable>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: '92%',
    ...SHADOWS.floating,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md + 2,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  formWrap: {
    gap: SPACING.sm,
  },
  shelterBanner: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    marginBottom: SPACING.xs,
  },
  shelterBannerName: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.text,
  },
  shelterBannerMeta: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.available,
    marginTop: 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 3,
    fontSize: 15,
    color: COLORS.text,
    minHeight: 48,
  },
  genderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  genderChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 1,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  genderChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  genderText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  genderTextActive: {
    color: COLORS.textInverse,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 52,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    marginTop: SPACING.lg,
  },
  btnDisabled: {
    opacity: 0.65,
  },
  resultWrap: {
    alignItems: 'center',
    gap: SPACING.md,
  },
  successCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.available,
    alignItems: 'center',
    justifyContent: 'center',
  },
  refCode: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  successSub: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  liveResultBox: {
    width: '100%',
    backgroundColor: COLORS.availableBg,
    borderColor: COLORS.availableBorder,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
  },
  liveResultLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.available,
    textTransform: 'uppercase',
  },
  liveResultValue: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.available,
    marginTop: 2,
  },
  summaryCard: {
    width: '100%',
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: SPACING.xs + 2,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.md,
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  sumLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  sumValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },
  resultActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    width: '100%',
  },
  primaryBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  primaryBtnText: {
    color: COLORS.textInverse,
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 48,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  secondaryBtnText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '700',
  },
  shareBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceMuted,
  },
  shareBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  doneBtn: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: SPACING.md,
  },
  doneBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primary,
  },
});
