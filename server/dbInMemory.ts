// In-memory Database Store for AGRI-FLOW Platform

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  role: 'FARMER' | 'CENTRE_OPERATOR' | 'DISTRICT_ADMIN' | 'SUPER_ADMIN';
  phone: string;
}

export interface Farmer {
  id: string;
  userId: string;
  farmerRefId: string;
  village: string;
  district: string;
  state: string;
  bankRefId: string;
}

export interface ProcurementCentre {
  id: string;
  code: string;
  name: string;
  district: string;
  state: string;
  latitude: number;
  longitude: number;
  status: 'NORMAL' | 'MODERATE' | 'HIGH_LOAD' | 'CRITICAL';
  totalCapacityQtl: number;
  workingHours: string;
  operatorUserId?: string;
}

export interface CentreResource {
  id: string;
  centreId: string;
  stage: string;
  totalCount: number;
  activeCount: number;
  avgProcessingTimeMinutes: number;
  isOnline: boolean;
}

export interface Slot {
  id: string;
  centreId: string;
  date: string;
  startTime: string;
  endTime: string;
  maxCapacityQtl: number;
  bookedCapacityQtl: number;
  maxFarmers: number;
  bookedFarmers: number;
}

export interface Booking {
  id: string;
  tokenNumber: string;
  farmerId: string;
  centreId: string;
  slotId: string;
  crop: string;
  expectedQuantity: number;
  workloadUnits: number;
  status: string;
  qrCode: string;
  travelMode: string;
  estimatedTravelTimeMinutes: number;
  recommendedDepartureTime: string;
  createdAt: string;
  bookingChannel?: 'APP' | 'CALL_IVR' | 'OPERATOR_DESK';
  language?: 'kn' | 'en' | 'hi';
  callerPhone?: string;
}

export interface QueueEntry {
  id: string;
  bookingId: string;
  centreId: string;
  currentStage: string;
  queuePosition: number;
  estimatedWaitMinutes: number;
  status: string;
}

class InMemoryDb {
  users: User[] = [];
  farmers: Farmer[] = [];
  centres: ProcurementCentre[] = [];
  resources: CentreResource[] = [];
  slots: Slot[] = [];
  bookings: Booking[] = [];
  queueEntries: QueueEntry[] = [];

  constructor() {
    this.seed();
  }

  seed() {
    // 1. Users
    this.users = [
      { id: 'u1', email: 'farmer@demo.com', passwordHash: 'password123', name: 'Ramesh Gowda', role: 'FARMER', phone: '+91 98765 43210' },
      { id: 'u2', email: 'operator@demo.com', passwordHash: 'password123', name: 'Suresh Patil (Operator)', role: 'CENTRE_OPERATOR', phone: '+91 98123 45678' },
      { id: 'u3', email: 'admin@demo.com', passwordHash: 'password123', name: 'Dr. Anita Rao (District Officer)', role: 'DISTRICT_ADMIN', phone: '+91 94455 66778' },
      { id: 'u4', email: 'superadmin@demo.com', passwordHash: 'password123', name: 'System Super Admin', role: 'SUPER_ADMIN', phone: '+91 99999 00000' },
    ];

    // 2. Farmer
    this.farmers = [
      { id: 'f1', userId: 'u1', farmerRefId: 'FAR-KAR-89210', village: 'Kembhavi', district: 'Yadgir', state: 'Karnataka', bankRefId: 'DBT-BANK-ACC-9021' }
    ];

    // 3. 20 Procurement Centres
    this.centres = [
      { id: 'c7', code: 'CENTRE-07', name: 'Kembhavi Procurement Centre', district: 'Yadgir', state: 'Karnataka', latitude: 16.634, longitude: 76.532, status: 'HIGH_LOAD', totalCapacityQtl: 800, workingHours: '08:00 - 18:00', operatorUserId: 'u2' },
      { id: 'c1', code: 'CENTRE-01', name: 'Shorapur Hub', district: 'Yadgir', state: 'Karnataka', latitude: 16.518, longitude: 76.758, status: 'NORMAL', totalCapacityQtl: 500, workingHours: '08:00 - 18:00' },
      { id: 'c2', code: 'CENTRE-02', name: 'Shahapur Central Mandi', district: 'Yadgir', state: 'Karnataka', latitude: 16.702, longitude: 76.840, status: 'NORMAL', totalCapacityQtl: 500, workingHours: '08:00 - 18:00' },
      { id: 'c3', code: 'CENTRE-03', name: 'Yadgir Main Yard', district: 'Yadgir', state: 'Karnataka', latitude: 16.764, longitude: 77.135, status: 'MODERATE', totalCapacityQtl: 500, workingHours: '08:00 - 18:00' },
      { id: 'c4', code: 'CENTRE-04', name: 'Gurmatkal Sub-market', district: 'Yadgir', state: 'Karnataka', latitude: 16.865, longitude: 77.382, status: 'NORMAL', totalCapacityQtl: 500, workingHours: '08:00 - 18:00' },
      { id: 'c5', code: 'CENTRE-05', name: 'Hunasagi Grains Hub', district: 'Yadgir', state: 'Karnataka', latitude: 16.452, longitude: 76.512, status: 'NORMAL', totalCapacityQtl: 500, workingHours: '08:00 - 18:00' },
      { id: 'c6', code: 'CENTRE-06', name: 'Wadagara Procurement Yard', district: 'Yadgir', state: 'Karnataka', latitude: 16.680, longitude: 77.010, status: 'MODERATE', totalCapacityQtl: 500, workingHours: '08:00 - 18:00' },
    ];

    // Resources for Kembhavi
    this.resources = [
      { id: 'r1', centreId: 'c7', stage: 'AUTHENTICATION', totalCount: 4, activeCount: 4, avgProcessingTimeMinutes: 3, isOnline: true },
      { id: 'r2', centreId: 'c7', stage: 'QUALITY', totalCount: 3, activeCount: 1, avgProcessingTimeMinutes: 12, isOnline: true },
      { id: 'r3', centreId: 'c7', stage: 'WEIGHMENT', totalCount: 4, activeCount: 4, avgProcessingTimeMinutes: 8, isOnline: true },
      { id: 'r4', centreId: 'c7', stage: 'DOCUMENTATION', totalCount: 3, activeCount: 3, avgProcessingTimeMinutes: 5, isOnline: true },
      { id: 'r5', centreId: 'c7', stage: 'LOADING', totalCount: 2, activeCount: 2, avgProcessingTimeMinutes: 10, isOnline: true },
    ];

    // Slots for Kembhavi
    const today = new Date().toISOString().split('T')[0];
    this.slots = [
      { id: 's1', centreId: 'c7', date: today, startTime: '08:00', endTime: '09:00', maxCapacityQtl: 100, bookedCapacityQtl: 95, maxFarmers: 10, bookedFarmers: 9 },
      { id: 's2', centreId: 'c7', date: today, startTime: '09:00', endTime: '10:00', maxCapacityQtl: 100, bookedCapacityQtl: 100, maxFarmers: 10, bookedFarmers: 10 },
      { id: 's3', centreId: 'c7', date: today, startTime: '10:00', endTime: '11:00', maxCapacityQtl: 100, bookedCapacityQtl: 82, maxFarmers: 10, bookedFarmers: 8 },
      { id: 's4', centreId: 'c7', date: today, startTime: '11:00', endTime: '12:00', maxCapacityQtl: 100, bookedCapacityQtl: 40, maxFarmers: 10, bookedFarmers: 4 },
    ];

    // Hero Booking A124
    this.bookings = [
      {
        id: 'b124',
        tokenNumber: 'A124',
        farmerId: 'f1',
        centreId: 'c7',
        slotId: 's3',
        crop: 'Wheat',
        expectedQuantity: 35.0,
        workloadUnits: 2.5,
        status: 'WAITING',
        qrCode: 'AGRIFLOW-TOKEN-A124',
        travelMode: 'bike',
        estimatedTravelTimeMinutes: 25,
        recommendedDepartureTime: '10:12 AM',
        createdAt: new Date().toISOString(),
      }
    ];

    this.queueEntries = [
      { id: 'q124', bookingId: 'b124', centreId: 'c7', currentStage: 'QUALITY', queuePosition: 7, estimatedWaitMinutes: 38, status: 'WAITING' }
    ];
  }
}

export const dbInMemory = new InMemoryDb();
