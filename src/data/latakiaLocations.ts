import { CarType, LatLng, LocationPoint } from '../types/ride';

export const LATAKIA_CENTER: LatLng = {
  lat: 35.5205,
  lng: 35.7855,
};

export const LATAKIA_LOCATIONS: LocationPoint[] = [
  {
    id: 'ziraa',
    name: 'الزراعة',
    area: 'دوار الزراعة · مركز المدينة',
    lat: 35.5245,
    lng: 35.7926,
  },
  {
    id: 'mashrou7',
    name: 'المشروع السابع',
    area: 'شارع المطاعم · شمال غرب اللاذقية',
    lat: 35.5372,
    lng: 35.7745,
  },
  {
    id: 'corniche_south',
    name: 'الكورنيش الجنوبي',
    area: 'الواجهة البحرية · المسبح الشعبي',
    lat: 35.5078,
    lng: 35.7731,
  },
  {
    id: 'salibeh',
    name: 'الصليبة',
    area: 'ساحة الصليبة · الأحياء القديمة',
    lat: 35.5186,
    lng: 35.7797,
  },
  {
    id: 'raml_south',
    name: 'الرمل الجنوبي',
    area: 'جنوب المدينة · شاطئ الرمل',
    lat: 35.5015,
    lng: 35.7845,
  },
  {
    id: 'awqaf',
    name: 'الأوقاف',
    area: 'مشروع الأوقاف · الشارع الأمريكي',
    lat: 35.5210,
    lng: 35.7848,
  },
  {
    id: 'sheikh_daher',
    name: 'الشيخ ضاهر',
    area: 'ساحة الشيخ ضاهر · وسط المدينة',
    lat: 35.5177,
    lng: 35.7834,
  },
  {
    id: 'tishreen_uni',
    name: 'جامعة تشرين',
    area: 'البوابة الرئيسية · شرق اللاذقية',
    lat: 35.5236,
    lng: 35.8078,
  },
  {
    id: 'blue_beach',
    name: 'الشاطئ الأزرق',
    area: 'طريق أوغاريت · الساحل الشمالي',
    lat: 35.5528,
    lng: 35.7448,
  },
  {
    id: 'mashrou10',
    name: 'المشروع العاشر',
    area: 'أوتوستراد الثورة · شمال المدينة',
    lat: 35.5385,
    lng: 35.7895,
  },
  {
    id: 'haroun',
    name: 'دوار هارون',
    area: 'المدخل الشرقي للاذقية',
    lat: 35.5295,
    lng: 35.8021,
  },
  {
    id: 'jableh',
    name: 'جبلة',
    area: 'الساحة العامة · ريف اللاذقية الجنوبي',
    lat: 35.3622,
    lng: 35.9277,
  },
  {
    id: 'kessab',
    name: 'كسب',
    area: 'المصيف الجبلي · ريف اللاذقية الشمالي',
    lat: 35.9250,
    lng: 35.9890,
  },
];

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateStraightDistanceKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sinDLng * sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return R * c;
}

export function calculateRoadDistanceKm(a: LatLng, b: LatLng): number {
  const straight = calculateStraightDistanceKm(a, b);
  if (straight < 0.05) return 0.5;
  // Account for Latakia urban street grid or coastal/mountain winding roads
  const windingFactor = straight > 18 ? 1.35 : 1.26;
  const roadKm = Math.max(0.8, straight * windingFactor);
  return Math.round(roadKm * 10) / 10;
}

export function calculateEtaMinutes(distanceKm: number): number {
  // Average urban speed in Latakia ~25 km/h; highway/mountain route ~46 km/h
  const avgSpeedKmh = distanceKm > 15 ? 46 : 25;
  const rawMinutes = (distanceKm / avgSpeedKmh) * 60 + 2;
  return Math.max(3, Math.round(rawMinutes));
}

export function calculateFareSyp(distanceKm: number, carType: CarType): number {
  const baseFare = carType === 'economy' ? 6000 : 10000;
  const perKm = carType === 'economy' ? 3500 : 5000;
  const raw = baseFare + distanceKm * perKm;
  return Math.round(raw / 500) * 500;
}

export function formatSyp(amount: number): string {
  return `${amount.toLocaleString('en-US')} ل.س`;
}

export function createCustomLocationFromCoords(lat: number, lng: number): LocationPoint {
  let nearest = LATAKIA_LOCATIONS[0];
  let minDist = Infinity;

  for (const loc of LATAKIA_LOCATIONS) {
    const d = calculateStraightDistanceKm({ lat, lng }, loc);
    if (d < minDist) {
      minDist = d;
      nearest = loc;
    }
  }

  const label =
    minDist <= 1.8
      ? `بالقرب من ${nearest.name}`
      : minDist <= 8
      ? `نقطة في محيط ${nearest.name}`
      : 'نقطة محددة على الخريطة';

  return {
    id: `custom-${lat.toFixed(4)}-${lng.toFixed(4)}`,
    name: label,
    area: `${lat.toFixed(4)}° N · ${lng.toFixed(4)}° E`,
    lat,
    lng,
    isCustom: true,
  };
}
