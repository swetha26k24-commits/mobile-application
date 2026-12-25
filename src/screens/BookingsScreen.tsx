import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmptyState } from '../components/EmptyState';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../constants/theme';
import { useShelters } from '../context/SheltersContext';
import {
  cancelBedBooking,
  clearCancelledBookings,
  deleteBookingFromHistory,
  subscribeToBookings,
} from '../services/bookingService';
import type { BedBooking } from '../types/shelter';
import { callPhoneNumber, openGpsNavigation } from '../utils/geo';

type HistoryFilter = 'all' | 'confirmed' | 'cancelled';

export function BookingsScreen() {
  const { getShelterById } = useShelters();
  const [bookings, setBookings] = useState<BedBooking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filter, setFilter] = useState<HistoryFilter>('all');

  useEffect(() => {
    const unsubscribe = subscribeToBookings(
      (items) => {
        setBookings(items);
        setIsLoading(false);
      },
      () => setIsLoading(false)
    );
    return unsubscribe;
  }, []);

  const cancelledCount = useMemo(
    () => bookings.filter((b) => b.status === 'cancelled').length,
    [bookings]
  );

  const visibleBookings = useMemo(() => {
    if (filter === 'all') return bookings;
    if (filter === 'confirmed') {
      return bookings.filter((b) => b.status === 'confirmed' || b.status === 'checked_in');
    }
    return bookings.filter((b) => b.status === 'cancelled');
  }, [bookings, filter]);

  const handleCancel = (booking: BedBooking) => {
    Alert.alert(
      'Cancel Booking',
      `Cancel bed reservation ${booking.referenceCode} for ${booking.guestName}? The bed will be freed for someone else.`,
      [
        { text: 'Keep Bed', style: 'cancel' },
        {
          text: 'Cancel Booking',
          style: 'destructive',
          onPress: async () => {
            setBusyId(booking.id);
            try {
              await cancelBedBooking(booking);
            } catch (err) {
              Alert.alert(
                'Error',
                err instanceof Error ? err.message : 'Unable to cancel booking.'
              );
            } finally {
              setBusyId(null);
            }
          },
        },
      ]
    );
  };

  const handleDeleteRecord = (booking: BedBooking) => {
    Alert.alert(
      'Remove from History',
      `Delete cancelled record ${booking.referenceCode} from your saved history?`,
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            void deleteBookingFromHistory(booking.id);
          },
        },
      ]
    );
  };

  const handleClearCancelled = () => {
    Alert.alert(
      'Clear Cancelled History',
      `Remove all ${cancelledCount} cancelled booking record(s) from saved history?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () => {
            void clearCancelledBookings();
          },
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </SafeAreaView>
    );
  }

  const renderHeader = () =>
    bookings.length > 0 ? (
      <View style={styles.filterHeader}>
        <View style={styles.pillsRow}>
          {(
            [
              { id: 'all', label: `All (${bookings.length})` },
              {
                id: 'confirmed',
                label: `Active (${bookings.length - cancelledCount})`,
              },
              { id: 'cancelled', label: `Cancelled (${cancelledCount})` },
            ] as const
          ).map((item) => {
            const active = filter === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => setFilter(item.id)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {cancelledCount > 0 ? (
          <Pressable style={styles.clearBtn} onPress={handleClearCancelled}>
            <Ionicons name="trash-outline" size={14} color={COLORS.full} />
            <Text style={styles.clearBtnText}>Clear Cancelled</Text>
          </Pressable>
        ) : null}
      </View>
    ) : null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={visibleBookings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <EmptyState
            icon="time-outline"
            title={filter === 'all' ? 'No saved history yet' : 'No matching records'}
            description={
              filter === 'all'
                ? "Open any shelter with available beds and tap 'Book a Free Bed Now' to save your reservation pass here."
                : 'Try switching the filter above to see your other saved bookings.'
            }
            actionLabel={filter !== 'all' ? 'Show All' : undefined}
            onAction={filter !== 'all' ? () => setFilter('all') : undefined}
          />
        }
        renderItem={({ item }) => {
          const liveShelter = getShelterById(item.shelterId);
          const statusStyle =
            item.status === 'confirmed'
              ? { bg: COLORS.availableBg, fg: COLORS.available, label: 'Confirmed' }
              : item.status === 'checked_in'
                ? { bg: COLORS.infoBg, fg: COLORS.info, label: 'Checked In' }
                : { bg: COLORS.fullBg, fg: COLORS.full, label: 'Cancelled' };

          return (
            <View style={styles.card}>
              <View style={styles.topRow}>
                <Text style={styles.ref}>{item.referenceCode}</Text>
                <View style={[styles.badge, { backgroundColor: statusStyle.bg }]}>
                  <Text style={[styles.badgeText, { color: statusStyle.fg }]}>
                    {statusStyle.label}
                  </Text>
                </View>
              </View>

              <Text style={styles.shelterName}>{item.shelterName}</Text>
              <Text style={styles.address}>{item.shelterAddress}</Text>

              <View style={styles.guestGrid}>
                <Text style={styles.guestText}>
                  <Text style={styles.guestLabel}>Name: </Text>
                  {item.guestName}
                </Text>
                <Text style={styles.guestText}>
                  <Text style={styles.guestLabel}>Age: </Text>
                  {item.age}
                </Text>
                <Text style={styles.guestText}>
                  <Text style={styles.guestLabel}>Gender: </Text>
                  {item.gender}
                </Text>
                <Text style={styles.guestText}>
                  <Text style={styles.guestLabel}>Native: </Text>
                  {item.nativePlace}
                </Text>
              </View>

              {liveShelter ? (
                <View style={styles.liveBox}>
                  <Ionicons name="bed-outline" size={16} color={COLORS.primary} />
                  <Text style={styles.liveText}>
                    Live availability now: {liveShelter.availableBeds} / {liveShelter.totalBeds} beds free
                  </Text>
                </View>
              ) : null}

              <View style={styles.actionsRow}>
                <Pressable
                  style={styles.callBtn}
                  onPress={() => callPhoneNumber(item.shelterPhone, item.shelterName)}
                >
                  <Ionicons name="call-outline" size={16} color={COLORS.primary} />
                  <Text style={styles.callText}>Call</Text>
                </Pressable>
                {liveShelter ? (
                  <Pressable
                    style={styles.navBtn}
                    onPress={() =>
                      openGpsNavigation(
                        liveShelter.location,
                        liveShelter.name,
                        liveShelter.address
                      )
                    }
                  >
                    <Ionicons name="navigate" size={16} color={COLORS.textInverse} />
                    <Text style={styles.navText}>Directions</Text>
                  </Pressable>
                ) : null}
                {item.status === 'confirmed' ? (
                  <Pressable
                    style={styles.cancelBtn}
                    disabled={busyId === item.id}
                    onPress={() => handleCancel(item)}
                  >
                    <Text style={styles.cancelText}>
                      {busyId === item.id ? '...' : 'Cancel'}
                    </Text>
                  </Pressable>
                ) : item.status === 'cancelled' ? (
                  <Pressable
                    style={styles.cancelBtn}
                    onPress={() => handleDeleteRecord(item)}
                  >
                    <Ionicons name="trash-outline" size={16} color={COLORS.full} />
                  </Pressable>
                ) : null}
              </View>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  listContent: {
    padding: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: SPACING.xxxl,
  },
  filterHeader: {
    gap: SPACING.sm,
    marginBottom: 2,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  filterPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm - 1,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterTextActive: {
    color: COLORS.textInverse,
  },
  clearBtn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.fullBg,
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.full,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: SPACING.sm,
    ...SHADOWS.card,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  ref: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.primary,
  },
  badge: {
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  shelterName: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  address: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  guestGrid: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: 4,
  },
  guestText: {
    fontSize: 13.5,
    color: COLORS.text,
    fontWeight: '600',
  },
  guestLabel: {
    color: COLORS.textMuted,
    fontWeight: '700',
  },
  liveBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
  },
  liveText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    paddingTop: SPACING.xs,
  },
  callBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 42,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
  },
  callText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  navBtn: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    minHeight: 42,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
  },
  navText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textInverse,
  },
  cancelBtn: {
    paddingHorizontal: SPACING.md,
    minHeight: 42,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.fullBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.full,
  },
});
