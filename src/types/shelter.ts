export type ShelterCategory =
  | 'all'
  | 'men'
  | 'women'
  | 'family'
  | 'youth';

export type FacilityId =
  | 'meals'
  | 'showers'
  | 'medical'
  | 'mental_health'
  | 'wifi'
  | 'charging'
  | 'laundry'
  | 'storage'
  | 'wheelchair'
  | 'pets'
  | 'job_help'
  | 'bedding'
  | 'water'
  | 'parking';

export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface Shelter {
  id: string;
  name: string;
  category: ShelterCategory;
  description: string;
  address: string;
  neighborhood: string;
  location: Coordinates;
  totalBeds: number;
  availableBeds: number;
  /** Human-readable opening hours, e.g. "6:00 PM – 8:00 AM" or "Open 24/7" */
  timings: string;
  checkInTime: string;
  checkOutTime: string;
  isOpen24Hours: boolean;
  /** Whether the shelter is currently accepting guests */
  isActive: boolean;
  phone: string;
  backupPhone?: string;
  contactName?: string;
  email?: string;
  website?: string;
  facilities: FacilityId[];
  rules: string[];
  /** ISO-8601 timestamp of the most recent availability or detail update */
  updatedAt: string;
  updatedBy?: string;
}

export type ShelterFormData = Omit<Shelter, 'id' | 'updatedAt' | 'updatedBy'>;

export interface ShelterWithDistance extends Shelter {
  distanceKm: number | null;
}

export type ShelterFilter =
  | 'all'
  | 'open'
  | '24h'
  | 'men'
  | 'women'
  | 'family'
  | 'youth'
  | 'medical'
  | 'meals';

export type SortMode = 'nearest' | 'beds';

export interface EmergencyContact {
  id: string;
  title: string;
  subtitle: string;
  phone: string;
  icon: string;
  color: string;
  bgColor: string;
  available24h: boolean;
  isPrimary?: boolean;
}

export type AuthStackParamList = {
  Login: undefined;
  SignUp: undefined;
};

export type SheltersStackParamList = {
  ShelterList: undefined;
  ShelterDetail: { shelterId: string };
};

export type ProfileStackParamList = {
  ProfileHome: undefined;
  AdminDashboard: undefined;
  AdminShelterForm: { shelterId?: string } | undefined;
};

export type AdminStackParamList = ProfileStackParamList;

export type RootTabParamList = {
  SheltersTab: undefined;
  BookingsTab: undefined;
  MapTab: undefined;
  EmergencyTab: undefined;
  ProfileTab: undefined;
};

export type GuestGender = 'Male' | 'Female' | 'Transgender / Other';

export type BookingStatus = 'confirmed' | 'checked_in' | 'cancelled';

export interface BedBooking {
  id: string;
  referenceCode: string;
  shelterId: string;
  shelterName: string;
  shelterAddress: string;
  shelterPhone: string;
  shelterTimings: string;
  guestName: string;
  age: number;
  nativePlace: string;
  gender: GuestGender;
  phone?: string;
  status: BookingStatus;
  bedsAfterBooking: number;
  totalBedsAtBooking: number;
  createdAt: string;
}

export interface BookingFormData {
  shelterId: string;
  guestName: string;
  age: number;
  nativePlace: string;
  gender: GuestGender;
  phone?: string;
}
