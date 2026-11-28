import { Car, CheckCircle2, Flag, Search } from 'lucide-react';
import { RideStatus } from '../types/ride';

interface RideStatusTrackerProps {
  status: RideStatus;
}

const STEPS: {
  key: Exclude<RideStatus, 'idle'>;
  label: string;
  Icon: typeof Search;
}[] = [
  { key: 'searching', label: 'جاري البحث عن سائق', Icon: Search },
  { key: 'driver_en_route', label: 'السائق في الطريق إليك', Icon: Car },
  { key: 'in_progress', label: 'بدأت الرحلة', Icon: Flag },
  { key: 'arrived', label: 'تم الوصول', Icon: CheckCircle2 },
];

export function RideStatusTracker({ status }: RideStatusTrackerProps) {
  const currentIdx = STEPS.findIndex((s) => s.key === status);
  const activeIndex = currentIdx === -1 ? 0 : currentIdx;
  const progressPercent = ((activeIndex + 1) / STEPS.length) * 100;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
        <span>حالة الرحلة الحالية</span>
        <span className="tabular-nums text-teal-800">
          المرحلة {activeIndex + 1} من {STEPS.length}
        </span>
      </div>

      {/* Continuous Progress Track */}
      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-teal-700 rounded-full transition-all duration-300 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* 4 Stage Steps */}
      <div className="grid grid-cols-4 gap-1.5 pt-1">
        {STEPS.map((step, idx) => {
          const isCompleted = idx < activeIndex;
          const isCurrent = idx === activeIndex;
          const StepIcon = step.Icon;

          return (
            <div
              key={step.key}
              className={`flex flex-col items-center text-center p-2 rounded-xl border transition-colors ${
                isCurrent
                  ? 'bg-teal-50/90 border-teal-600 text-teal-900'
                  : isCompleted
                  ? 'bg-slate-50 border-slate-200 text-teal-800'
                  : 'bg-white border-slate-100 text-slate-400'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center mb-1.5 ${
                  isCurrent
                    ? 'bg-teal-700 text-white'
                    : isCompleted
                    ? 'bg-teal-100 text-teal-800'
                    : 'bg-slate-100 text-slate-400'
                }`}
              >
                <StepIcon className="w-3.5 h-3.5" />
              </div>
              <span className="text-[11px] leading-tight font-semibold">
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
