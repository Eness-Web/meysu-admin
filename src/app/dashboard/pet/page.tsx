"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

const MACHINES = ["Dolum", "Şişirme", "Etiketleme", "Paketleme", "Paletleme"];

export default function PetHattiPage() {
  const [weekData, setWeekData] = useState<any[]>([]);
  const [stopReasons, setStopReasons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const [stops, endOfDay] = await Promise.all([
      supabase.from("pet_stop_logs").select("*").gte("created_at", weekAgo.toISOString()),
      supabase.from("pet_end_of_day_logs").select("*").gte("created_at", weekAgo.toISOString()),
    ]);

    const machineData = MACHINES.map((machine) => {
      const machineStops = (stops.data || []).filter((s: any) => s.machine_name === machine);
      const totalStopMinutes = machineStops.reduce((acc: number, s: any) => acc + (s.duration_minutes || 0), 0);
      const totalWorkMinutes = 7 * 8 * 60;
      const efficiency = Math.max(0, Math.round(((totalWorkMinutes - totalStopMinutes) / totalWorkMinutes) * 100));
      const totalNet = (endOfDay.data || []).filter((e: any) => e.machine_name === machine)
        .reduce((acc: number, e: any) => acc + (e.net_bottles || 0), 0);
      return { machine, efficiency, totalStopMinutes, totalNet, stopCount: machineStops.length };
    });

    const reasonMap: Record<string, number> = {};
    (stops.data || []).forEach((s: any) => { reasonMap[s.stop_reason] = (reasonMap[s.stop_reason] || 0) + 1; });

    setWeekData(machineData);
    setStopReasons(Object.entries(reasonMap).sort((a, b) => b[1] - a[1]));
    setLoading(false);
  };

  const getColor = (eff: number) => eff >= 90 ? "text-green-600" : eff >= 75 ? "text-orange-500" : "text-red-600";
  const getBar = (eff: number) => eff >= 90 ? "bg-green-500" : eff >= 75 ? "bg-orange-400" : "bg-red-500";

  const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - 7);
  const fmt = (d: Date) => d.toLocaleDateString("tr-TR");

  if (loading) return <div className="text-center p-12 text-gray-500">Yükleniyor...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-white rounded-xl shadow p-6 border-l-4 border-green-600">
        <h2 className="text-2xl font-black text-gray-800">PET HATTI</h2>
        <p className="text-gray-500 mt-1">Haftalık verimlilik — {fmt(weekStart)} / {fmt(new Date())}</p>
      </div>

      {weekData.map((item) => (
        <div key={item.machine} className="bg-white rounded-xl shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-xl font-black text-gray-800">🏭 {item.machine}</h3>
              <p className="text-sm text-gray-500">{item.stopCount} duruş | {item.totalStopMinutes} dk</p>
            </div>
            <div className="text-right">
              <p className={`text-5xl font-black ${getColor(item.efficiency)}`}>%{item.efficiency}</p>
              <p className="text-xs text-gray-500">verimlilik</p>
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-4">
            <div className={`h-4 rounded-full ${getBar(item.efficiency)}`} style={{ width: `${item.efficiency}%` }} />
          </div>
          <div className="mt-3 flex justify-between text-sm text-gray-500">
            <span>Net Üretim: <b className="text-gray-800">{item.totalNet} şişe</b></span>
            <span>Çalışma: <b className="text-green-600">{Math.round((item.efficiency / 100) * 7 * 8 * 60)} dk</b></span>
          </div>
        </div>
      ))}

      {stopReasons.length > 0 && (
        <div className="bg-white rounded-xl shadow p-6">
          <h3 className="font-black text-gray-800 mb-4">En Sık Duruş Nedenleri</h3>
          <div className="space-y-2">
            {stopReasons.map(([reason, count]) => (
              <div key={reason} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <p className="font-semibold text-gray-700">{reason}</p>
                <span className="bg-red-100 text-red-700 font-black px-3 py-1 rounded-full text-sm">{count}x</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}