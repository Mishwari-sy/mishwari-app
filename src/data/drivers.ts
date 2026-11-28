import { CarType, DriverInfo, RideOrder } from '../types/ride';
import {
  LATAKIA_LOCATIONS,
  calculateEtaMinutes,
  calculateFareSyp,
  calculateRoadDistanceKm,
} from './latakiaLocations';

export const LATAKIA_DRIVERS: DriverInfo[] = [
  {
    id: 'drv-1',
    name: 'أبو عبيدة الحسن',
    plateNumber: 'لاذقية 482910',
    carModel: 'كيا ريو 2017',
    carColor: 'فضي',
    carType: 'economy',
    phone: '0933 642 185',
    rating: 4.9,
    tripsCount: 842,
    startLocation: { lat: 35.5192, lng: 35.7885 },
  },
  {
    id: 'drv-2',
    name: 'مازن علي ديب',
    plateNumber: 'لاذقية 719304',
    carModel: 'هيونداي أكسنت 2022',
    carColor: 'أبيض لؤلؤي',
    carType: 'ac_modern',
    phone: '0944 815 390',
    rating: 4.95,
    tripsCount: 1120,
    startLocation: { lat: 35.5295, lng: 35.7812 },
  },
  {
    id: 'drv-3',
    name: 'سامر محمد سليمان',
    plateNumber: 'لاذقية 305612',
    carModel: 'سابا 2015',
    carColor: 'أزرق سماوي',
    carType: 'economy',
    phone: '0991 427 608',
    rating: 4.8,
    tripsCount: 519,
    startLocation: { lat: 35.5138, lng: 35.7775 },
  },
  {
    id: 'drv-4',
    name: 'رامي حسان يوسف',
    plateNumber: 'لاذقية 894127',
    carModel: 'كيا سيراتو 2021',
    carColor: 'رمادي معدني',
    carType: 'ac_modern',
    phone: '0938 209 741',
    rating: 4.92,
    tripsCount: 936,
    startLocation: { lat: 35.5261, lng: 35.7995 },
  },
];

export function pickDriverForCarType(carType: CarType): DriverInfo {
  const matching = LATAKIA_DRIVERS.filter((d) => d.carType === carType);
  if (matching.length === 0) return LATAKIA_DRIVERS[0];
  return matching[Math.floor(Math.random() * matching.length)];
}

// Primary driver profile used when user switches to Driver View
export const ACTIVE_CAPTAIN_PROFILE: DriverInfo = LATAKIA_DRIVERS[1];

function buildInitialOrder(
  id: string,
  passengerName: string,
  passengerPhone: string,
  pickupId: string,
  dropoffId: string,
  carType: CarType,
  createdAt: string
): RideOrder {
  const pickup = LATAKIA_LOCATIONS.find((l) => l.id === pickupId) ?? LATAKIA_LOCATIONS[0];
  const dropoff = LATAKIA_LOCATIONS.find((l) => l.id === dropoffId) ?? LATAKIA_LOCATIONS[7];
  const distanceKm = calculateRoadDistanceKm(pickup, dropoff);
  const durationMin = calculateEtaMinutes(distanceKm);
  const fareSyp = calculateFareSyp(distanceKm, carType);

  return {
    id,
    passengerName,
    passengerPhone,
    pickup,
    dropoff,
    carType,
    distanceKm,
    durationMin,
    fareSyp,
    status: 'searching',
    createdAt,
    isUserOrder: false,
  };
}

export const INITIAL_DRIVER_QUEUE: RideOrder[] = [
  buildInitialOrder(
    'ORD-2041',
    'نور الهدى علي',
    '0932 518 204',
    'ziraa',
    'corniche_south',
    'ac_modern',
    'منذ دقيقة'
  ),
  buildInitialOrder(
    'ORD-2042',
    'طارق إبراهيم',
    '0945 771 392',
    'sheikh_daher',
    'tishreen_uni',
    'economy',
    'منذ 3 دقائق'
  ),
];
