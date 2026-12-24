import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EmergencyFab } from '../components/EmergencyFab';
import { EmptyState } from '../components/EmptyState';
import { FilterChips } from '../components/FilterChips';
import { SearchBar } from '../components/SearchBar';
import { ShelterCard } from '../components/ShelterCard';
import { StatusBanner } from '../components/StatusBanner';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { useShelters } from '../context/SheltersContext';
import type {
  RootTabParamList,
  ShelterFilter,
  SheltersStackParamList,
  SortMode,
} from '../types/shelter';

export function ShelterListScreen() {
  const stackNav = useNavigation<NativeStackNavigationProp<SheltersStackParamList>>();
  const tabNav = useNavigation<BottomTabNavigationProp<RootTabParamList>>();
  const {
    activeShelters,
    isLoading,
    isRefreshing,
    error,
    isBackendLive,
    locationLabel,
    locationStatus,
    totalFreeBeds,
    openShelterCount,
    refreshShelters,
    refreshLocation,
  } = useShelters();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<ShelterFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('nearest');

  const filteredShelters = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const list = activeShelters.filter((shelter) => {
      // Category / quick filter check
      if (filter === 'open' && shelter.availableBeds <= 0) return false;
      if (filter === '24h' && !shelter.isOpen24Hours) return false;
      if (
        (filter === 'men' || filter === 'women' || filter === 'family' || filter === 'youth') &&
        shelter.category !== filter &&
        shelter.category !== 'all'
      ) {
        return false;
      }
      if (filter === 'meals' && !shelter.facilities.includes('meals')) return false;
      if (filter === 'medical' && !shelter.facilities.includes('medical')) return false;

      if (!normalizedQuery) return true;

      const haystack = [
        shelter.name,
        shelter.address,
        shelter.neighborhood,
        shelter.description,
        shelter.category,
        shelter.timings,
        shelter.facilities.join(' '),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });

    if (sortMode === 'beds') {
      return [...list].sort((a, b) => {
        if (b.availableBeds !== a.availableBeds) {
          return b.availableBeds - a.availableBeds;
        }
        return (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999);
      });
    }

    return [...list].sort((a, b) => (a.distanceKm ?? 9999) - (b.distanceKm ?? 9999));
  }, [activeShelters, filter, query, sortMode]);

  const handleOpenDetails = (shelterId: string) => {
    stackNav.navigate('ShelterDetail', { shelterId });
  };

  const handleEmergency = () => {
    tabNav.navigate('EmergencyTab');
  };

  const renderHeader = () => (
    <View style={styles.headerContent}>
      {/* Live status & GPS row */}
      <View style={styles.topMetaRow}>
        <Pressable
          style={styles.locationPill}
          onPress={refreshLocation}
          accessibilityLabel="Refresh GPS location"
        >
          <Ionicons
            name={locationStatus === 'granted' ? 'navigate-circle' : 'location-outline'}
            size={16}
            color={COLORS.primary}
          />
          <Text style={styles.locationText} numberOfLines={1}>
            {locationLabel}
          </Text>
        </Pressable>

        <View
          style={[
            styles.modeBadge,
            isBackendLive ? styles.modeBadgeLive : styles.modeBadgeDemo,
          ]}
        >
          <View
            style={[
              styles.modeDot,
              { backgroundColor: isBackendLive ? COLORS.available : COLORS.limited },
            ]}
          />
          <Text
            style={[
              styles.modeText,
              { color: isBackendLive ? COLORS.available : COLORS.limited },
            ]}
          >
            {isBackendLive ? 'Live API' : 'SQLite Offline'}
          </Text>
        </View>
      </View>

      {/* Hero summary */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryStat}>
          <Text style={styles.summaryNumber}>{totalFreeBeds}</Text>
          <Text style={styles.summaryLabel}>Free beds nearby</Text>
        </View>
        <View style={styles.summaryDivider} />
        <View style={styles.summaryStat}>
          <Text style={styles.summaryNumber}>{openShelterCount}</Text>
          <Text style={styles.summaryLabel}>
            {openShelterCount === 1 ? 'Shelter open' : 'Shelters open'}
          </Text>
        </View>
      </View>

      {error ? <StatusBanner variant="error" message={error} /> : null}

      {locationStatus === 'denied' ? (
        <StatusBanner
          variant="info"
          message="Location permission is off. Showing shelters near city center. Enable GPS for exact distances."
        />
      ) : null}

      {/* Search Bar */}
      <SearchBar value={query} onChangeText={setQuery} />

      {/* Filter Chips */}
      <View style={styles.filtersBleed}>
        <FilterChips selected={filter} onSelect={setFilter} />
      </View>

      {/* Result count & sort toggle */}
      <View style={styles.sortRow}>
        <Text style={styles.resultCount}>
          {filteredShelters.length}{' '}
          {filteredShelters.length === 1 ? 'shelter' : 'shelters'} shown
        </Text>

        <View style={styles.sortToggle}>
          <Pressable
            onPress={() => setSortMode('nearest')}
            style={[styles.sortBtn, sortMode === 'nearest' && styles.sortBtnActive]}
          >
            <Text style={[styles.sortBtnText, sortMode === 'nearest' && styles.sortBtnTextActive]}>
              Nearest
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setSortMode('beds')}
            style={[styles.sortBtn, sortMode === 'beds' && styles.sortBtnActive]}
          >
            <Text style={[styles.sortBtnText, sortMode === 'beds' && styles.sortBtnTextActive]}>
              Most Beds
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.loadingWrap} edges={['bottom']}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Finding nearby shelters...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <FlatList
        data={filteredShelters}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <ShelterCard shelter={item} onPress={() => handleOpenDetails(item.id)} />
        )}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <EmptyState
            icon="bed-outline"
            title="No shelters match your search"
            description="Try clearing your search or switching the filter to see all nearby shelters."
            actionLabel="Reset Filters"
            onAction={() => {
              setQuery('');
              setFilter('all');
            }}
          />
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refreshShelters}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      />
      <EmergencyFab onPress={handleEmergency} />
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
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.md,
  },
  loadingText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: 92,
  },
  headerContent: {
    paddingTop: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  topMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm - 1,
    borderRadius: RADIUS.pill,
    flexShrink: 1,
  },
  locationText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    flexShrink: 1,
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  modeBadgeLive: {
    backgroundColor: COLORS.availableBg,
  },
  modeBadgeDemo: {
    backgroundColor: COLORS.limitedBg,
  },
  modeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  modeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  summaryCard: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.lg,
    paddingVertical: SPACING.lg,
    paddingHorizontal: SPACING.xl,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  summaryStat: {
    flex: 1,
    alignItems: 'center',
  },
  summaryNumber: {
    fontSize: 28,
    fontWeight: '800',
    color: COLORS.textInverse,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primaryLight,
    marginTop: 2,
  },
  summaryDivider: {
    width: 1,
    height: 36,
    backgroundColor: 'rgba(255,255,255,0.28)',
    marginHorizontal: SPACING.md,
  },
  filtersBleed: {
    marginHorizontal: -SPACING.lg,
    marginTop: SPACING.xs,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.xs,
    marginBottom: SPACING.md,
  },
  resultCount: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  sortToggle: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.pill,
    padding: 3,
  },
  sortBtn: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  sortBtnActive: {
    backgroundColor: COLORS.surface,
  },
  sortBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  sortBtnTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
});
