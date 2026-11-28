export type AppViewMode = 'passenger' | 'driver';

export type CarType = 'economy' | 'ac_modern';

export type RideStatus =
  | 'idle'
  | 'searching'
  | 'driver_en_route'
  | 'in_progress'
  | 'arrived';

export type MapPickingMode = 'none' | 'pickup' | 'dropoff';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface LocationPoint extends LatLng {
  id: string;
  name: string;
  area: string;
  isCustom?: boolean;
}

export interface DriverInfo {
  id: string;
  name: string;
  plateNumber: string;
  carModel: string;
  carColor: string;
  carType: CarType;
  phone: string;
  rating: number;
  tripsCount: number;
  startLocation: LatLng;
}

export interface RideOrder {
  id: string;
  passengerName: string;
  passengerPhone: string;
  pickup: LocationPoint;
  dropoff: LocationPoint;
  carType: CarType;
  distanceKm: number;
  durationMin: number;
  fareSyp: number;
  status: RideStatus;
  driver?: DriverInfo;
  createdAt: string;
  isUserOrder: boolean;
}
