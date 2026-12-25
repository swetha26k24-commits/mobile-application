import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBanner } from '../components/StatusBanner';
import { PRIMARY_EMERGENCY_NUMBER, SHELTER_HELPLINE_NUMBER } from '../constants/emergency';
import { COLORS, RADIUS, SHADOWS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useShelters } from '../context/SheltersContext';
import { subscribeToBookings } from '../services/bookingService';
import type { BedBooking, ProfileStackParamList } from '../types/shelter';
import { callPhoneNumber } from '../utils/geo';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<ProfileStackParamList>>();
  const { user, isSupabaseLive, updateProfile, signOut } = useAuth();
  const { totalFreeBeds, openShelterCount } = useShelters();

  const [bookings, setBookings] = useState<BedBooking[]>([]);
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [nativePlace, setNativePlace] = useState(user?.nativePlace ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  useEffect(() => {
    const unsubscribe = subscribeToBookings((items) => setBookings(items));
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!editing && user) {
      setDisplayName(user.displayName);
      setPhone(user.phone ?? '');
      setNativePlace(user.nativePlace ?? '');
    }
  }, [editing, user]);

  const activeBookings = bookings.filter((b) => b.status === 'confirmed').length;
  const totalHistory = bookings.length;

  const handleSaveProfile = async () => {
    setFeedback(null);
    setIsSaving(true);
    try {
      await updateProfile({ displayName, phone, nativePlace });
      setEditing(false);
      setFeedback({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save profile.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out of Shelter Finder? Your saved history stays safely on this device.',
      [
        { text: 'Stay Logged In', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => {
            void signOut();
          },
        },
      ]
    );
  };

  if (!user) return null;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* User Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(user.displayName)}</Text>
          </View>
          <View style={styles.heroInfo}>
            <Text style={styles.heroName}>{user.displayName}</Text>
            <Text style={styles.heroEmail} numberOfLines={1}>
              {user.email}
            </Text>
            <View style={styles.roleRow}>
              <View style={styles.roleBadge}>
                <Ionicons
                  name={user.role === 'admin' ? 'shield-checkmark' : 'person'}
                  size={12}
                  color={COLORS.primaryDark}
                />
                <Text style={styles.roleText}>
                  {user.role === 'admin' ? 'Shelter Admin' : 'Member'}
                </Text>
              </View>
              <View style={styles.modeBadge}>
                <Text style={styles.modeText}>
                  {isSupabaseLive ? 'Cloud Live' : 'SQLite Offline'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{activeBookings}</Text>
            <Text style={styles.statLabel}>Active Beds</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNum}>{totalHistory}</Text>
            <Text style={styles.statLabel}>Saved History</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNum, { color: COLORS.available }]}>{totalFreeBeds}</Text>
            <Text style={styles.statLabel}>Open Nearby</Text>
          </View>
        </View>

        {feedback ? (
          <StatusBanner variant={feedback.type} message={feedback.text} />
        ) : null}

        {/* Account Details / Edit Form */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Profile Details</Text>
            {!editing ? (
              <Pressable
                style={styles.editChip}
                onPress={() => {
                  setFeedback(null);
                  setEditing(true);
                }}
              >
                <Ionicons name="create-outline" size={15} color={COLORS.primary} />
                <Text style={styles.editChipText}>Edit</Text>
              </Pressable>
            ) : null}
          </View>

          {editing ? (
            <View style={styles.formWrap}>
              <Text style={styles.label}>Full Name *</Text>
              <TextInput
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Your full name"
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
                editable={!isSaving}
              />

              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                placeholder="+91 98765 43210"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="phone-pad"
                style={styles.input}
                editable={!isSaving}
              />

              <Text style={styles.label}>Native Place / City</Text>
              <TextInput
                value={nativePlace}
                onChangeText={setNativePlace}
                placeholder="e.g. Madurai, Tamil Nadu"
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
                editable={!isSaving}
              />

              <View style={styles.formActions}>
                <Pressable
                  style={styles.cancelBtn}
                  onPress={() => setEditing(false)}
                  disabled={isSaving}
                >
                  <Text style={styles.cancelBtnText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.saveBtn, isSaving && styles.btnDisabled]}
                  onPress={handleSaveProfile}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <ActivityIndicator size="small" color={COLORS.textInverse} />
                  ) : (
                    <Text style={styles.saveBtnText}>Save Changes</Text>
                  )}
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.infoList}>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Name</Text>
                <Text style={styles.infoValue}>{user.displayName}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={styles.infoValue}>{user.email}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Phone</Text>
                <Text style={styles.infoValue}>{user.phone || 'Not added'}</Text>
              </View>
              <View style={[styles.infoRow, styles.infoRowLast]}>
                <Text style={styles.infoLabel}>Native Place</Text>
                <Text style={styles.infoValue}>{user.nativePlace || 'Not added'}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Admin Dashboard Entry */}
        {user.role === 'admin' ? (
          <Pressable
            style={({ pressed }) => [styles.actionRowCard, pressed && styles.pressed]}
            onPress={() => navigation.navigate('AdminDashboard')}
          >
            <View style={[styles.rowIcon, { backgroundColor: COLORS.primaryLight }]}>
              <Ionicons name="shield-checkmark" size={20} color={COLORS.primary} />
            </View>
            <View style={styles.rowTextWrap}>
              <Text style={styles.rowTitle}>Manage Shelters (Admin Dashboard)</Text>
              <Text style={styles.rowSub}>
                Update live bed counts, add or edit shelters ({openShelterCount} open now)
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
          </Pressable>
        ) : null}

        {/* Quick Help Shortcuts */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Quick Emergency Help</Text>
          <View style={styles.helpBtns}>
            <Pressable
              style={styles.helpBtnDanger}
              onPress={() => callPhoneNumber(PRIMARY_EMERGENCY_NUMBER, 'Emergency')}
            >
              <Ionicons name="call" size={16} color={COLORS.textInverse} />
              <Text style={styles.helpBtnDangerText}>Call {PRIMARY_EMERGENCY_NUMBER}</Text>
            </Pressable>
            <Pressable
              style={styles.helpBtnTeal}
              onPress={() => callPhoneNumber(SHELTER_HELPLINE_NUMBER, 'Shelter Helpline')}
            >
              <Ionicons name="home-outline" size={16} color={COLORS.primary} />
              <Text style={styles.helpBtnTealText}>Helpline {SHELTER_HELPLINE_NUMBER}</Text>
            </Pressable>
          </View>
        </View>

        {/* App Info */}
        <View style={styles.appMetaCard}>
          <Text style={styles.appMetaText}>Shelter Finder v2.1.0</Text>
          <Text style={styles.appMetaSub}>
            {isSupabaseLive
              ? 'Connected to Supabase PostgreSQL + FastAPI'
              : 'Running cleanly in local demo & SQLite offline mode'}
          </Text>
        </View>

        {/* Log Out */}
        <Pressable
          style={({ pressed }) => [styles.logoutBtn, pressed && styles.pressed]}
          onPress={handleLogout}
          accessibilityRole="button"
          accessibilityLabel="Log out"
        >
          <Ionicons name="log-out-outline" size={20} color={COLORS.full} />
          <Text style={styles.logoutText}>Log Out</Text>
        </Pressable>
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    ...SHADOWS.card,
  },
  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primary,
  },
  heroInfo: {
    flex: 1,
    gap: 3,
  },
  heroName: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textInverse,
  },
  heroEmail: {
    fontSize: 13.5,
    color: COLORS.primaryLight,
    fontWeight: '500',
  },
  roleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 5,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  roleText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  modeBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  modeText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.textInverse,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  statNum: {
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
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: SPACING.md,
    ...SHADOWS.card,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: COLORS.text,
  },
  editChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
  },
  editChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  infoList: {
    gap: 2,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    gap: SPACING.md,
  },
  infoRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  infoLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  infoValue: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'right',
  },
  formWrap: {
    gap: SPACING.xs + 2,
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
    minHeight: 46,
    fontSize: 15,
    color: COLORS.text,
  },
  formActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  saveBtn: {
    flex: 1.5,
    minHeight: 44,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textInverse,
  },
  btnDisabled: {
    opacity: 0.65,
  },
  actionRowCard: {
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
  rowIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextWrap: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  rowSub: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  helpBtns: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  helpBtnDanger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.emergency,
  },
  helpBtnDangerText: {
    color: COLORS.textInverse,
    fontSize: 14,
    fontWeight: '800',
  },
  helpBtnTeal: {
    flex: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
  },
  helpBtnTealText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '800',
  },
  appMetaCard: {
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    gap: 2,
  },
  appMetaText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textMuted,
  },
  appMetaSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.fullBg,
    borderWidth: 1,
    borderColor: COLORS.fullBorder,
  },
  logoutText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.full,
  },
  pressed: {
    opacity: 0.85,
  },
});
