import {
  Banknote,
  Car,
  CheckCircle2,
  Clock,
  Navigation,
  Phone,
  Plus,
  Route,
  Snowflake,
  User,
  X,
} from 'lucide-react';
import { ACTIVE_CAPTAIN_PROFILE } from '../data/drivers';
import { formatSyp } from '../data/latakiaLocations';
import { RideOrder } from '../types/ride';
import { RideStatusTracker } from './RideStatusTracker';

interface DriverViewProps {
  pendingOrders: RideOrder[];
  activeDriverRide: RideOrder | null;
  completedCount: number;
  todayEarningsSyp: number;
  onAcceptOrder: (orderId: string) => void;
  onDeclineOrder: (orderId: string) => void;
  onStartTrip: () => void;
  onCompleteTrip: () => void;
  onClearCompletedRide: () => void;
  onGenerateSampleOrder: () => void;
}

export function DriverView({
  pendingOrders,
  activeDriverRide,
  completedCount,
  todayEarningsSyp,
  onAcceptOrder,
  onDeclineOrder,
  onStartTrip,
  onCompleteTrip,
  onClearCompletedRide,
  onGenerateSampleOrder,
}: DriverViewProps) {
  return (
    <div className="p-4 sm:p-5 space-y-5">
      {/* Captain Profile & Daily Summary */}
      <div className="bg-slate-900 text-white rounded-2xl p-4 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-teal-600/25 border border-teal-400/30 text-teal-300 flex items-center justify-center shrink-0">
              <Car className="w-6 h-6" />
            </div>
            <div>
              <h1 className="font-display text-base sm:text-lg font-bold">
                {ACTIVE_CAPTAIN_PROFILE.name}
              </h1>
              <p className="text-xs text-slate-300 mt-0.5">
                {ACTIVE_CAPTAIN_PROFILE.carModel} ·{' '}
                {ACTIVE_CAPTAIN_PROFILE.plateNumber}
              </p>
            </div>
          </div>

          <span className="text-xs font-semibold text-teal-300 whitespace-nowrap">
            متصل · اللاذقية
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10">
          <div>
            <div className="text-xs text-slate-400">الرحلات المنجزة اليوم</div>
            <div className="font-display text-lg font-bold tabular-nums mt-0.5">
              {completedCount} رحلة
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">أرباح الكاش اليوم</div>
            <div className="font-display text-lg font-bold text-teal-300 tabular-nums mt-0.5">
              {formatSyp(todayEarningsSyp)}
            </div>
          </div>
        </div>
      </div>

      {/* Active Driver Ride Workflow */}
      {activeDriverRide ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900">
              الرحلة الجارية
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              #{activeDriverRide.id}
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <RideStatusTracker status={activeDriverRide.status} />
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
            {/* Passenger Header */}
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-display text-sm sm:text-base font-bold text-slate-900">
                    {activeDriverRide.passengerName}
                  </div>
                  <div
                    dir="ltr"
                    className="text-xs text-slate-500 tabular-nums text-right"
                  >
                    {activeDriverRide.passengerPhone}
                  </div>
                </div>
              </div>

              <a
                href={`tel:${activeDriverRide.passengerPhone.replace(/\s+/g, '')}`}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>اتصال بالراكب</span>
              </a>
            </div>

            {/* Route Details */}
            <div className="space-y-2.5 text-sm">
              <div className="flex items-start gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-700 mt-1.5 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500">موقع استلام الراكب</div>
                  <div className="font-semibold text-slate-900">
                    {activeDriverRide.pickup.name}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 mt-1.5 shrink-0" />
                <div>
                  <div className="text-xs text-slate-500">وجهة الوصول</div>
                  <div className="font-semibold text-slate-900">
                    {activeDriverRide.dropoff.name}
                  </div>
                </div>
              </div>
            </div>

            {/* Metrics & Fare */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3 text-xs text-slate-600 tabular-nums">
                <span>{activeDriverRide.distanceKm} كم</span>
                <span aria-hidden="true">·</span>
                <span>{activeDriverRide.durationMin} دقيقة</span>
              </div>
              <div className="font-display text-base font-extrabold text-teal-800 tabular-nums">
                {formatSyp(activeDriverRide.fareSyp)} (كاش)
              </div>
            </div>
          </div>

          {/* Driver Lifecycle Action Button */}
          {activeDriverRide.status === 'driver_en_route' && (
            <button
              type="button"
              onClick={onStartTrip}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-display text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
            >
              <Navigation className="w-4 h-4" />
              <span>وصلت إلى الراكب — ابدأ الرحلة</span>
            </button>
          )}

          {activeDriverRide.status === 'in_progress' && (
            <button
              type="button"
              onClick={onCompleteTrip}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-display text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
            >
              <CheckCircle2 className="w-5 h-5" />
              <span>تأكيد الوصول وإنهاء الرحلة (كاش)</span>
            </button>
          )}

          {activeDriverRide.status === 'arrived' && (
            <button
              type="button"
              onClick={onClearCompletedRide}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-display text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>العودة لاستقبال طلبات جديدة</span>
            </button>
          )}
        </div>
      ) : (
        /* Incoming Requests Queue */
        <div className="space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                طلبات التوصيل الواردة
              </h2>
              <p className="text-xs text-slate-500">
                اقبل أي طلب لعرض مساره على الخريطة وتجربة التوصيل
              </p>
            </div>
            <span className="tabular-nums text-xs font-bold text-teal-800">
              {pendingOrders.length} طلبات
            </span>
          </div>

          {pendingOrders.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-3">
              <p className="text-sm text-slate-600">
                لا توجد طلبات معلقة حالياً في منطقتك.
              </p>
              <button
                type="button"
                onClick={onGenerateSampleOrder}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>محاكاة طلب راكب جديد في اللاذقية</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingOrders.map((order) => (
                <div
                  key={order.id}
                  className={`bg-white rounded-2xl p-4 space-y-3.5 border transition-colors ${
                    order.isUserOrder
                      ? 'border-teal-600 ring-1 ring-teal-600/20'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-slate-900">
                        {order.passengerName}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-xs text-slate-500">
                        {order.createdAt}
                      </span>
                    </div>

                    {order.isUserOrder && (
                      <span className="text-[11px] font-bold text-teal-800">
                        طلبك من واجهة الراكب
                      </span>
                    )}
                  </div>

                  {/* Route */}
                  <div className="space-y-2 text-sm bg-slate-50 rounded-xl p-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-teal-700 shrink-0" />
                      <span className="text-slate-500 text-xs shrink-0">
                        من:
                      </span>
                      <span className="font-semibold text-slate-900 truncate">
                        {order.pickup.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-sm bg-amber-600 shrink-0" />
                      <span className="text-slate-500 text-xs shrink-0">
                        إلى:
                      </span>
                      <span className="font-semibold text-slate-900 truncate">
                        {order.dropoff.name}
                      </span>
                    </div>
                  </div>

                  {/* Meta & Fare */}
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <div className="flex items-center gap-2.5 tabular-nums">
                      <span className="flex items-center gap-1">
                        <Route className="w-3.5 h-3.5 text-slate-400" />
                        {order.distanceKm} كم
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {order.durationMin} د
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="flex items-center gap-1">
                        {order.carType === 'ac_modern' ? (
                          <>
                            <Snowflake className="w-3.5 h-3.5 text-teal-700" />
                            <span>مكيفة</span>
                          </>
                        ) : (
                          <>
                            <Car className="w-3.5 h-3.5 text-slate-500" />
                            <span>عادية</span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="font-display text-sm sm:text-base font-extrabold text-teal-800 flex items-center gap-1 tabular-nums">
                      <Banknote className="w-4 h-4 shrink-0" />
                      <span>{formatSyp(order.fareSyp)}</span>
                    </div>
                  </div>

                  {/* Accept / Decline */}
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onAcceptOrder(order.id)}
                      className="col-span-2 min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold transition-colors cursor-pointer"
                    >
                      قبول الطلب
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeclineOrder(order.id)}
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-sm font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                      <span>تجاهل</span>
                    </button>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={onGenerateSampleOrder}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-dashed border-slate-300 hover:border-teal-600 hover:bg-teal-50/40 text-slate-600 hover:text-teal-800 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة طلب تجريبي جديد في اللاذقية</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
