"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import Link from "next/link";

const MACHINES = ["KUTU DOLUM", "KUTU PAKETLEME", "KUTU DEPAL", "KUTU PALETLEME"];
const CAPACITY_PER_HOUR = 36000;
const WORK_HOURS_PER_DAY = 24;

export default function KutuHattiPage() {
  const [weekData, setWeekData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
    const stops = await supabase.from("machine_stop_logs").select("*").gte("created_at", weekAgo.toISOString());

    const machineData = MACHINES.map((machine) => {
      const machineStops = (stops.data || []).filter((s: any) => s.machine_name === machine);
      const totalStopMinutes = machineStops.reduce((acc: number, s: any) => acc + (s.duration_minutes || 0), 0);
      const maxProd = CAPACITY_PER_HOUR * WORK_HOURS_PER_DAY * 7;
      const lostProd = (totalStopMinutes / 60) * CAPACITY_PER_HOUR;
      const efficiency = Math.max(0, Math.round(((maxProd - lostProd) / maxProd) * 100));
      return { machine, efficiency, totalStopMinutes, stopCount: machineStops.length };
    });

    setWeekData(machineData);
    setLoading(false);
  };

  const getColor = (eff: number) => eff >= 90 ? "text-green-400" : eff >= 75 ? "text-orange-400" : "text-red-400";
  const getBar = (eff: number) => eff >= 90 ? "bg-green-500" : eff >= 75 ? "bg-orange-400" : "bg-red-500";

  const weekStart = new Date(); weekStart.setDate(weekStart.getDate() - 7);
  const fmt = (d: Date) => d.toLocaleDateString("tr-TR");

  if (loading) return <div className="min-h-screen bg-slate-900 flex items-center justify-center"><p className="text-white">Yükleniyor...</p></div>;

  return (
    <div className="min-h-screen bg-slate-900 text-white p-6 space-y-6">
      <div className="bg-slate-800 rounded-2xl p-6">
        <h2 className="text-2xl font-black">KUTU HATTI</h2>
        <p className="text-slate-400 mt-1">Günlük verimlilik — {fmt(weekStart)} / {fmt(new Date())}</p>
      </div>

      {weekData.map((item) => (
        <Link key={item.machine} href={`/dashboard/kutu/${encodeURIComponent(item.machine)}`}
          className="block bg-slate-800 hover:bg-slate-700 rounded-2xl p-6 transition-all">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-xl font-black"> {item.machine}</h3>
              <p className="text-sm text-slate-400">{item.stopCount} duruş | {item.totalStopMinutes} dk toplam duruş</p>
            </div>
            <div className="text-right">
              <p className={`text-5xl font-black ${getColor(item.efficiency)}`}>%{item.efficiency}</p>
              <p className="text-xs text-slate-400">Günlük verimlilik</p>
            </div>
          </div>
          <div className="w-full bg-slate-600 rounded-full h-4">
            <div className={`h-4 rounded-full ${getBar(item.efficiency)}`} style={{ width: `${item.efficiency}%` }} />
          </div>
          <p className="text-xs text-slate-500 mt-2 text-right">Detay için tıkla →</p>
        </Link>
      ))}
    </div>
  );
}