import { useCallback, useEffect, useMemo, useState } from 'react';
import { DriverView } from './components/DriverView';
import { Header } from './components/Header';
import { LatakiaMap } from './components/LatakiaMap';
import { PassengerView } from './components/PassengerView';
import {
  ACTIVE_CAPTAIN_PROFILE,
  INITIAL_DRIVER_QUEUE,
  pickDriverForCarType,
} from './data/drivers';
import {
  LATAKIA_LOCATIONS,
  calculateEtaMinutes,
  calculateFareSyp,
  calculateRoadDistanceKm,
  createCustomLocationFromCoords,
} from './data/latakiaLocations';
import {
  AppViewMode,
  CarType,
  LatLng,
  LocationPoint,
  MapPickingMode,
  RideOrder,
} from './types/ride';

const SAMPLE_PASSENGER_NAMES = [
  'رندة يوسف',
  'باسل خليل',
  'لينا مصطفى',
  'كريم سلمان',
  'هبة نديم',
];

const SAMPLE_PHONES = [
  '0934 128 490',
  '0947 382 115',
  '0992 654 810',
  '0931 840 273',
];

function interpolateLatLng(start: LatLng, end: LatLng, progress: number): LatLng {
  const t = Math.max(0, Math.min(1, progress));
  return {
    lat: start.lat + (end.lat - start.lat) * t,
    lng: start.lng + (end.lng - start.lng) * t,
  };
}

export default function App() {
  const [viewMode, setViewMode] = useState<AppViewMode>('passenger');

  // Passenger booking state
  const [pickup, setPickup] = useState<LocationPoint | null>(LATAKIA_LOCATIONS[0]);
  const [dropoff, setDropoff] = useState<LocationPoint | null>(LATAKIA_LOCATIONS[1]);
  const [carType, setCarType] = useState<CarType>('economy');
  const [pickingMode, setPickingMode] = useState<MapPickingMode>('none');

  // Active passenger ride & driver queue state
  const [passengerRide, setPassengerRide] = useState<RideOrder | null>(null);
  const [acceptedByUserAsDriver, setAcceptedByUserAsDriver] = useState(false);

  const [driverQueue, setDriverQueue] = useState<RideOrder[]>(INITIAL_DRIVER_QUEUE);
  const [driverActiveRide, setDriverActiveRide] = useState<RideOrder | null>(null);
  const [completedTripsCount, setCompletedTripsCount] = useState(4);
  const [todayEarningsSyp, setTodayEarningsSyp] = useState(74500);

  // Car animation progress (0..1)
  const [carAnimProgress, setCarAnimProgress] = useState(0);

  // Determine which ride is currently driving the map display
  const displayedRide = useMemo(() => {
    if (viewMode === 'driver') {
      return driverActiveRide ?? driverQueue[0] ?? null;
    }
    return passengerRide;
  }, [viewMode, driverActiveRide, driverQueue, passengerRide]);

  // Animate car progress when a ride is en route or in progress
  useEffect(() => {
    const trackedRide = viewMode === 'driver' ? driverActiveRide : passengerRide;
    if (
      !trackedRide ||
      (trackedRide.status !== 'driver_en_route' &&
        trackedRide.status !== 'in_progress')
    ) {
      setCarAnimProgress(0);
      return;
    }

    setCarAnimProgress(0);
    const startTime = Date.now();
    const durationMs = trackedRide.status === 'driver_en_route' ? 6500 : 8000;

    const interval = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      const ratio = Math.min(1, elapsed / durationMs);
      setCarAnimProgress(ratio);
      if (ratio >= 1) {
        window.clearInterval(interval);
      }
    }, 120);

    return () => window.clearInterval(interval);
  }, [
    viewMode,
    driverActiveRide?.id,
    driverActiveRide?.status,
    passengerRide?.id,
    passengerRide?.status,
  ]);

  // Compute live driver car position on the map
  const driverPosition: LatLng | null = useMemo(() => {
    const trackedRide = viewMode === 'driver' ? driverActiveRide : passengerRide;
    if (!trackedRide || !trackedRide.driver) return null;

    if (trackedRide.status === 'driver_en_route') {
      return interpolateLatLng(
        trackedRide.driver.startLocation,
        trackedRide.pickup,
        carAnimProgress
      );
    }

    if (trackedRide.status === 'in_progress') {
      return interpolateLatLng(
        trackedRide.pickup,
        trackedRide.dropoff,
        carAnimProgress
      );
    }

    if (trackedRide.status === 'arrived') {
      return {
        lat: trackedRide.dropoff.lat,
        lng: trackedRide.dropoff.lng,
      };
    }

    return null;
  }, [viewMode, driverActiveRide, passengerRide, carAnimProgress]);

  // Automatic passenger-side progression if user stays in Passenger View
  useEffect(() => {
    if (!passengerRide || acceptedByUserAsDriver) return;

    if (passengerRide.status === 'searching') {
      // Pause auto-assignment while user is inspecting Driver View so they can accept manually
      if (viewMode === 'driver') return;

      const timer = window.setTimeout(() => {
        const assignedDriver = pickDriverForCarType(passengerRide.carType);
        setPassengerRide((prev) =>
          prev && prev.status === 'searching'
            ? {
                ...prev,
                status: 'driver_en_route',
                driver: assignedDriver,
              }
            : prev
        );
        setDriverQueue((prev) => prev.filter((o) => o.id !== passengerRide.id));
      }, 4500);

      return () => window.clearTimeout(timer);
    }

    if (passengerRide.status === 'driver_en_route') {
      const timer = window.setTimeout(() => {
        setPassengerRide((prev) =>
          prev && prev.status === 'driver_en_route'
            ? { ...prev, status: 'in_progress' }
            : prev
        );
      }, 6500);
      return () => window.clearTimeout(timer);
    }

    if (passengerRide.status === 'in_progress') {
      const timer = window.setTimeout(() => {
        setPassengerRide((prev) =>
          prev && prev.status === 'in_progress'
            ? { ...prev, status: 'arrived' }
            : prev
        );
      }, 8000);
      return () => window.clearTimeout(timer);
    }
  }, [passengerRide, acceptedByUserAsDriver, viewMode]);

  // Map selection handlers for Passenger Booking
  const handleMapSelectCoords = useCallback(
    (lat: number, lng: number) => {
      if (viewMode !== 'passenger' || passengerRide) return;
      const customLoc = createCustomLocationFromCoords(lat, lng);

      if (pickingMode === 'pickup') {
        setPickup(customLoc);
        setPickingMode(dropoff ? 'none' : 'dropoff');
      } else if (pickingMode === 'dropoff') {
        setDropoff(customLoc);
        setPickingMode('none');
      } else {
        // Smart default when clicking map directly
        if (!pickup) {
          setPickup(customLoc);
        } else {
          setDropoff(customLoc);
        }
      }
    },
    [viewMode, passengerRide, pickingMode, pickup, dropoff]
  );

  const handleSelectLandmark = useCallback(
    (loc: LocationPoint) => {
      if (viewMode !== 'passenger' || passengerRide) return;
      if (pickingMode === 'pickup') {
        setPickup(loc);
        setPickingMode(dropoff ? 'none' : 'dropoff');
      } else if (pickingMode === 'dropoff') {
        setDropoff(loc);
        setPickingMode('none');
      } else if (!pickup) {
        setPickup(loc);
      } else {
        setDropoff(loc);
      }
    },
    [viewMode, passengerRide, pickingMode, pickup, dropoff]
  );

  const handleMarkerDrag = useCallback(
    (type: 'pickup' | 'dropoff', lat: number, lng: number) => {
      if (viewMode !== 'passenger' || passengerRide) return;
      const customLoc = createCustomLocationFromCoords(lat, lng);
      if (type === 'pickup') {
        setPickup(customLoc);
      } else {
        setDropoff(customLoc);
      }
    },
    [viewMode, passengerRide]
  );

  const handleSwapLocations = () => {
    setPickup(dropoff);
    setDropoff(pickup);
  };

  const handleRequestRide = () => {
    if (!pickup || !dropoff) return;
    const distanceKm = calculateRoadDistanceKm(pickup, dropoff);
    const durationMin = calculateEtaMinutes(distanceKm);
    const fareSyp = calculateFareSyp(distanceKm, carType);
    const orderId = `MSH-${Math.floor(1000 + Math.random() * 9000)}`;

    const newOrder: RideOrder = {
      id: orderId,
      passengerName: 'أنت (الراكب)',
      passengerPhone: '0933 000 123',
      pickup,
      dropoff,
      carType,
      distanceKm,
      durationMin,
      fareSyp,
      status: 'searching',
      createdAt: 'الآن',
      isUserOrder: true,
    };

    setPickingMode('none');
    setAcceptedByUserAsDriver(false);
    setPassengerRide(newOrder);
    setDriverQueue((prev) => [newOrder, ...prev.filter((o) => !o.isUserOrder)]);
  };

  const handleCancelPassengerRide = () => {
    if (!passengerRide) return;
    const cancelledId = passengerRide.id;
    setPassengerRide(null);
    setAcceptedByUserAsDriver(false);
    setDriverQueue((prev) => prev.filter((o) => o.id !== cancelledId));
    if (driverActiveRide?.id === cancelledId) {
      setDriverActiveRide(null);
    }
  };

  const handleResetPassengerRide = () => {
    setPassengerRide(null);
    setAcceptedByUserAsDriver(false);
  };

  // Driver View Handlers
  const handleAcceptOrder = (orderId: string) => {
    const order = driverQueue.find((o) => o.id === orderId);
    if (!order) return;

    const acceptedOrder: RideOrder = {
      ...order,
      status: 'driver_en_route',
      driver: ACTIVE_CAPTAIN_PROFILE,
    };

    setDriverQueue((prev) => prev.filter((o) => o.id !== orderId));
    setDriverActiveRide(acceptedOrder);

    // If this order was created by the user in Passenger View, sync it!
    if (order.isUserOrder && passengerRide?.id === order.id) {
      setAcceptedByUserAsDriver(true);
      setPassengerRide(acceptedOrder);
    }
  };

  const handleDeclineOrder = (orderId: string) => {
    setDriverQueue((prev) => prev.filter((o) => o.id !== orderId));
  };

  const handleDriverStartTrip = () => {
    if (!driverActiveRide) return;
    const updated: RideOrder = {
      ...driverActiveRide,
      status: 'in_progress',
    };
    setDriverActiveRide(updated);
    if (updated.isUserOrder && passengerRide?.id === updated.id) {
      setPassengerRide(updated);
    }
  };

  const handleDriverCompleteTrip = () => {
    if (!driverActiveRide) return;
    const updated: RideOrder = {
      ...driverActiveRide,
      status: 'arrived',
    };
    setDriverActiveRide(updated);
    setCompletedTripsCount((c) => c + 1);
    setTodayEarningsSyp((sum) => sum + updated.fareSyp);

    if (updated.isUserOrder && passengerRide?.id === updated.id) {
      setPassengerRide(updated);
    }
  };

  const handleClearCompletedDriverRide = () => {
    setDriverActiveRide(null);
  };

  const handleGenerateSampleOrder = () => {
    const i = Math.floor(Math.random() * LATAKIA_LOCATIONS.length);
    let j = Math.floor(Math.random() * LATAKIA_LOCATIONS.length);
    if (i === j) j = (i + 2) % LATAKIA_LOCATIONS.length;

    const p = LATAKIA_LOCATIONS[i];
    const d = LATAKIA_LOCATIONS[j];
    const randomCar: CarType = Math.random() > 0.45 ? 'ac_modern' : 'economy';
    const dist = calculateRoadDistanceKm(p, d);
    const eta = calculateEtaMinutes(dist);
    const fare = calculateFareSyp(dist, randomCar);

    const sampleOrder: RideOrder = {
      id: `ORD-${Math.floor(2100 + Math.random() * 800)}`,
      passengerName:
        SAMPLE_PASSENGER_NAMES[
          Math.floor(Math.random() * SAMPLE_PASSENGER_NAMES.length)
        ],
      passengerPhone:
        SAMPLE_PHONES[Math.floor(Math.random() * SAMPLE_PHONES.length)],
      pickup: p,
      dropoff: d,
      carType: randomCar,
      distanceKm: dist,
      durationMin: eta,
      fareSyp: fare,
      status: 'searching',
      createdAt: 'الآن',
      isUserOrder: false,
    };

    setDriverQueue((prev) => [...prev, sampleOrder]);
  };

  // Map pins to render depending on current mode
  const mapPickup =
    viewMode === 'driver'
      ? displayedRide?.pickup ?? null
      : passengerRide?.pickup ?? pickup;

  const mapDropoff =
    viewMode === 'driver'
      ? displayedRide?.dropoff ?? null
      : passengerRide?.dropoff ?? dropoff;

  const mapStatus =
    viewMode === 'driver'
      ? driverActiveRide?.status ?? 'idle'
      : passengerRide?.status ?? 'idle';

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        viewMode={viewMode}
        onChangeViewMode={setViewMode}
        pendingOrdersCount={driverQueue.length}
      />

      <main className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Map Section (Top on Mobile, Left/Main Viewport on Desktop RTL) */}
        <section
          aria-label="خريطة مدينة اللاذقية التفاعلية"
          className="order-1 lg:order-2 h-[42vh] min-h-[290px] max-h-[390px] lg:h-full lg:max-h-none lg:flex-1 border-b lg:border-b-0 border-slate-200 relative"
        >
          <LatakiaMap
            pickup={mapPickup}
            dropoff={mapDropoff}
            pickingMode={pickingMode}
            rideStatus={mapStatus}
            driverPosition={driverPosition}
            isInteractivePickingAllowed={
              viewMode === 'passenger' && !passengerRide
            }
            onMapSelectCoords={handleMapSelectCoords}
            onSelectLandmark={handleSelectLandmark}
            onMarkerDrag={handleMarkerDrag}
            onCancelPicking={() => setPickingMode('none')}
          />
        </section>

        {/* Control Panel (Bottom on Mobile, Right Sidebar on Desktop RTL) */}
        <aside className="order-2 lg:order-1 w-full lg:w-[440px] xl:w-[470px] shrink-0 lg:h-full lg:overflow-y-auto lg:border-l border-slate-200 bg-slate-50">
          {viewMode === 'passenger' ? (
            <PassengerView
              pickup={pickup}
              dropoff={dropoff}
              carType={carType}
              pickingMode={pickingMode}
              activeRide={passengerRide}
              onSelectPickup={(loc) => {
                setPickup(loc);
                setPickingMode('none');
              }}
              onSelectDropoff={(loc) => {
                setDropoff(loc);
                setPickingMode('none');
              }}
              onSwapLocations={handleSwapLocations}
              onChangeCarType={setCarType}
              onSetPickingMode={setPickingMode}
              onRequestRide={handleRequestRide}
              onCancelRide={handleCancelPassengerRide}
              onResetRide={handleResetPassengerRide}
              onSwitchToDriverView={() => setViewMode('driver')}
            />
          ) : (
            <DriverView
              pendingOrders={driverQueue}
              activeDriverRide={driverActiveRide}
              completedCount={completedTripsCount}
              todayEarningsSyp={todayEarningsSyp}
              onAcceptOrder={handleAcceptOrder}
              onDeclineOrder={handleDeclineOrder}
              onStartTrip={handleDriverStartTrip}
              onCompleteTrip={handleDriverCompleteTrip}
              onClearCompletedRide={handleClearCompletedDriverRide}
              onGenerateSampleOrder={handleGenerateSampleOrder}
            />
          )}
        </aside>
      </main>
    </div>
  );
}
