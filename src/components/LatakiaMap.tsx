import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Compass, Minus, Navigation, Plus, X } from 'lucide-react';
import { LATAKIA_CENTER, LATAKIA_LOCATIONS } from '../data/latakiaLocations';
import { LatLng, LocationPoint, MapPickingMode, RideStatus } from '../types/ride';

interface LatakiaMapProps {
  pickup: LocationPoint | null;
  dropoff: LocationPoint | null;
  pickingMode: MapPickingMode;
  rideStatus: RideStatus;
  driverPosition: LatLng | null;
  isInteractivePickingAllowed: boolean;
  onMapSelectCoords: (lat: number, lng: number) => void;
  onSelectLandmark: (loc: LocationPoint) => void;
  onMarkerDrag: (type: 'pickup' | 'dropoff', lat: number, lng: number) => void;
  onCancelPicking: () => void;
}

export function LatakiaMap({
  pickup,
  dropoff,
  pickingMode,
  rideStatus,
  driverPosition,
  isInteractivePickingAllowed,
  onMapSelectCoords,
  onSelectLandmark,
  onMarkerDrag,
  onCancelPicking,
}: LatakiaMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pickupMarkerRef = useRef<L.Marker | null>(null);
  const dropoffMarkerRef = useRef<L.Marker | null>(null);
  const driverMarkerRef = useRef<L.Marker | null>(null);
  const routeCasingRef = useRef<L.Polyline | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const landmarksLayerRef = useRef<L.LayerGroup | null>(null);

  const [routeCoords, setRouteCoords] = useState<[number, number][]>([]);

  // Keep latest callbacks in refs so Leaflet event listeners never go stale
  const onMapSelectRef = useRef(onMapSelectCoords);
  const onSelectLandmarkRef = useRef(onSelectLandmark);
  const onMarkerDragRef = useRef(onMarkerDrag);
  const isPickingAllowedRef = useRef(isInteractivePickingAllowed);

  useEffect(() => {
    onMapSelectRef.current = onMapSelectCoords;
  }, [onMapSelectCoords]);

  useEffect(() => {
    onSelectLandmarkRef.current = onSelectLandmark;
  }, [onSelectLandmark]);

  useEffect(() => {
    onMarkerDragRef.current = onMarkerDrag;
  }, [onMarkerDrag]);

  useEffect(() => {
    isPickingAllowedRef.current = isInteractivePickingAllowed;
  }, [isInteractivePickingAllowed]);

  // Initialize Leaflet Map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [LATAKIA_CENTER.lat, LATAKIA_CENTER.lng],
      zoom: 13,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const landmarksLayer = L.layerGroup().addTo(map);
    landmarksLayerRef.current = landmarksLayer;

    LATAKIA_LOCATIONS.forEach((loc) => {
      const marker = L.circleMarker([loc.lat, loc.lng], {
        radius: 5,
        color: '#0f766e',
        weight: 2,
        fillColor: '#ffffff',
        fillOpacity: 0.95,
      });

      marker.bindTooltip(loc.name, {
        direction: 'top',
        offset: [0, -6],
        className: 'meshwari-tooltip',
      });

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        if (isPickingAllowedRef.current) {
          onSelectLandmarkRef.current(loc);
        }
      });

      marker.addTo(landmarksLayer);
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (!isPickingAllowedRef.current) return;
      onMapSelectRef.current(e.latlng.lat, e.latlng.lng);
    });

    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update cursor style when picking on map
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (isInteractivePickingAllowed && pickingMode !== 'none') {
      container.style.cursor = 'crosshair';
    } else {
      container.style.cursor = '';
    }
  }, [isInteractivePickingAllowed, pickingMode]);

  // Fetch road geometry via OSRM with fast fallback to direct line
  useEffect(() => {
    if (!pickup || !dropoff) {
      setRouteCoords([]);
      return;
    }

    const fallbackLine: [number, number][] = [
      [pickup.lat, pickup.lng],
      [dropoff.lat, dropoff.lng],
    ];

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 2400);

    const url = `https://router.project-osrm.org/route/v1/driving/${pickup.lng},${pickup.lat};${dropoff.lng},${dropoff.lat}?overview=full&geometries=geojson`;

    fetch(url, { signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error('OSRM unavailable');
        return res.json();
      })
      .then((data) => {
        const coords: [number, number][] | undefined =
          data?.routes?.[0]?.geometry?.coordinates?.map(
            (pt: [number, number]) => [pt[1], pt[0]] as [number, number]
          );
        if (coords && coords.length >= 2) {
          setRouteCoords(coords);
        } else {
          setRouteCoords(fallbackLine);
        }
      })
      .catch(() => {
        setRouteCoords(fallbackLine);
      })
      .finally(() => {
        window.clearTimeout(timeoutId);
      });

    return () => {
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [pickup?.lat, pickup?.lng, dropoff?.lat, dropoff?.lng]);

  // Render Pickup, Dropoff, and Route Polyline
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear old markers & polylines
    if (pickupMarkerRef.current) {
      pickupMarkerRef.current.remove();
      pickupMarkerRef.current = null;
    }
    if (dropoffMarkerRef.current) {
      dropoffMarkerRef.current.remove();
      dropoffMarkerRef.current = null;
    }
    if (routeCasingRef.current) {
      routeCasingRef.current.remove();
      routeCasingRef.current = null;
    }
    if (routeLineRef.current) {
      routeLineRef.current.remove();
      routeLineRef.current = null;
    }

    const draggable = rideStatus === 'idle' && isInteractivePickingAllowed;

    if (pickup) {
      const pickupIcon = L.divIcon({
        className: 'meshwari-pin-pickup',
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
            <div style="background:#0f766e;color:#ffffff;font-weight:700;font-size:11px;padding:3px 9px;border-radius:8px;white-space:nowrap;box-shadow:0 4px 10px rgba(15,23,42,0.22);border:1.5px solid #ffffff;">
              انطلاق: ${pickup.name}
            </div>
            <div style="width:16px;height:16px;border-radius:9999px;background:#0f766e;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.3);margin-top:3px;"></div>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([pickup.lat, pickup.lng], {
        icon: pickupIcon,
        draggable,
      }).addTo(map);

      if (draggable) {
        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          onMarkerDragRef.current('pickup', pos.lat, pos.lng);
        });
      }

      pickupMarkerRef.current = marker;
    }

    if (dropoff) {
      const dropoffIcon = L.divIcon({
        className: 'meshwari-pin-dropoff',
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
            <div style="background:#b45309;color:#ffffff;font-weight:700;font-size:11px;padding:3px 9px;border-radius:8px;white-space:nowrap;box-shadow:0 4px 10px rgba(15,23,42,0.22);border:1.5px solid #ffffff;">
              وصول: ${dropoff.name}
            </div>
            <div style="width:16px;height:16px;border-radius:4px;background:#d97706;border:3px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.3);margin-top:3px;"></div>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const marker = L.marker([dropoff.lat, dropoff.lng], {
        icon: dropoffIcon,
        draggable,
      }).addTo(map);

      if (draggable) {
        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          onMarkerDragRef.current('dropoff', pos.lat, pos.lng);
        });
      }

      dropoffMarkerRef.current = marker;
    }

    if (pickup && dropoff) {
      const pathCoords: [number, number][] =
        routeCoords.length >= 2
          ? routeCoords
          : [
              [pickup.lat, pickup.lng],
              [dropoff.lat, dropoff.lng],
            ];

      routeCasingRef.current = L.polyline(pathCoords, {
        color: '#ffffff',
        weight: 8,
        opacity: 0.9,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map);

      routeLineRef.current = L.polyline(pathCoords, {
        color: '#0f766e',
        weight: 4.5,
        opacity: 0.95,
        dashArray: routeCoords.length > 2 ? undefined : '8, 8',
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(map);

      const bounds = L.latLngBounds(pathCoords);
      map.fitBounds(bounds, { padding: [56, 56], maxZoom: 15, animate: true });
    } else if (pickup) {
      map.setView([pickup.lat, pickup.lng], 14, { animate: true });
    } else if (dropoff) {
      map.setView([dropoff.lat, dropoff.lng], 14, { animate: true });
    }
  }, [pickup, dropoff, routeCoords, rideStatus, isInteractivePickingAllowed]);

  // Render & animate live Driver Car marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!driverPosition) {
      if (driverMarkerRef.current) {
        driverMarkerRef.current.remove();
        driverMarkerRef.current = null;
      }
      return;
    }

    if (driverMarkerRef.current) {
      driverMarkerRef.current.setLatLng([driverPosition.lat, driverPosition.lng]);
    } else {
      const carIcon = L.divIcon({
        className: 'meshwari-car-marker',
        html: `
          <div style="transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:9999px;background:#0f172a;border:3px solid #ffffff;box-shadow:0 6px 14px rgba(15,23,42,0.35);color:#ffffff;">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/>
              <circle cx="7" cy="17" r="2"/>
              <path d="M9 17h6"/>
              <circle cx="17" cy="17" r="2"/>
            </svg>
          </div>
        `,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      driverMarkerRef.current = L.marker([driverPosition.lat, driverPosition.lng], {
        icon: carIcon,
        zIndexOffset: 500,
      }).addTo(map);
    }
  }, [driverPosition]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    if (pickup && dropoff) {
      const bounds = L.latLngBounds([
        [pickup.lat, pickup.lng],
        [dropoff.lat, dropoff.lng],
      ]);
      map.fitBounds(bounds, { padding: [56, 56], maxZoom: 15, animate: true });
    } else {
      map.setView([LATAKIA_CENTER.lat, LATAKIA_CENTER.lng], 13, { animate: true });
    }
  };

  const handleZoom = (delta: number) => {
    const map = mapRef.current;
    if (!map) return;
    map.setZoom(map.getZoom() + delta);
  };

  return (
    <div className="relative w-full h-full min-h-[300px] bg-slate-200 overflow-hidden">
      <div ref={containerRef} className="w-full h-full" />

      {/* Active Map Picking Instruction Banner */}
      {isInteractivePickingAllowed && pickingMode !== 'none' && (
        <div className="absolute top-3 inset-x-3 sm:inset-x-auto sm:right-4 z-[450] flex items-center justify-between gap-3 bg-slate-900/95 text-white px-4 py-2.5 rounded-xl shadow-lg backdrop-blur-sm max-w-md">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium">
            <Navigation className="w-4 h-4 text-teal-400 shrink-0" />
            <span>
              {pickingMode === 'pickup'
                ? 'انقر على الخريطة أو على أي حي لتحديد نقطة الانطلاق'
                : 'انقر على الخريطة أو على أي حي لتحديد نقطة الوصول'}
            </span>
          </div>
          <button
            type="button"
            onClick={onCancelPicking}
            aria-label="إغلاق التحديد من الخريطة"
            className="min-w-[32px] min-h-[32px] rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Map Floating Controls */}
      <div className="absolute bottom-4 left-3 sm:left-4 z-[450] flex flex-col gap-2">
        <button
          type="button"
          onClick={handleRecenter}
          title="إعادة التمركز على اللاذقية"
          aria-label="إعادة التمركز على اللاذقية"
          className="w-11 h-11 rounded-xl bg-white/95 hover:bg-white text-slate-800 border border-slate-200 shadow-md flex items-center justify-center transition-colors cursor-pointer"
        >
          <Compass className="w-5 h-5 text-teal-700" />
        </button>

        <div className="flex flex-col rounded-xl bg-white/95 border border-slate-200 shadow-md overflow-hidden">
          <button
            type="button"
            onClick={() => handleZoom(1)}
            aria-label="تكبير الخريطة"
            className="w-11 h-11 hover:bg-slate-50 text-slate-800 flex items-center justify-center border-b border-slate-200 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoom(-1)}
            aria-label="تصغير الخريطة"
            className="w-11 h-11 hover:bg-slate-50 text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Subtle Map Legend (bottom-right) */}
      <div className="hidden sm:flex absolute bottom-4 right-4 z-[450] items-center gap-3 bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl px-3.5 py-2 shadow-sm text-xs text-slate-700 font-medium">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-teal-700 inline-block" />
          <span>الانطلاق</span>
        </span>
        <span className="text-slate-300" aria-hidden="true">
          |
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" />
          <span>الوصول</span>
        </span>
        <span className="text-slate-300" aria-hidden="true">
          |
        </span>
        <span className="text-slate-500">اسحب العلامات للتعديل</span>
      </div>
    </div>
  );
}
