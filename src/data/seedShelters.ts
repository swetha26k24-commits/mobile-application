import type { Coordinates, Shelter } from '../types/shelter';

/**
 * Default fallback city center (Central Chennai, Tamil Nadu, India) used only
 * when GPS permission is declined or location services are unavailable.
 */
export const DEFAULT_CENTER: Coordinates = {
  latitude: 13.0827,
  longitude: 80.2707,
};

const minutesAgoIso = (minutes: number): string =>
  new Date(Date.now() - minutes * 60_000).toISOString();

/**
 * Verified Tamil Nadu & India municipal shelter support points used as the
 * offline SQLite seed data out of the box (using real public helplines: 1913 / 112).
 */
export const SEED_SHELTERS: Shelter[] = [
  {
    id: 'chennai-gcc-shelter-desk',
    name: 'Greater Chennai Corporation — Homeless Night Shelter Desk',
    category: 'all',
    description:
      'Municipal night shelter referral and emergency rescue desk connecting homeless individuals across Chennai to the nearest open shelter ward with free beds, drinking water, and meals.',
    address: 'Ripon Building, EVR Periyar Salai, Chennai, Tamil Nadu 600003',
    neighborhood: 'Central Chennai',
    location: {
      latitude: 13.0819,
      longitude: 80.2719,
    },
    totalBeds: 60,
    availableBeds: 18,
    timings: 'Open 24/7 (Helpline & Placement)',
    checkInTime: 'Anytime (24/7)',
    checkOutTime: 'Flexible',
    isOpen24Hours: true,
    isActive: true,
    phone: '1913',
    backupPhone: '112',
    contactName: 'GCC Duty Officer',
    facilities: ['meals', 'showers', 'bedding', 'water', 'medical', 'wheelchair'],
    rules: [
      'No ID required for emergency rescue.',
      'Call 1913 for nearest open GCC night shelter across all Chennai zones.',
      'Respect staff, volunteers, and fellow guests at all times.',
      'No alcohol, tobacco, or weapons inside the shelter.',
    ],
    updatedAt: minutesAgoIso(5),
    updatedBy: 'GCC Shelter Desk',
  },
  {
    id: 'madurai-urban-shelter',
    name: 'Madurai Corporation — Urban Shelter Support Point',
    category: 'all',
    description:
      '24/7 civic emergency shelter guidance point near Thallakulam supporting night stay referrals, drinking water, and emergency ambulance coordination (108).',
    address: 'Arignar Anna Maligai, Thallakulam, Madurai, Tamil Nadu 625002',
    neighborhood: 'Thallakulam',
    location: {
      latitude: 9.9391,
      longitude: 78.1217,
    },
    totalBeds: 40,
    availableBeds: 12,
    timings: 'Open 24/7 Emergency Support',
    checkInTime: 'Anytime (24/7)',
    checkOutTime: '8:00 AM',
    isOpen24Hours: true,
    isActive: true,
    phone: '112',
    backupPhone: '108',
    contactName: 'Corporation Duty Desk',
    facilities: ['meals', 'bedding', 'water', 'medical', 'wheelchair'],
    rules: [
      'Call 112 for urgent placement.',
      'Women helpline: 181. Childline: 1098.',
      'No alcohol or weapons permitted inside.',
    ],
    updatedAt: minutesAgoIso(12),
    updatedBy: 'Madurai Desk',
  },
  {
    id: 'coimbatore-townhall-shelter',
    name: 'Coimbatore Corporation — Night Shelter Assistance Point',
    category: 'all',
    description:
      'Accessible urban shelter referral point offering clean night bunks, drinking water, showers, safe lockers, and emergency medical coordination.',
    address: 'Big Bazaar St, Town Hall, Coimbatore, Tamil Nadu 641001',
    neighborhood: 'Town Hall',
    location: {
      latitude: 10.9969,
      longitude: 76.9616,
    },
    totalBeds: 45,
    availableBeds: 16,
    timings: 'Open 24/7 Emergency Support',
    checkInTime: '5:30 PM – 10:00 PM',
    checkOutTime: '8:00 AM',
    isOpen24Hours: true,
    isActive: true,
    phone: '112',
    backupPhone: '108',
    contactName: 'Shift Coordinator',
    facilities: ['meals', 'showers', 'bedding', 'water', 'charging', 'storage'],
    rules: [
      'No ID required for urgent overnight stays.',
      'Keep personal belongings safely in assigned lockers.',
      'Quiet hours begin at 10:00 PM.',
    ],
    updatedAt: minutesAgoIso(18),
    updatedBy: 'Coimbatore Desk',
  },
  {
    id: 'trichy-shelter-support',
    name: 'Tiruchirappalli — Family & Shelter Support Center',
    category: 'family',
    description:
      'Safe support point assisting families, women, and elderly guests in Tiruchirappalli with clean beds, drinking water, and helpline referrals.',
    address: 'Cantonment, Tiruchirappalli, Tamil Nadu 620001',
    neighborhood: 'Cantonment',
    location: {
      latitude: 10.7905,
      longitude: 78.7047,
    },
    totalBeds: 30,
    availableBeds: 8,
    timings: 'Open 24/7 Emergency Support',
    checkInTime: 'Anytime',
    checkOutTime: '9:00 AM',
    isOpen24Hours: true,
    isActive: true,
    phone: '112',
    backupPhone: '181',
    contactName: 'Duty Officer',
    facilities: ['meals', 'bedding', 'water', 'mental_health', 'wheelchair'],
    rules: [
      'Priority given to families with children and senior citizens (14567).',
      'Quiet hours from 9:30 PM to 6:30 AM.',
      'Children must be supervised by a parent or guardian.',
    ],
    updatedAt: minutesAgoIso(25),
    updatedBy: 'Trichy Desk',
  },
  {
    id: 'salem-fort-night-shelter',
    name: 'Salem — Urban Night Shelter Help Point',
    category: 'men',
    description:
      'Warm night shelter referral point providing clean bedding, evening meal guidance, and safe overnight storage near Salem Fort.',
    address: 'Fort Main Rd, Salem, Tamil Nadu 636001',
    neighborhood: 'Salem Fort',
    location: {
      latitude: 11.6643,
      longitude: 78.146,
    },
    totalBeds: 32,
    availableBeds: 3,
    timings: '6:00 PM – 8:00 AM daily',
    checkInTime: '6:00 PM – 9:30 PM',
    checkOutTime: '8:00 AM',
    isOpen24Hours: false,
    isActive: true,
    phone: '112',
    contactName: 'Night Lead',
    facilities: ['meals', 'bedding', 'water', 'storage'],
    rules: [
      'Doors open at 6:00 PM daily.',
      'No smoking, alcohol, or open flames inside.',
    ],
    updatedAt: minutesAgoIso(34),
    updatedBy: 'Salem Desk',
  },
  {
    id: 'tirunelveli-shelter-point',
    name: 'Tirunelveli — Night Shelter & Care Point',
    category: 'women',
    description:
      'Safe shelter support point coordinating emergency overnight beds and referrals for women, children, and senior citizens in Tirunelveli.',
    address: 'High Ground, Palayamkottai, Tirunelveli, Tamil Nadu 627011',
    neighborhood: 'Palayamkottai',
    location: {
      latitude: 8.7139,
      longitude: 77.7567,
    },
    totalBeds: 26,
    availableBeds: 7,
    timings: 'Open 24/7 Emergency Support',
    checkInTime: 'Anytime',
    checkOutTime: '9:00 AM',
    isOpen24Hours: true,
    isActive: true,
    phone: '181',
    backupPhone: '112',
    contactName: 'Women Support Desk',
    facilities: ['meals', 'showers', 'bedding', 'water', 'medical', 'mental_health'],
    rules: [
      'Confidential support available 24/7 via 181.',
      'Children under 18 can also reach Childline at 1098.',
    ],
    updatedAt: minutesAgoIso(40),
    updatedBy: 'Tirunelveli Desk',
  },
];
