import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';
import type { FacilityId } from '../types/shelter';

export interface FacilityMeta {
  id: FacilityId;
  label: string;
  shortLabel: string;
  icon: ComponentProps<typeof Ionicons>['name'];
}

export const FACILITIES: FacilityMeta[] = [
  { id: 'meals', label: 'Free Meals', shortLabel: 'Meals', icon: 'restaurant-outline' },
  { id: 'showers', label: 'Hot Showers', shortLabel: 'Showers', icon: 'water-outline' },
  { id: 'bedding', label: 'Clean Bedding', shortLabel: 'Bedding', icon: 'bed-outline' },
  { id: 'water', label: 'Drinking Water', shortLabel: 'Water', icon: 'cafe-outline' },
  { id: 'medical', label: 'Medical Aid', shortLabel: 'Medical', icon: 'medkit-outline' },
  { id: 'mental_health', label: 'Counseling', shortLabel: 'Support', icon: 'heart-outline' },
  { id: 'wifi', label: 'Free Wi-Fi', shortLabel: 'Wi-Fi', icon: 'wifi-outline' },
  { id: 'charging', label: 'Phone Charging', shortLabel: 'Charging', icon: 'battery-charging-outline' },
  { id: 'laundry', label: 'Laundry', shortLabel: 'Laundry', icon: 'shirt-outline' },
  { id: 'storage', label: 'Storage Lockers', shortLabel: 'Lockers', icon: 'lock-closed-outline' },
  { id: 'wheelchair', label: 'Wheelchair Access', shortLabel: 'Accessible', icon: 'accessibility-outline' },
  { id: 'pets', label: 'Pet Friendly', shortLabel: 'Pets', icon: 'paw-outline' },
  { id: 'job_help', label: 'Job Assistance', shortLabel: 'Jobs', icon: 'briefcase-outline' },
  { id: 'parking', label: 'Safe Parking', shortLabel: 'Parking', icon: 'car-outline' },
];

export const FACILITY_MAP: Record<FacilityId, FacilityMeta> = FACILITIES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<FacilityId, FacilityMeta>
);
