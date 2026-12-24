import type { EmergencyContact } from '../types/shelter';
import { COLORS } from './theme';

export const PRIMARY_EMERGENCY_NUMBER =
  process.env.EXPO_PUBLIC_EMERGENCY_NUMBER?.trim() || '112';

export const SHELTER_HELPLINE_NUMBER =
  process.env.EXPO_PUBLIC_HELPLINE_NUMBER?.trim() || '1913';

/**
 * Verified India & Tamil Nadu emergency and homeless support helplines,
 * plus international fallback (112 works across India, EU, and most mobile networks).
 */
export const EMERGENCY_CONTACTS: EmergencyContact[] = [
  {
    id: 'emergency-112',
    title: 'Emergency Response (India / Global)',
    subtitle: 'Police, Fire & Urgent Medical Help — 24/7 unified line',
    phone: PRIMARY_EMERGENCY_NUMBER,
    icon: 'call',
    color: COLORS.emergency,
    bgColor: COLORS.emergencyBg,
    available24h: true,
    isPrimary: true,
  },
  {
    id: 'tn-gcc-1913',
    title: 'Homeless Shelter Helpline (Chennai / GCC)',
    subtitle: 'Greater Chennai Corporation shelter placement & rescue',
    phone: SHELTER_HELPLINE_NUMBER,
    icon: 'home',
    color: COLORS.primary,
    bgColor: COLORS.primaryLight,
    available24h: true,
  },
  {
    id: 'ambulance-108',
    title: 'Free Ambulance & Medical Emergency',
    subtitle: '24/7 emergency medical care & transport across India & TN',
    phone: '108',
    icon: 'medkit',
    color: '#1D4ED8',
    bgColor: '#DBEAFE',
    available24h: true,
  },
  {
    id: 'women-181',
    title: 'Women Safety Helpline',
    subtitle: '24/7 rescue, counseling & safe shelter referral',
    phone: '181',
    icon: 'shield-checkmark',
    color: '#BE185D',
    bgColor: '#FCE7F3',
    available24h: true,
  },
  {
    id: 'childline-1098',
    title: 'Childline India (Children in Distress)',
    subtitle: '24/7 free rescue, shelter & protection for children',
    phone: '1098',
    icon: 'people',
    color: '#B45309',
    bgColor: '#FEF3C7',
    available24h: true,
  },
  {
    id: 'elderline-14567',
    title: 'Senior Citizen Helpline (Elderline)',
    subtitle: 'Toll-free rescue, counseling & old-age home info (8 AM–8 PM)',
    phone: '14567',
    icon: 'heart',
    color: '#6D28D9',
    bgColor: '#EDE9FE',
    available24h: false,
  },
  {
    id: 'telemanas-14416',
    title: 'Mental Health Support (Tele-MANAS)',
    subtitle: 'Free 24/7 Tamil Nadu & India mental health counseling',
    phone: '14416',
    icon: 'chatbubbles',
    color: '#0E7490',
    bgColor: '#CFFAFE',
    available24h: true,
  },
];

export const EMERGENCY_TIPS = [
  'Call 112 anywhere in India (and most countries worldwide) for urgent police, fire, or medical help.',
  'In Chennai / Tamil Nadu, call 1913 to report or request free urban homeless night shelter placement.',
  'Call 108 for free emergency ambulance transport to the nearest government hospital.',
  'No ID is required at most emergency night shelters — ask staff when you call or arrive.',
  'Use "Share My Location" below to send your exact GPS map link via SMS or WhatsApp.',
];
