import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl =  'https://vqqxartsjdipqazhceco.supabase.co';
const supabaseKey = 'sb_publishable_OpXKBCTqhEyrc3J4OZ-PmA_yOkB5iif';
const supabase = createClient(supabaseUrl, supabaseKey);

const LATAKIA_LOCATIONS = [
  { name: 'ساحة الشيخ ضاهر', lat: 35.5208, lng: 35.7811 },
  { name: 'الزراعة - دوار الزراعة', lat: 35.5292, lng: 35.7956 },
  { name: 'المشروع السابع', lat: 35.5415, lng: 35.7885 },
  { name: 'الكورنيش الجنوبي', lat: 35.5125, lng: 35.7765 },
  { name: 'الكورنيش الغربي', lat: 35.5260, lng: 35.7680 },
  { name: 'الصليبة', lat: 35.5245, lng: 35.7755 },
  { name: 'الأوقاف / شارع 8 آذار', lat: 35.5230, lng: 35.7840 },
  { name: 'مشروع الصليبة', lat: 35.5335, lng: 35.7810 },
  { name: 'دوار الأزهري', lat: 35.5480, lng: 35.7920 },
  { name: 'جامعة تشرين (البوابة الرئيسية)', lat: 35.5250, lng: 35.8035 },
  { name: 'الرمل الجنوبي', lat: 35.5050, lng: 35.7890 },
  { name: 'أوتوستراد الثورة', lat: 35.5350, lng: 35.7930 },
];

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(1.2, Number((R * c * 1.3).toFixed(1)));
}

export default function App() {
  const [role, setRole] = useState<'passenger' | 'driver' | 'admin'>('passenger');
  const [settings, setSettings] = useState({ base_fare: 50, per_km_rate: 30, per_min_rate: 5, ac_multiplier: 1.4 });
  const [drivers, setDrivers] = useState<any[]>([]);
  const [rides, setRides] = useState<any[]>([]);

  const [passengerName, setPassengerName] = useState('زبون مشواري');
  const [passengerPhone, setPassengerPhone] = useState('0999000000');
  const [pickup, setPickup] = useState(LATAKIA_LOCATIONS[0]);
  const [dropoff, setDropoff] = useState(LATAKIA_LOCATIONS[2]);
  const [carType, setCarType] = useState<'economy' | 'ac'>('economy');
  const [useGps, setUseGps] = useState(false);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [loadingMsg, setLoadingMsg] = useState('');

  const [selectedDriverId, setSelectedDriverId] = useState<string>('');

  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [adminPin, setAdminPin] = useState('');
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverPhone, setNewDriverPhone] = useState('');
  const [newCarModel, setNewCarModel] = useState('');
  const [newPlate, setNewPlate] = useState('');
  const [newCarType, setNewCarType] = useState<'economy' | 'ac'>('economy');

  useEffect(() => {
    fetchAllData();
    const channel = supabase
      .channel('mishwari-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rides' }, () => fetchRides())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'drivers' }, () => fetchDrivers())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'settings' }, () => fetchSettings())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function fetchAllData() {
    await Promise.all([fetchSettings(), fetchDrivers(), fetchRides()]);
  }

  async function fetchSettings() {
    const { data } = await supabase.from('settings').select('*').eq('id', 1).single();
    if (data) setSettings(data);
  }

  async function fetchDrivers() {
    const { data } = await supabase.from('drivers').select('*').order('created_at', { ascending: true });
    if (data) {
      setDrivers(data);
      if (!selectedDriverId && data.length > 0) setSelectedDriverId(data[0].id);
    }
  }

  async function fetchRides() {
    const { data } = await supabase.from('rides').select('*').order('created_at', { ascending: false });
    if (data) setRides(data);
  }

  function handleGetGPS() {
    if (!navigator.geolocation) {
      alert('المتصفح أو الجهاز لا يدعم GPS');
      return;
    }
    setLoadingMsg('جاري تحديد موقعك الحقيقي...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setUseGps(true);
        setLoadingMsg('');
      },
      () => {
        setLoadingMsg('');
        alert('يرجى تفعيل الموقع (GPS) في إعدادات الهاتف والسماح للتطبيق.');
      },
      { enableHighAccuracy: true }
    );
  }

  const activePickupLat = useGps && gpsCoords ? gpsCoords.lat : pickup.lat;
  const activePickupLng = useGps && gpsCoords ? gpsCoords.lng : pickup.lng;
  const activePickupName = useGps ? 'موقعي الحالي (GPS)' : pickup.name;

  const distanceKm = calculateDistance(activePickupLat, activePickupLng, dropoff.lat, dropoff.lng);
  const durationMin = Math.max(4, Math.round(distanceKm * 2.5));
  const rawFare = settings.base_fare + distanceKm * settings.per_km_rate + durationMin * settings.per_min_rate;
  const finalFare = Math.round(carType === 'ac' ? rawFare * settings.ac_multiplier : rawFare);

  async function handleRequestRide() {
    if (!passengerName.trim() || !passengerPhone.trim()) {
      alert('يرجى إدخال الاسم ورقم الهاتف');
      return;
    }
    setLoadingMsg('جاري إرسال طلبك للسائقين المتاحين...');
    const { error } = await supabase.from('rides').insert([
      {
        passenger_name: passengerName,
        passenger_phone: passengerPhone,
        pickup_name: activePickupName,
        pickup_lat: activePickupLat,
        pickup_lng: activePickupLng,
        dropoff_name: dropoff.name,
        dropoff_lat: dropoff.lat,
        dropoff_lng: dropoff.lng,
        distance_km: distanceKm,
        duration_min: durationMin,
        fare: finalFare,
        car_type: carType,
        status: 'pending',
      },
    ]);
    setLoadingMsg('');
    if (error) alert('حدث خطأ في الاتصال: ' + error.message);
  }

  async function updateRideStatus(rideId: string, newStatus: string, driverId?: string, fare?: number) {
    const updateData: any = { status: newStatus };
    if (driverId) updateData.driver_id = driverId;
    await supabase.from('rides').update(updateData).eq('id', rideId);

    if (newStatus === 'completed' && driverId && fare) {
      const drv = drivers.find((d) => d.id === driverId);
      if (drv) {
        await supabase
          .from('drivers')
          .update({
            total_trips: (drv.total_trips || 0) + 1,
            total_earnings: Number(drv.total_earnings || 0) + Number(fare),
          })
          .eq('id', driverId);
      }
    }
  }

  async function rateRide(rideId: string, driverId: string, stars: number) {
    await supabase.from('rides').update({ rating: stars }).eq('id', rideId);
    const drv = drivers.find((d) => d.id === driverId);
    if (drv) {
      const newRating = Number(((Number(drv.rating || 5) + stars) / 2).toFixed(1));
      await supabase.from('drivers').update({ rating: newRating }).eq('id', driverId);
    }
  }

  async function handleAddDriver(e: React.FormEvent) {
    e.preventDefault();
    if (!newDriverName || !newDriverPhone || !newCarModel || !newPlate) return;
    await supabase.from('drivers').insert([
      {
        name: newDriverName,
        phone: newDriverPhone,
        car_model: newCarModel,
        plate_number: newPlate,
        car_type: newCarType,
        is_online: true,
        is_blocked: false,
      },
    ]);
    setNewDriverName('');
    setNewDriverPhone('');
    setNewCarModel('');
    setNewPlate('');
  }

  async function toggleBlockDriver(driver: any) {
    await supabase
      .from('drivers')
      .update({ is_blocked: !driver.is_blocked, is_online: false })
      .eq('id', driver.id);
  }

  async function toggleDriverOnline(driver: any) {
    if (driver.is_blocked) {
      alert('حسابك محظور من قبل الإدارة. يرجى مراجعة الشركة.');
      return;
    }
    await supabase.from('drivers').update({ is_online: !driver.is_online }).eq('id', driver.id);
  }

  async function handleSaveSettings() {
    await supabase.from('settings').update(settings).eq('id', 1);
    alert('تم تحديث التسعيرة الجديدة بنجاح لجميع المستخدمين!');
  }

  const activePassengerRide = rides.find(
    (r) => r.passenger_phone === passengerPhone && ['pending', 'accepted', 'ongoing'].includes(r.status)
  );
  const lastCompletedRide = rides.find(
    (r) => r.passenger_phone === passengerPhone && r.status === 'completed' && !r.rating
  );

  const currentDriver = drivers.find((d) => d.id === selectedDriverId);
  const driverActiveRide = rides.find(
    (r) => r.driver_id === selectedDriverId && ['accepted', 'ongoing'].includes(r.status)
  );
  const pendingRides = rides.filter((r) => r.status === 'pending');

  return (
    <div dir="rtl" className="min-h-screen bg-slate-100 font-sans text-slate-800 pb-10">
      <header className="bg-emerald-700 text-white p-4 shadow-md sticky top-0 z-50">
        <div className="max-w-xl mx-auto flex flex-col gap-3">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold flex items-center gap-2">
                🚖 مشواري <span className="text-xs bg-emerald-900 px-2 py-0.5 rounded-full">اللاذقية</span>
              </h1>
              <p className="text-xs text-emerald-100">نظام النقل الذكي بالعملة السورية الجديدة</p>
            </div>
            <span className="text-xs bg-white/20 px-2.5 py-1 rounded-lg">مباشر ●</span>
          </div>

          <div className="grid grid-cols-3 gap-1 bg-emerald-800 p-1 rounded-xl text-sm font-medium">
            <button
              onClick={() => setRole('passenger')}
             className={`py-2 rounded-lg transition ${role === 'passenger' ? 'bg-white text-emerald-800 shadow font-bold' : 'text-emerald-100'}`}
>
🧍 الراكب

<button
onClick={() => setRole('driver')}
className={`py-2 rounded-lg transition ${role === 'driver' ? 'bg-white text-emerald-800 shadow font-bold' : 'text-emerald-100'}`}
>
🚖 السائق

<button
onClick={() => setRole('admin')}
className={`py-2 rounded-lg transition ${role === 'admin' ? 'bg-white text-emerald-800 shadow font-bold' : 'text-emerald-100'}`}
>
⚙️ الإدارة



{role === 'passenger' && (
<>
{lastCompletedRide && (
وصلت بالسلامة! كيف كانت رحلتك؟
الأجرة المدفوعة: {lastCompletedRide.fare} ل.س جديدة
{[1, 2, 3, 4, 5].map((star) => (
<button
key={star}
onClick={() => rateRide(lastCompletedRide.id, lastCompletedRide.driver_id, star)}
className="text-2xl hover:scale-125 transition"
>
⭐

))}


)}
{activePassengerRide ? (



{activePassengerRide.status === 'pending' && '⏳ بانتظار قبول أقرب سائق...'}
{activePassengerRide.status === 'accepted' && '🚖 السائق في الطريق إليك!'}
{activePassengerRide.status === 'ongoing' && '🛣️ الرحلة جارية الآن نحو وجهتك'}

{activePassengerRide.fare} ل.س
🟢 الانطلاق: {activePassengerRide.pickup_name}
🔴 الوجهة: {activePassengerRide.dropoff_name}
المسافة: {activePassengerRide.distance_km} كم • الوقت المتوقع: {activePassengerRide.duration_min} دقيقة
{activePassengerRide.driver_id && (() => {
const drv = drivers.find((d) => d.id === activePassengerRide.driver_id);
if (!drv) return null;
return (

الكابتن: {drv.name} ⭐ {drv.rating}
{drv.car_model} | لوحة: {drv.plate_number}
<a
href={tel:${drv.phone}}
className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-sm font-bold shadow"
>
📞 اتصال


);
})()}
{activePassengerRide.status === 'pending' && (
<button
onClick={() => updateRideStatus(activePassengerRide.id, 'cancelled')}
className="w-full py-2.5 bg-rose-100 text-rose-700 rounded-xl font-bold text-sm"
>
إلغاء الطلب

)}

) : (

اطلب مشوارك الآن
اسمك
<input
type="text"
value={passengerName}
onChange={(e) => setPassengerName(e.target.value)}
className="w-full border rounded-xl p-2.5 text-sm bg-slate-50"
/>

رقم موبايلك
<input
type="tel"
value={passengerPhone}
onChange={(e) => setPassengerPhone(e.target.value)}
className="w-full border rounded-xl p-2.5 text-sm bg-slate-50"
/>

🟢 نقطة الانطلاق
📍 حدد موقعي GPS


{useGps ? (

📍 تم التقاط موقعك الحالي بدقة
<button onClick={() => setUseGps(false)} className="text-xs text-rose-600 underline">
اختيار منطقة


) : (
<select
value={pickup.name}
onChange={(e) => setPickup(LATAKIA_LOCATIONS.find((l) => l.name === e.target.value) || LATAKIA_LOCATIONS[0])}
className="w-full border rounded-xl p-3 text-sm bg-slate-50"
>
{LATAKIA_LOCATIONS.map((loc) => (
{loc.name}
))}

)}
🔴 وجهة الوصول
<select
value={dropoff.name}
onChange={(e) => setDropoff(LATAKIA_LOCATIONS.find((l) => l.name === e.target.value) || LATAKIA_LOCATIONS[2])}
className="w-full border rounded-xl p-3 text-sm bg-slate-50"
>
{LATAKIA_LOCATIONS.map((loc) => (
{loc.name}
))}

<button
type="button"
onClick={() => setCarType('economy')}
className={p-3 rounded-xl border-2 text-right transition ${ carType === 'economy' ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200' }}
>
🚗 اقتصادية
توفير وسرعة

<button
type="button"
onClick={() => setCarType('ac')}
className={p-3 rounded-xl border-2 text-right transition ${ carType === 'ac' ? 'border-emerald-600 bg-emerald-50' : 'border-slate-200' }}
>
❄️ مكيفة حديثة
راحة إضافية

المسافة والوقت التقديري

📏 {distanceKm} كم  |  ⏱️ {durationMin} دقيقة



الأجرة (عملة جديدة)
{finalFare} ل.س

{loadingMsg && {loadingMsg}}
اطلب سيارة الآن ({finalFare} ل.س)


)}
</>
)}
{role === 'driver' && (

اختر ملفك كسائق:
<select
value={selectedDriverId}
onChange={(e) => setSelectedDriverId(e.target.value)}
className="w-full border rounded-xl p-2.5 text-sm font-bold bg-slate-50"
>
{drivers.map((d) => (

{d.name} - {d.car_model} ({d.is_blocked ? 'محظور 🚫' : d.is_online ? 'متاح 🟢' : 'غير متصل 🔴'})

))}
{currentDriver && (
<>
{currentDriver.is_blocked ? (

🚫 تم حظر حسابك من قبل الإدارة. لا يمكنك استقبال الطلبات.

) : (
<button
onClick={() => toggleDriverOnline(currentDriver)}
className={w-full py-3 rounded-xl font-bold text-white transition ${ currentDriver.is_online ? 'bg-emerald-600' : 'bg-slate-500' }}
>
{currentDriver.is_online ? '🟢 أنت متاح الآن لاستقبال الطلبات' : '🔴 أنت غير متصل (اضغط للاتصال)'}

)}
إجمالي الأرباح
{currentDriver.total_earnings} ل.س


الرحلات المكتملة
{currentDriver.total_trips} رحلة


تقييم الركاب
⭐ {currentDriver.rating}


</>
)}
{driverActiveRide && (


مشوارك الحالي
{driverActiveRide.fare} ل.س

👤 الراكب: {driverActiveRide.passenger_name} ({driverActiveRide.passenger_phone})
🟢 من: {driverActiveRide.pickup_name}
🔴 إلى: {driverActiveRide.dropoff_name}
المسافة: {driverActiveRide.distance_km} كم • الوقت: {driverActiveRide.duration_min} د
<a
href={https://google.com{ driverActiveRide.status === 'accepted' ? ${driverActiveRide.pickup_lat},${driverActiveRide.pickup_lng}:${driverActiveRide.dropoff_lat},${driverActiveRide.dropoff_lng} }}
target="_blank"
rel="noreferrer"
className="block text-center bg-blue-600 text-white py-2.5 rounded-xl font-bold text-sm"
>
🧭 فتح المسار على الخريطة (GPS)
{driverActiveRide.status === 'accepted' && (
<button
onClick={() => updateRideStatus(driverActiveRide.id, 'ongoing')}
className="w-full bg-amber-500 text-white py-3 rounded-xl font-bold"
>
🚀 ركب الزبون - بدء الرحلة

)}
{driverActiveRide.status === 'ongoing' && (
<button
onClick={() => updateRideStatus(driverActiveRide.id, 'completed', currentDriver.id, driverActiveRide.fare)}
className="w-full bg-emerald-600 text-white py-3 rounded-xl font-bold"
>
✅ إنهاء الرحلة وتحصيل {driverActiveRide.fare} ل.س

)}

)}
{currentDriver && currentDriver.is_online && !currentDriver.is_blocked && !driverActiveRide && (

الطلبات القريبة المتاحة ({pendingRides.length})
{pendingRides.length === 0 ? (

لا توجد طلبات جديدة حالياً... بانتظار الركاب

) : (
pendingRides.map((ride) => (


{ride.fare} ل.س جديدة

{ride.distance_km} كم • {ride.duration_min} د


🟢 من: {ride.pickup_name}
🔴 إلى: {ride.dropoff_name}
<button
onClick={() => updateRideStatus(ride.id, 'accepted', currentDriver.id)}
className="w-full bg-emerald-600 text-white py-2.5 rounded-xl font-bold text-sm"
>
قبول الطلب الآن


))
)}

)}

)}
{role === 'admin' && (

{!adminUnlocked ? (

🔐 دخول الإدارة
أدخل رمز المسؤول (الرمز الافتراضي: 1234)
<input
type="password"
value={adminPin}
onChange={(e) => setAdminPin(e.target.value)}
placeholder="****"
className="border rounded-xl p-3 text-center text-lg tracking-widest w-40 mx-auto block"
/>
<button
onClick={() => (adminPin === '1234' ? setAdminUnlocked(true) : alert('الرمز غير صحيح'))}
className="bg-slate-800 text-white px-6 py-2.5 rounded-xl font-bold text-sm"
>
دخول


) : (
<>


السائقون
{drivers.length}


إجمالي الرحلات
{rides.length}


حجم التداول

{rides.filter((r) => r.status === 'completed').reduce((s, r) => s + Number(r.fare), 0)} ل.س


💰 تعديل التسعيرة (عملة سورية جديدة)

فتحة العداد (ل.س)
<input
type="number"
value={settings.base_fare}
onChange={(e) => setSettings({ ...settings, base_fare: Number(e.target.value) })}
className="w-full border rounded-xl p-2 bg-slate-50"
/>

سعر الكيلومتر (ل.س)
<input
type="number"
value={settings.per_km_rate}
onChange={(e) => setSettings({ ...settings, per_km_rate: Number(e.target.value) })}
className="w-full border rounded-xl p-2 bg-slate-50"
/>

سعر الدقيقة (ل.س)
<input
type="number"
value={settings.per_min_rate}
onChange={(e) => setSettings({ ...settings, per_min_rate: Number(e.target.value) })}
className="w-full border rounded-xl p-2 bg-slate-50"
/>

معامل المكيف (مثال 1.4)
<input
type="number"
step="0.1"
value={settings.ac_multiplier}
onChange={(e) => setSettings({ ...settings, ac_multiplier: Number(e.target.value) })}
className="w-full border rounded-xl p-2 bg-slate-50"
/>



حفظ وتطبيق التسعيرة

➕ إضافة سائق جديد

<input
placeholder="اسم السائق"
value={newDriverName}
onChange={(e) => setNewDriverName(e.target.value)}
className="border rounded-xl p-2 bg-slate-50"
required
/>
<input
placeholder="رقم الموبايل"
value={newDriverPhone}
onChange={(e) => setNewDriverPhone(e.target.value)}
className="border rounded-xl p-2 bg-slate-50"
required
/>
<input
placeholder="نوع ولون السيارة"
value={newCarModel}
onChange={(e) => setNewCarModel(e.target.value)}
className="border rounded-xl p-2 bg-slate-50"
required
/>
<input
placeholder="رقم اللوحة"
value={newPlate}
onChange={(e) => setNewPlate(e.target.value)}
className="border rounded-xl p-2 bg-slate-50"
required
/>

<select
value={newCarType}
onChange={(e) => setNewCarType(e.target.value as 'economy' | 'ac')}
className="w-full border rounded-xl p-2 text-sm bg-slate-50"
>
اقتصادية
مكيفة حديثة


إضافة السائق للنظام

🚖 قائمة السائقين والتحكم
{drivers.map((drv) => (

{drv.name} {drv.is_blocked && (محظور)}
{drv.car_model} • {drv.plate_number} • {drv.total_trips} رحلة ({drv.total_earnings} ل.س)
<button
onClick={() => toggleBlockDriver(drv)}
className={px-3 py-1.5 rounded-lg font-bold text-xs ${ drv.is_blocked ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700' }}
>
{drv.is_blocked ? 'رفع الحظر' : 'حظر السائق'}


))}

</>
)}

)}</main>
    </div>
  );
}


);
}
