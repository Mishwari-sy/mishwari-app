import { useState } from 'react';
import {
  ArrowUpDown,
  Banknote,
  Car,
  Check,
  Clock,
  Copy,
  Crosshair,
  MapPin,
  Phone,
  RotateCcw,
  Route,
  Snowflake,
  Star,
  UserCheck,
  X,
} from 'lucide-react';
import {
  LATAKIA_LOCATIONS,
  calculateEtaMinutes,
  calculateFareSyp,
  calculateRoadDistanceKm,
  formatSyp,
} from '../data/latakiaLocations';
import {
  CarType,
  LocationPoint,
  MapPickingMode,
  RideOrder,
} from '../types/ride';
import { RideStatusTracker } from './RideStatusTracker';

interface PassengerViewProps {
  pickup: LocationPoint | null;
  dropoff: LocationPoint | null;
  carType: CarType;
  pickingMode: MapPickingMode;
  activeRide: RideOrder | null;
  onSelectPickup: (loc: LocationPoint) => void;
  onSelectDropoff: (loc: LocationPoint) => void;
  onSwapLocations: () => void;
  onChangeCarType: (carType: CarType) => void;
  onSetPickingMode: (mode: MapPickingMode) => void;
  onRequestRide: () => void;
  onCancelRide: () => void;
  onResetRide: () => void;
  onSwitchToDriverView: () => void;
}

const QUICK_DESTINATIONS = [
  'tishreen_uni',
  'mashrou7',
  'corniche_south',
  'sheikh_daher',
  'ziraa',
  'kessab',
  'jableh',
];

export function PassengerView({
  pickup,
  dropoff,
  carType,
  pickingMode,
  activeRide,
  onSelectPickup,
  onSelectDropoff,
  onSwapLocations,
  onChangeCarType,
  onSetPickingMode,
  onRequestRide,
  onCancelRide,
  onResetRide,
  onSwitchToDriverView,
}: PassengerViewProps) {
  const [copiedPhone, setCopiedPhone] = useState(false);

  const hasBothPoints = Boolean(pickup && dropoff);
  const distanceKm =
    pickup && dropoff ? calculateRoadDistanceKm(pickup, dropoff) : 0;
  const durationMin =
    pickup && dropoff ? calculateEtaMinutes(distanceKm) : 0;
  const economyFare =
    pickup && dropoff ? calculateFareSyp(distanceKm, 'economy') : 0;
  const acFare =
    pickup && dropoff ? calculateFareSyp(distanceKm, 'ac_modern') : 0;

  const handleDropdownChange = (
    type: 'pickup' | 'dropoff',
    locationId: string
  ) => {
    const found = LATAKIA_LOCATIONS.find((l) => l.id === locationId);
    if (!found) return;
    if (type === 'pickup') {
      onSelectPickup(found);
    } else {
      onSelectDropoff(found);
    }
  };

  const handleCopyPhone = (phone: string) => {
    navigator.clipboard?.writeText(phone).catch(() => {});
    setCopiedPhone(true);
    window.setTimeout(() => setCopiedPhone(false), 1800);
  };

  // Active Ride Tracking Screen
  if (activeRide) {
    const driver = activeRide.driver;

    return (
      <div className="p-4 sm:p-5 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900">
              {activeRide.status === 'searching' && 'نبحث لك عن أقرب كابتن'}
              {activeRide.status === 'driver_en_route' && 'الكابتن في طريقه إليك'}
              {activeRide.status === 'in_progress' && 'رحلتك قيد التنفيذ الآن'}
              {activeRide.status === 'arrived' && 'وصلت بالسلامة!'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
              رقم الطلب #{activeRide.id} · الدفع نقداً (كاش)
            </p>
          </div>
        </div>

        {/* 4-Stage Progress Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <RideStatusTracker status={activeRide.status} />
        </div>

        {/* Searching Helper Banner */}
        {activeRide.status === 'searching' && (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
            <p className="text-sm text-slate-700 leading-relaxed">
              تم إرسال طلبك إلى السائقين القريبين في اللاذقية. يمكنك الانتظار
              لحظات للقبول التلقائي، أو تجربة قبول الطلب بنفسك الآن.
            </p>
            <button
              type="button"
              onClick={onSwitchToDriverView}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              الانتقال إلى واجهة السائق لقبول الطلب
            </button>
          </div>
        )}

        {/* Assigned Driver Info Card */}
        {driver && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-200 text-teal-800 flex items-center justify-center shrink-0">
                  <UserCheck className="w-6 h-6" />
                </div>
                <div>
                  <div className="font-display text-base font-bold text-slate-900">
                    {driver.name}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5 tabular-nums">
                    <span className="flex items-center gap-1 text-amber-600 font-semibold">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      {driver.rating}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{driver.tripsCount} رحلة</span>
                  </div>
                </div>
              </div>

              <div className="text-left">
                <div className="text-[11px] text-slate-500">رقم اللوحة</div>
                <div className="font-display text-sm font-bold text-slate-900 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 mt-0.5 tabular-nums">
                  {driver.plateNumber}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-50 rounded-xl p-3">
                <div className="text-xs text-slate-500">نوع السيارة</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {driver.carModel}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  اللون: {driver.carColor}
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl p-3">
                <div className="text-xs text-slate-500">رقم هاتف السائق</div>
                <div
                  dir="ltr"
                  className="font-semibold text-slate-900 mt-0.5 tabular-nums text-right"
                >
                  {driver.phone}
                </div>
                <div className="flex items-center gap-2 mt-1.5">
                  <a
                    href={`tel:${driver.phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>اتصال</span>
                  </a>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyPhone(driver.phone)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    {copiedPhone ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-teal-700" />
                        <span className="text-teal-700">تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Route & Fare Breakdown */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
          <div className="space-y-2.5 text-sm">
            <div className="flex items-start gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-teal-700 mt-1.5 shrink-0" />
              <div>
                <div className="text-xs text-slate-500">نقطة الانطلاق</div>
                <div className="font-semibold text-slate-900">
                  {activeRide.pickup.name}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 mt-1.5 shrink-0" />
              <div>
                <div className="text-xs text-slate-500">نقطة الوصول</div>
                <div className="font-semibold text-slate-900">
                  {activeRide.dropoff.name}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-sm">
            <div className="flex items-center gap-3 text-slate-600 tabular-nums">
              <span>{activeRide.distanceKm} كم</span>
              <span aria-hidden="true">·</span>
              <span>{activeRide.durationMin} دقيقة</span>
            </div>
            <div className="font-display text-base font-extrabold text-teal-800 tabular-nums">
              {formatSyp(activeRide.fareSyp)}
            </div>
          </div>
        </div>

        {/* Actions */}
        {(activeRide.status === 'searching' ||
          activeRide.status === 'driver_en_route') && (
          <button
            type="button"
            onClick={onCancelRide}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>إلغاء الطلب</span>
          </button>
        )}

        {activeRide.status === 'arrived' && (
          <button
            type="button"
            onClick={onResetRide}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
          >
            <RotateCcw className="w-4 h-4" />
            <span>حجز مشوار جديد</span>
          </button>
        )}
      </div>
    );
  }

  // Booking Configuration Screen
  return (
    <div className="p-4 sm:p-5 space-y-5">
      <div>
        <h1 className="font-display text-xl font-bold text-slate-900">
          لوين رايح باللاذقية؟
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          حدد نقطة الانطلاق والوصول من القائمة أو بالنقر مباشرة على الخريطة
        </p>
      </div>

      {/* Pickup & Dropoff Selector Block */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
        {/* Pickup */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="pickup-select"
              className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-teal-700 inline-block" />
              <span>نقطة الانطلاق</span>
            </label>
            <button
              type="button"
              onClick={() =>
                onSetPickingMode(pickingMode === 'pickup' ? 'none' : 'pickup')
              }
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                pickingMode === 'pickup'
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>
                {pickingMode === 'pickup' ? 'انقر على الخريطة' : 'من الخريطة'}
              </span>
            </button>
          </div>

          <div className="relative">
            <select
              id="pickup-select"
              value={pickup && !pickup.isCustom ? pickup.id : ''}
              onChange={(e) => handleDropdownChange('pickup', e.target.value)}
              className="w-full min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            >
              <option value="" disabled>
                {pickup?.isCustom
                  ? `${pickup.name} (محددة على الخريطة)`
                  : 'اختر حي أو منطقة الانطلاق...'}
              </option>
              {LATAKIA_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} — {loc.area}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Swap Divider */}
        <div className="flex items-center gap-3">
          <div className="h-px bg-slate-100 flex-1" />
          <button
            type="button"
            onClick={onSwapLocations}
            disabled={!pickup && !dropoff}
            title="تبديل الانطلاق والوصول"
            aria-label="تبديل نقطة الانطلاق ونقطة الوصول"
            className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowUpDown className="w-4 h-4" />
          </button>
          <div className="h-px bg-slate-100 flex-1" />
        </div>

        {/* Dropoff */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="dropoff-select"
              className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
            >
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" />
              <span>نقطة الوصول</span>
            </label>
            <button
              type="button"
              onClick={() =>
                onSetPickingMode(
                  pickingMode === 'dropoff' ? 'none' : 'dropoff'
                )
              }
              className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                pickingMode === 'dropoff'
                  ? 'bg-amber-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>
                {pickingMode === 'dropoff' ? 'انقر على الخريطة' : 'من الخريطة'}
              </span>
            </button>
          </div>

          <div className="relative">
            <select
              id="dropoff-select"
              value={dropoff && !dropoff.isCustom ? dropoff.id : ''}
              onChange={(e) => handleDropdownChange('dropoff', e.target.value)}
              className="w-full min-h-[44px] bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600 focus:border-transparent"
            >
              <option value="" disabled>
                {dropoff?.isCustom
                  ? `${dropoff.name} (محددة على الخريطة)`
                  : 'اختر الوجهة في اللاذقية أو ريفها...'}
              </option>
              {LATAKIA_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} — {loc.area}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Quick Destination Buttons */}
        <div className="pt-2">
          <div className="text-[11px] font-medium text-slate-500 mb-2">
            وجهات شائعة (اختر الوجهة بنقرة واحدة):
          </div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_DESTINATIONS.map((id) => {
              const loc = LATAKIA_LOCATIONS.find((l) => l.id === id);
              if (!loc) return null;
              const isSelected = dropoff?.id === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => onSelectDropoff(loc)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  {loc.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Distance, ETA & Vehicle Type Selection */}
      {hasBothPoints ? (
        <div className="space-y-4">
          {/* Distance & ETA Bar */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-800 flex items-center justify-center shrink-0">
                <Route className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500">المسافة التقريبية</div>
                <div className="font-display text-base font-bold text-slate-900 tabular-nums">
                  {distanceKm} كم
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-3.5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500">الوقت المتوقع</div>
                <div className="font-display text-base font-bold text-slate-900 tabular-nums">
                  {durationMin} دقيقة
                </div>
              </div>
            </div>
          </div>

          {/* Vehicle Options */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>اختر نوع السيارة</span>
              <span className="flex items-center gap-1 text-slate-500 font-normal">
                <Banknote className="w-3.5 h-3.5 text-teal-700" />
                <span>الدفع نقداً (كاش)</span>
              </span>
            </div>

            {/* Option 1: Standard Economy */}
            <button
              type="button"
              onClick={() => onChangeCarType('economy')}
              className={`w-full text-right p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                carType === 'economy'
                  ? 'bg-teal-50/70 border-teal-700 ring-1 ring-teal-700'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    carType === 'economy'
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <Car className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display text-sm sm:text-base font-bold text-slate-900">
                    سيارة عادية اقتصادية
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    كيا ريو أو سابا · مناسبة للتنقل اليومي
                  </div>
                </div>
              </div>

              <div className="text-left shrink-0">
                <div className="font-display text-base font-extrabold text-slate-900 tabular-nums">
                  {formatSyp(economyFare)}
                </div>
                <div className="text-[11px] text-slate-500">كاش</div>
              </div>
            </button>

            {/* Option 2: Modern AC */}
            <button
              type="button"
              onClick={() => onChangeCarType('ac_modern')}
              className={`w-full text-right p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                carType === 'ac_modern'
                  ? 'bg-teal-50/70 border-teal-700 ring-1 ring-teal-700'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                    carType === 'ac_modern'
                      ? 'bg-teal-700 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  <Snowflake className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display text-sm sm:text-base font-bold text-slate-900">
                    سيارة مكيفة حديثة
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    هيونداي أكسنت أو سيراتو · تكييف وراحة أعلى
                  </div>
                </div>
              </div>

              <div className="text-left shrink-0">
                <div className="font-display text-base font-extrabold text-slate-900 tabular-nums">
                  {formatSyp(acFare)}
                </div>
                <div className="text-[11px] text-slate-500">كاش</div>
              </div>
            </button>
          </div>

          {/* Primary Request Ride Button */}
          <button
            type="button"
            onClick={onRequestRide}
            className="w-full min-h-[50px] px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 active:scale-[0.99] text-white font-display text-base font-bold shadow-md shadow-teal-900/10 transition-all cursor-pointer"
          >
            اطلب سيارة الآن
          </button>
        </div>
      ) : (
        <div className="bg-slate-100/80 border border-slate-200 rounded-2xl p-4 flex items-center gap-3 text-sm text-slate-600">
          <MapPin className="w-5 h-5 text-teal-700 shrink-0" />
          <span>
            اختر نقطة الانطلاق ونقطة الوصول لحساب المسافة والتكلفة بالليرة
            السورية فوراً.
          </span>
        </div>
      )}
    </div>
  );
}
