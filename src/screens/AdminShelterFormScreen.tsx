import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  useNavigation,
  useRoute,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBanner } from '../components/StatusBanner';
import { FACILITIES } from '../constants/facilities';
import { CATEGORY_META, COLORS, RADIUS, SHADOWS, SPACING } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useShelters } from '../context/SheltersContext';
import { createShelter, updateShelter } from '../services/shelterService';
import type {
  AdminStackParamList,
  FacilityId,
  ShelterCategory,
  ShelterFormData,
} from '../types/shelter';

const CATEGORIES: ShelterCategory[] = ['all', 'family', 'women', 'men', 'youth'];

export function AdminShelterFormScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AdminStackParamList>>();
  const route = useRoute<RouteProp<AdminStackParamList, 'AdminShelterForm'>>();
  const { getShelterById, userLocation } = useShelters();
  const { user } = useAuth();

  const editingId = route.params?.shelterId;
  const existing = editingId ? getShelterById(editingId) : undefined;
  const isEditing = Boolean(existing);

  const [name, setName] = useState(existing?.name ?? '');
  const [category, setCategory] = useState<ShelterCategory>(existing?.category ?? 'all');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [address, setAddress] = useState(existing?.address ?? '');
  const [neighborhood, setNeighborhood] = useState(existing?.neighborhood ?? '');
  const [latitude, setLatitude] = useState(
    String(existing?.location.latitude ?? userLocation.latitude.toFixed(5))
  );
  const [longitude, setLongitude] = useState(
    String(existing?.location.longitude ?? userLocation.longitude.toFixed(5))
  );
  const [totalBeds, setTotalBeds] = useState(String(existing?.totalBeds ?? 20));
  const [availableBeds, setAvailableBeds] = useState(String(existing?.availableBeds ?? 5));
  const [timings, setTimings] = useState(existing?.timings ?? 'Open 24/7');
  const [checkInTime, setCheckInTime] = useState(existing?.checkInTime ?? '');
  const [checkOutTime, setCheckOutTime] = useState(existing?.checkOutTime ?? '');
  const [isOpen24Hours, setIsOpen24Hours] = useState(existing?.isOpen24Hours ?? true);
  const [isActive, setIsActive] = useState(existing?.isActive ?? true);
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [backupPhone, setBackupPhone] = useState(existing?.backupPhone ?? '');
  const [contactName, setContactName] = useState(existing?.contactName ?? '');
  const [email, setEmail] = useState(existing?.email ?? '');
  const [website, setWebsite] = useState(existing?.website ?? '');
  const [facilities, setFacilities] = useState<FacilityId[]>(
    existing?.facilities ?? ['meals', 'bedding', 'water']
  );
  const [rules, setRules] = useState<string[]>(
    existing?.rules ?? ['Respect staff and fellow guests at all times.']
  );
  const [newRule, setNewRule] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLocating, setIsLocating] = useState(false);

  useEffect(() => {
    navigation.setOptions({
      title: isEditing ? 'Edit Shelter' : 'Add New Shelter',
    });
  }, [isEditing, navigation]);

  const toggleFacility = (id: FacilityId) => {
    setFacilities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddRule = () => {
    const trimmed = newRule.trim();
    if (!trimmed) return;
    setRules((prev) => [...prev, trimmed]);
    setNewRule('');
  };

  const handleRemoveRule = (index: number) => {
    setRules((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUseCurrentGps = async () => {
    setIsLocating(true);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        Alert.alert(
          'Permission Needed',
          'Allow location permission to fill in your current GPS coordinates.'
        );
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setLatitude(pos.coords.latitude.toFixed(6));
      setLongitude(pos.coords.longitude.toFixed(6));
    } catch {
      Alert.alert('GPS Error', 'Unable to read GPS location right now.');
    } finally {
      setIsLocating(false);
    }
  };

  const validateAndSave = async () => {
    setError(null);

    if (!name.trim()) {
      setError('Please enter the shelter name.');
      return;
    }
    if (!address.trim()) {
      setError('Please enter the shelter street address.');
      return;
    }
    if (!phone.trim()) {
      setError('Please enter a contact phone number.');
      return;
    }

    const parsedTotal = Number(totalBeds);
    const parsedAvailable = Number(availableBeds);
    if (!Number.isFinite(parsedTotal) || parsedTotal < 0) {
      setError('Total beds must be 0 or higher.');
      return;
    }
    if (!Number.isFinite(parsedAvailable) || parsedAvailable < 0) {
      setError('Available beds must be 0 or higher.');
      return;
    }
    if (parsedAvailable > parsedTotal) {
      setError('Available beds cannot exceed total beds.');
      return;
    }

    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setError('Latitude must be a valid number between -90 and 90.');
      return;
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      setError('Longitude must be a valid number between -180 and 180.');
      return;
    }

    const payload: ShelterFormData = {
      name: name.trim(),
      category,
      description: description.trim(),
      address: address.trim(),
      neighborhood: neighborhood.trim(),
      location: { latitude: lat, longitude: lng },
      totalBeds: Math.round(parsedTotal),
      availableBeds: Math.round(parsedAvailable),
      timings: timings.trim() || (isOpen24Hours ? 'Open 24/7' : 'Call for hours'),
      checkInTime: checkInTime.trim(),
      checkOutTime: checkOutTime.trim(),
      isOpen24Hours,
      isActive,
      phone: phone.trim(),
      backupPhone: backupPhone.trim() || undefined,
      contactName: contactName.trim() || undefined,
      email: email.trim() || undefined,
      website: website.trim() || undefined,
      facilities,
      rules,
    };

    setIsSaving(true);
    try {
      const updatedBy = user?.displayName || user?.email || 'Admin';
      if (isEditing && editingId) {
        await updateShelter(editingId, payload, updatedBy);
      } else {
        await createShelter(payload, updatedBy);
      }
      navigation.goBack();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save shelter.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {error ? <StatusBanner variant="error" message={error} /> : null}

          {/* Basic Info */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Basic Information</Text>

            <Text style={styles.label}>Shelter Name *</Text>
            <TextInput
              style={styles.input}
              value={name}
              onChangeText={setName}
              placeholder="e.g. Hope Harbor Emergency Shelter"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={styles.label}>Who Is Welcome</Text>
            <View style={styles.chipsWrap}>
              {CATEGORIES.map((cat) => {
                const meta = CATEGORY_META[cat];
                const active = category === cat;
                return (
                  <Pressable
                    key={cat}
                    onPress={() => setCategory(cat)}
                    style={[
                      styles.choiceChip,
                      active && { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
                    ]}
                  >
                    <Ionicons
                      name={meta.icon}
                      size={14}
                      color={active ? COLORS.textInverse : COLORS.textSecondary}
                    />
                    <Text
                      style={[
                        styles.choiceChipText,
                        active && { color: COLORS.textInverse },
                      ]}
                    >
                      {meta.shortLabel}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Short Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              placeholder="Describe services, atmosphere, and who you serve..."
              placeholderTextColor={COLORS.textMuted}
            />

            <View style={styles.switchRow}>
              <View style={styles.switchTextWrap}>
                <Text style={styles.switchLabel}>Visible in Public App</Text>
                <Text style={styles.switchHint}>
                  Turn off to temporarily hide this shelter from listings.
                </Text>
              </View>
              <Switch
                value={isActive}
                onValueChange={setIsActive}
                trackColor={{ false: COLORS.border, true: COLORS.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          {/* Bed Availability */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Bed Capacity</Text>
            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={styles.label}>Total Beds *</Text>
                <TextInput
                  style={styles.input}
                  value={totalBeds}
                  onChangeText={setTotalBeds}
                  keyboardType="number-pad"
                  placeholder="40"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Available Beds *</Text>
                <TextInput
                  style={styles.input}
                  value={availableBeds}
                  onChangeText={setAvailableBeds}
                  keyboardType="number-pad"
                  placeholder="12"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
            </View>
          </View>

          {/* Location */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Location & GPS</Text>

            <Text style={styles.label}>Street Address *</Text>
            <TextInput
              style={styles.input}
              value={address}
              onChangeText={setAddress}
              placeholder="EVR Periyar Salai, Chennai, Tamil Nadu 600003"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={styles.label}>Area / Neighborhood</Text>
            <TextInput
              style={styles.input}
              value={neighborhood}
              onChangeText={setNeighborhood}
              placeholder="Central Chennai"
              placeholderTextColor={COLORS.textMuted}
            />

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={styles.label}>Latitude *</Text>
                <TextInput
                  style={styles.input}
                  value={latitude}
                  onChangeText={setLatitude}
                  keyboardType="numbers-and-punctuation"
                />
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Longitude *</Text>
                <TextInput
                  style={styles.input}
                  value={longitude}
                  onChangeText={setLongitude}
                  keyboardType="numbers-and-punctuation"
                />
              </View>
            </View>

            <Pressable
              style={styles.gpsBtn}
              onPress={handleUseCurrentGps}
              disabled={isLocating}
            >
              {isLocating ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <>
                  <Ionicons name="locate" size={18} color={COLORS.primary} />
                  <Text style={styles.gpsBtnText}>Use My Current GPS Coordinates</Text>
                </>
              )}
            </Pressable>
          </View>

          {/* Timings */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Timings</Text>

            <View style={styles.switchRow}>
              <View style={styles.switchTextWrap}>
                <Text style={styles.switchLabel}>Open 24 Hours / 7 Days</Text>
                <Text style={styles.switchHint}>Shows the 24/7 badge on shelter cards.</Text>
              </View>
              <Switch
                value={isOpen24Hours}
                onValueChange={setIsOpen24Hours}
                trackColor={{ false: COLORS.border, true: COLORS.primary }}
                thumbColor="#FFFFFF"
              />
            </View>

            <Text style={styles.label}>Operating Hours Summary</Text>
            <TextInput
              style={styles.input}
              value={timings}
              onChangeText={setTimings}
              placeholder="e.g. 6:00 PM – 8:00 AM daily"
              placeholderTextColor={COLORS.textMuted}
            />

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={styles.label}>Check-in Time</Text>
                <TextInput
                  style={styles.input}
                  value={checkInTime}
                  onChangeText={setCheckInTime}
                  placeholder="6:00 PM – 10:00 PM"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
              <View style={styles.col}>
                <Text style={styles.label}>Check-out Time</Text>
                <TextInput
                  style={styles.input}
                  value={checkOutTime}
                  onChangeText={setCheckOutTime}
                  placeholder="8:00 AM"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
            </View>
          </View>

          {/* Contact */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contact Details</Text>

            <Text style={styles.label}>Primary Phone *</Text>
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="e.g. 1913 or +91 98765 43210"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={styles.label}>Backup Phone</Text>
            <TextInput
              style={styles.input}
              value={backupPhone}
              onChangeText={setBackupPhone}
              keyboardType="phone-pad"
              placeholder="Optional"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={styles.label}>Coordinator / Contact Person</Text>
            <TextInput
              style={styles.input}
              value={contactName}
              onChangeText={setContactName}
              placeholder="Optional"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="intake@shelter.org"
              placeholderTextColor={COLORS.textMuted}
            />

            <Text style={styles.label}>Website</Text>
            <TextInput
              style={styles.input}
              value={website}
              onChangeText={setWebsite}
              autoCapitalize="none"
              placeholder="https://..."
              placeholderTextColor={COLORS.textMuted}
            />
          </View>

          {/* Facilities */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Facilities & Services</Text>
            <Text style={styles.helperText}>Tap to toggle available facilities:</Text>
            <View style={styles.chipsWrap}>
              {FACILITIES.map((fac) => {
                const selected = facilities.includes(fac.id);
                return (
                  <Pressable
                    key={fac.id}
                    onPress={() => toggleFacility(fac.id)}
                    style={[
                      styles.choiceChip,
                      selected && {
                        backgroundColor: COLORS.primarySoft,
                        borderColor: COLORS.primary,
                      },
                    ]}
                  >
                    <Ionicons
                      name={fac.icon}
                      size={15}
                      color={selected ? COLORS.primary : COLORS.textMuted}
                    />
                    <Text
                      style={[
                        styles.choiceChipText,
                        selected && { color: COLORS.primaryDark, fontWeight: '700' },
                      ]}
                    >
                      {fac.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Rules */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Shelter Rules & Guidelines</Text>

            {rules.map((rule, index) => (
              <View key={`${index}-${rule.slice(0, 10)}`} style={styles.ruleItem}>
                <Text style={styles.ruleItemText}>{rule}</Text>
                <Pressable onPress={() => handleRemoveRule(index)} hitSlop={8}>
                  <Ionicons name="close-circle" size={20} color={COLORS.full} />
                </Pressable>
              </View>
            ))}

            <View style={styles.addRuleRow}>
              <TextInput
                style={[styles.input, styles.addRuleInput]}
                value={newRule}
                onChangeText={setNewRule}
                placeholder="Add a rule (e.g. No ID required)"
                placeholderTextColor={COLORS.textMuted}
                onSubmitEditing={handleAddRule}
                returnKeyType="done"
              />
              <Pressable style={styles.addRuleBtn} onPress={handleAddRule}>
                <Ionicons name="add" size={22} color={COLORS.textInverse} />
              </Pressable>
            </View>
          </View>

          {/* Save Button */}
          <Pressable
            style={({ pressed }) => [
              styles.saveBtn,
              isSaving && styles.btnDisabled,
              pressed && styles.btnPressed,
            ]}
            onPress={validateAndSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <ActivityIndicator color={COLORS.textInverse} />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={20} color={COLORS.textInverse} />
                <Text style={styles.saveBtnText}>
                  {isEditing ? 'Save Shelter Changes' : 'Create Shelter'}
                </Text>
              </>
            )}
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl * 1.2,
    gap: SPACING.md,
  },
  section: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    gap: SPACING.sm,
    ...SHADOWS.card,
  },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 2,
  },
  helperText: {
    fontSize: 13,
    color: COLORS.textMuted,
    marginBottom: 4,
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
    minHeight: 46,
  },
  textArea: {
    minHeight: 84,
  },
  twoCol: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  col: {
    flex: 1,
    gap: 4,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
    paddingVertical: SPACING.xs + 2,
  },
  switchTextWrap: {
    flex: 1,
  },
  switchLabel: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.text,
  },
  switchHint: {
    fontSize: 12.5,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 44,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    marginTop: 4,
  },
  gpsBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: 2,
  },
  choiceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  choiceChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  ruleItemText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
    lineHeight: 19,
  },
  addRuleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: 4,
  },
  addRuleInput: {
    flex: 1,
  },
  addRuleBtn: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 52,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    marginTop: SPACING.sm,
    ...SHADOWS.card,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textInverse,
  },
  btnDisabled: {
    opacity: 0.65,
  },
  btnPressed: {
    opacity: 0.86,
  },
});
