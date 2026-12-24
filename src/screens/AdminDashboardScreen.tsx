import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BedAvailabilityBadge } from '../components/BedAvailabilityBadge';
import { EmptyState } from '../components/EmptyState';
import { SearchBar } from '../components/SearchBar';
import { StatusBanner } from '../components/StatusBanner';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useShelters } from '../context/SheltersContext';
import {
  deleteShelter,
  seedSampleShelters,
  updateShelterBeds,
} from '../services/shelterService';
import type { AdminStackParamList, ShelterWithDistance } from '../types/shelter';
import { formatUpdatedAgo, getBedStatus } from '../utils/time';

export function AdminDashboardScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AdminStackParamList>>();
  const { user, signOut, isSupabaseLive } = useAuth();
  const { shelters } = useShelters();

  const [query, setQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isSeeding, setIsSeeding] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const stats = useMemo(() => {
    let freeBeds = 0;
    let lowCount = 0;
    let fullCount = 0;
    for (const s of shelters) {
      freeBeds += Math.max(0, s.availableBeds);
      const { status } = getBedStatus(s.availableBeds, s.totalBeds);
      if (status === 'limited') lowCount += 1;
      if (status === 'full') fullCount += 1;
    }
    return {
      total: shelters.length,
      freeBeds,
      lowCount,
      fullCount,
    };
  }, [shelters]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [...shelters].sort((a, b) => a.name.localeCompare(b.name));
    if (!q) return list;
    return list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q) ||
        s.neighborhood.toLowerCase().includes(q)
    );
  }, [query, shelters]);

  const showTempFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handleAdjustBeds = async (shelter: ShelterWithDistance, nextBeds: number) => {
    const clamped = Math.max(0, Math.min(shelter.totalBeds, nextBeds));
    if (clamped === shelter.availableBeds) return;
    setBusyId(shelter.id);
    try {
      await updateShelterBeds(
        shelter.id,
        clamped,
        shelter.totalBeds,
        user?.displayName || user?.email || 'Admin'
      );
      showTempFeedback(`Updated ${shelter.name}: ${clamped} beds free`);
    } catch (err) {
      Alert.alert(
        'Update Failed',
        err instanceof Error ? err.message : 'Could not update bed availability.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = (shelter: ShelterWithDistance) => {
    Alert.alert(
      'Delete Shelter',
      `Are you sure you want to permanently remove "${shelter.name}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setBusyId(shelter.id);
            try {
              await deleteShelter(shelter.id);
              showTempFeedback(`Deleted ${shelter.name}`);
            } catch (err) {
              Alert.alert(
                'Delete Failed',
                err instanceof Error ? err.message : 'Could not delete shelter.'
              );
            } finally {
              setBusyId(null);
            }
          },
        },
      ]
    );
  };

  const handleSeedOrReset = () => {
    const actionLabel = isSupabaseLive ? 'Seed Sample Shelters' : 'Reset Local Data';
    const message = isSupabaseLive
      ? 'This will seed sample Tamil Nadu & India shelters into Supabase PostgreSQL via FastAPI.'
      : 'This will restore the default sample shelters in local SQLite offline storage.';

    Alert.alert(actionLabel, message, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: isSupabaseLive ? 'Seed Now' : 'Reset',
        onPress: async () => {
          setIsSeeding(true);
          try {
            await seedSampleShelters(user?.displayName || 'Admin');
            showTempFeedback(
              isSupabaseLive
                ? 'Sample shelters synced to Supabase PostgreSQL!'
                : 'Local SQLite shelters restored!'
            );
          } catch (err) {
            Alert.alert(
              'Action Failed',
              err instanceof Error ? err.message : 'Could not seed sample shelters.'
            );
          } finally {
            setIsSeeding(false);
          }
        },
      },
    ]);
  };

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Do you want to sign out of the Admin Dashboard?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  const renderHeader = () => (
    <View style={styles.headerWrap}>
      {/* Staff account bar */}
      <View style={styles.accountCard}>
        <View style={styles.accountInfo}>
          <Text style={styles.welcomeLabel}>Signed in as</Text>
          <Text style={styles.accountEmail} numberOfLines={1}>
            {user?.email}
          </Text>
          <Text
            style={[
              styles.syncLabel,
              { color: isSupabaseLive ? COLORS.available : COLORS.limited },
            ]}
          >
            {isSupabaseLive
              ? '● FastAPI + Supabase PostgreSQL Sync'
              : '● Offline Mode (SQLite Cache)'}
          </Text>
        </View>
        <Pressable style={styles.signOutBtn} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={18} color={COLORS.textSecondary} />
          <Text style={styles.signOutText}>Exit</Text>
        </Pressable>
      </View>

      {/* KPI Summary Grid */}
      <View style={styles.statsGrid}>
        <View style={styles.statBox}>
          <Text style={styles.statValue}>{stats.total}</Text>
          <Text style={styles.statLabel}>Shelters</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statValue, { color: COLORS.available }]}>
            {stats.freeBeds}
          </Text>
          <Text style={styles.statLabel}>Free Beds</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statValue, { color: COLORS.limited }]}>
            {stats.lowCount}
          </Text>
          <Text style={styles.statLabel}>Low Beds</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statValue, { color: COLORS.full }]}>
            {stats.fullCount}
          </Text>
          <Text style={styles.statLabel}>Full</Text>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.actionsBar}>
        <Pressable
          style={styles.addBtn}
          onPress={() => navigation.navigate('AdminShelterForm')}
        >
          <Ionicons name="add-circle" size={19} color={COLORS.textInverse} />
          <Text style={styles.addBtnText}>Add New Shelter</Text>
        </Pressable>

        <Pressable
          style={styles.seedBtn}
          onPress={handleSeedOrReset}
          disabled={isSeeding}
        >
          {isSeeding ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <>
              <Ionicons name="refresh-outline" size={18} color={COLORS.primary} />
              <Text style={styles.seedBtnText}>
                {isSupabaseLive ? 'Seed Data' : 'Reset Demo'}
              </Text>
            </>
          )}
        </Pressable>
      </View>

      {feedback ? <StatusBanner variant="success" message={feedback} /> : null}

      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder="Filter shelters to manage..."
      />

      <Text style={styles.sectionNote}>
        Use − / + below to update bed counts instantly. Changes appear immediately on the
        Shelters and Map tabs.
      </Text>
    </View>
  );

  const renderShelterRow = ({ item }: { item: ShelterWithDistance }) => {
    const isBusy = busyId === item.id;
    return (
      <View style={[styles.card, !item.isActive && styles.cardInactive]}>
        <View style={styles.cardTop}>
          <View style={styles.cardTitleWrap}>
            <View style={styles.titleLine}>
              <Text style={styles.cardTitle} numberOfLines={2}>
                {item.name}
              </Text>
              {!item.isActive ? (
                <View style={styles.hiddenPill}>
                  <Text style={styles.hiddenPillText}>Hidden</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.cardAddress} numberOfLines={1}>
              {item.address}
            </Text>
            <Text style={styles.cardMeta}>
              {formatUpdatedAgo(item.updatedAt)}
            </Text>
          </View>
          <BedAvailabilityBadge
            availableBeds={item.availableBeds}
            totalBeds={item.totalBeds}
            size="compact"
          />
        </View>

        {/* Live bed stepper */}
        <View style={styles.bedControlWrap}>
          <View style={styles.stepperRow}>
            <Pressable
              style={[styles.stepBtn, (item.availableBeds <= 0 || isBusy) && styles.stepDisabled]}
              disabled={item.availableBeds <= 0 || isBusy}
              onPress={() => handleAdjustBeds(item, item.availableBeds - 1)}
              accessibilityLabel={`Decrease beds for ${item.name}`}
            >
              <Ionicons name="remove" size={22} color={COLORS.text} />
            </Pressable>

            <View style={styles.bedReadout}>
              {isBusy ? (
                <ActivityIndicator color={COLORS.primary} />
              ) : (
                <>
                  <Text style={styles.bedCountNum}>{item.availableBeds}</Text>
                  <Text style={styles.bedCountTotal}>of {item.totalBeds} beds free</Text>
                </>
              )}
            </View>

            <Pressable
              style={[
                styles.stepBtn,
                styles.stepBtnAdd,
                (item.availableBeds >= item.totalBeds || isBusy) && styles.stepDisabled,
              ]}
              disabled={item.availableBeds >= item.totalBeds || isBusy}
              onPress={() => handleAdjustBeds(item, item.availableBeds + 1)}
              accessibilityLabel={`Increase beds for ${item.name}`}
            >
              <Ionicons name="add" size={22} color={COLORS.textInverse} />
            </Pressable>
          </View>

          <View style={styles.quickPresets}>
            <Pressable
              style={styles.presetChip}
              disabled={isBusy}
              onPress={() => handleAdjustBeds(item, 0)}
            >
              <Text style={styles.presetFullText}>Mark Full</Text>
            </Pressable>
            <Pressable
              style={styles.presetChip}
              disabled={isBusy}
              onPress={() => handleAdjustBeds(item, item.availableBeds + 5)}
            >
              <Text style={styles.presetText}>+5 Beds</Text>
            </Pressable>
            <Pressable
              style={styles.presetChip}
              disabled={isBusy}
              onPress={() => handleAdjustBeds(item, item.totalBeds)}
            >
              <Text style={styles.presetText}>All Open</Text>
            </Pressable>
          </View>
        </View>

        {/* Edit / Delete row */}
        <View style={styles.cardFooter}>
          <Pressable
            style={styles.editBtn}
            onPress={() =>
              navigation.navigate('AdminShelterForm', { shelterId: item.id })
            }
          >
            <Ionicons name="create-outline" size={17} color={COLORS.primary} />
            <Text style={styles.editBtnText}>Edit Details</Text>
          </Pressable>

          <Pressable
            style={styles.deleteBtn}
            onPress={() => handleDelete(item)}
            disabled={isBusy}
          >
            <Ionicons name="trash-outline" size={17} color={COLORS.full} />
            <Text style={styles.deleteBtnText}>Delete</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        renderItem={renderShelterRow}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <EmptyState
            icon="business-outline"
            title="No shelters yet"
            description="Add your first shelter or tap Seed Data above to load sample shelters."
            actionLabel="Add New Shelter"
            onAction={() => navigation.navigate('AdminShelterForm')}
          />
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  listContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl,
  },
  headerWrap: {
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  accountCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  accountInfo: {
    flex: 1,
  },
  welcomeLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  accountEmail: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 1,
  },
  syncLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginTop: 3,
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.md,
  },
  signOutText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  statValue: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  statLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginTop: 2,
  },
  actionsBar: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  addBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    minHeight: 48,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
  },
  addBtnText: {
    color: COLORS.textInverse,
    fontSize: 14.5,
    fontWeight: '800',
  },
  seedBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 48,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
  },
  seedBtnText: {
    color: COLORS.primary,
    fontSize: 13.5,
    fontWeight: '800',
  },
  sectionNote: {
    fontSize: 12.5,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: SPACING.md,
    ...SHADOWS.card,
  },
  cardInactive: {
    opacity: 0.72,
    borderStyle: 'dashed',
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  cardTitleWrap: {
    flex: 1,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  cardTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: COLORS.text,
  },
  hiddenPill: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.pill,
  },
  hiddenPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  cardAddress: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  cardMeta: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  bedControlWrap: {
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm + 2,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  stepBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnAdd: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  stepDisabled: {
    opacity: 0.4,
  },
  bedReadout: {
    flex: 1,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  bedCountNum: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.text,
    lineHeight: 28,
  },
  bedCountTotal: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  quickPresets: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  presetChip: {
    flex: 1,
    paddingVertical: 7,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
  },
  presetText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  presetFullText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.full,
  },
  cardFooter: {
    flexDirection: 'row',
    gap: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    paddingTop: SPACING.sm + 2,
  },
  editBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 42,
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
  },
  editBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  deleteBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 42,
    backgroundColor: COLORS.fullBg,
    borderRadius: RADIUS.md,
  },
  deleteBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.full,
  },
});
