import { Platform } from 'react-native';

export const COLORS = {
  // Brand / calm & trustworthy teal
  primary: '#0F766E',
  primaryDark: '#115E59',
  primaryLight: '#CCFBF1',
  primarySoft: '#F0FDFA',

  // Neutrals
  background: '#F5F8F7',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF3F1',
  border: '#DCE5E1',
  borderLight: '#EBF0EE',

  // Typography
  text: '#13201E',
  textSecondary: '#485A56',
  textMuted: '#6A7C77',
  textInverse: '#FFFFFF',

  // Availability semantic colors
  available: '#15803D',
  availableBg: '#DCFCE7',
  availableBorder: '#86EFAC',

  limited: '#B45309',
  limitedBg: '#FEF3C7',
  limitedBorder: '#FCD34D',

  full: '#B91C1C',
  fullBg: '#FEE2E2',
  fullBorder: '#FCA5A5',

  // Emergency / SOS
  emergency: '#DC2626',
  emergencyDark: '#991B1B',
  emergencyBg: '#FEF2F2',
  emergencyBorder: '#FECACA',

  // Category badges
  info: '#1D4ED8',
  infoBg: '#DBEAFE',
  purple: '#6D28D9',
  purpleBg: '#EDE9FE',
  teal: '#0F766E',
  tealBg: '#CCFBF1',
  amber: '#B45309',
  amberBg: '#FEF3C7',
  pink: '#BE185D',
  pinkBg: '#FCE7F3',

  overlay: 'rgba(19, 32, 30, 0.45)',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const SHADOWS = {
  card: Platform.select({
    ios: {
      shadowColor: '#0B201C',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.07,
      shadowRadius: 10,
    },
    android: {
      elevation: 2,
    },
    default: {
      shadowColor: '#0B201C',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.07,
      shadowRadius: 10,
    },
  }),
  floating: Platform.select({
    ios: {
      shadowColor: '#0B201C',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.16,
      shadowRadius: 14,
    },
    android: {
      elevation: 6,
    },
    default: {
      shadowColor: '#0B201C',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.16,
      shadowRadius: 14,
    },
  }),
} as const;

export const CATEGORY_META = {
  all: {
    label: 'All Welcome',
    shortLabel: 'All',
    icon: 'people' as const,
    color: COLORS.teal,
    bgColor: COLORS.tealBg,
  },
  men: {
    label: 'Men',
    shortLabel: 'Men',
    icon: 'man' as const,
    color: COLORS.info,
    bgColor: COLORS.infoBg,
  },
  women: {
    label: 'Women & Children',
    shortLabel: 'Women',
    icon: 'woman' as const,
    color: COLORS.pink,
    bgColor: COLORS.pinkBg,
  },
  family: {
    label: 'Families',
    shortLabel: 'Family',
    icon: 'home' as const,
    color: COLORS.purple,
    bgColor: COLORS.purpleBg,
  },
  youth: {
    label: 'Youth (16–24)',
    shortLabel: 'Youth',
    icon: 'sparkles' as const,
    color: COLORS.amber,
    bgColor: COLORS.amberBg,
  },
} as const;
