"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import Link from "next/link";
import { X, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { calcEff, calcEffFromDB, CAPACITY_MAP } from "@/lib/kpi";



const KUTU_MACHINES = ["Kutu Dolum", "Kutu Paketleme", "Kutu Paletleme", "Kutu Depal"];
const PET_MACHINES = ["Pet Dolum", "Pet Şişirme", "Pet Etiketleme", "Pet Paketleme", "Pet Paletleme"];
const CAM_MACHINES = ["Cam Dolum", "Cam Paketleme", "Cam Paletleme", "Cam Depal", "Cam Etiket"];

function CircleGauge({ value, color }: { value: number; color: string }) {
  const r = 38;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / 100) * circ;
  return (
    <svg width="120" height="120" viewBox="0 0 100 100">
      <circle cx="50" cy="50" r={r} fill="none" stroke="#1e293b" strokeWidth="10" />
      <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="10"
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round" transform="rotate(-90 50 50)"
        style={{ transition: "stroke-dashoffset 1s ease" }} />
      <text x="50" y="54" textAnchor="middle" fill="white" fontSize="15" fontWeight="900">%{value}</text>
    </svg>
  );
}

function MiniLineChart({ color, points }: { color: string; points?: number[] }) {
  const data = points && points.length > 0
    ? points
    : [100, 100, 100, 100, 100, 100, 100];
  const w = 300; const h = 100;
  const pts = data.length === 1
  ? `0,${h - (data[0] / 100) * h} ${w},${h - (data[0] / 100) * h}`
  : data.map((v, i) => `${(i / (data.length - 1)) * w},${h - (v / 100) * h}`).join(" ");
  const areaPoints = `0,${h} ${pts} ${w},${h}`;
  return (
    <div>
      <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} className="w-full">
        <defs>
          <linearGradient id={`g-${color.replace("#", "")}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[25, 50, 75, 100].map(v => (
          <g key={v}>
            <line x1="0" y1={h - (v / 100) * h} x2={w} y2={h - (v / 100) * h} stroke="#334155" strokeWidth="0.5" strokeDasharray="3,3" />
            <text x="2" y={h - (v / 100) * h - 2} fill="#475569" fontSize="8">{v}</text>
          </g>
        ))}
        <polyline points={pts} fill="none" stroke={color} strokeWidth="2" />
        <polygon points={areaPoints} fill={`url(#g-${color.replace("#", "")})`} />
      </svg>
    </div>
  );
}

function HatCard({ hatName, color, machines, machineData, eff, globalDate, onDetailClick, weekPoints }: {
  hatName: string; color: string; machines: string[]; machineData: any[];
  eff: number; globalDate: string; onDetailClick: () => void; weekPoints?: number[];
}) {
  const getStatusStyle = (status: string) => {
    switch (status) {
      case "running": return "bg-green-900/20 border-green-800";
      case "stopped": return "bg-red-900/20 border-red-800";
      case "closed": return "bg-blue-900/20 border-blue-800";
      default: return "bg-slate-800/50 border-slate-700";
    }
  };
  const getDotColor = (status: string) => {
    switch (status) {
      case "running": return "bg-green-400 animate-pulse";
      case "stopped": return "bg-red-400 animate-pulse";
      case "closed": return "bg-blue-400";
      default: return "bg-slate-500";
    }
  };
  const getStatusText = (status: string) => {
    switch (status) {
      case "running": return "Çalışıyor";
      case "stopped": return "⚠ Durdu";
      case "closed": return "✓ Kapandı";
      default: return "Pasif";
    }
  };
  const getStatusColor = (status: string) => {
    switch (status) {
      case "running": return "text-green-400";
      case "stopped": return "text-red-400";
      case "closed": return "text-blue-400";
      default: return "text-slate-500";
    }
  };

  return (
    <button onClick={onDetailClick}
      className="bg-[#0f172a] border border-slate-700 rounded-2xl p-5 text-left transition-all w-full"
      style={{ borderColor: "rgb(51 65 85)" }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = color)}
      onMouseLeave={e => (e.currentTarget.style.borderColor = "rgb(51 65 85)")}>
      <h3 className="font-black text-sm mb-1" style={{ color }}>{hatName}</h3>
      <p className="text-slate-400 text-xs mb-4">
        Günlük Verimlilik — {new Date(globalDate).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}
      </p>
      <div className="flex items-center gap-4 mb-4">
        <p className="text-5xl font-black" style={{ color }}>%{eff}</p>
        <CircleGauge value={eff} color={color} />
      </div>
      <MiniLineChart color={color} points={weekPoints} />
      <div className="mt-4 space-y-1.5">
        {machineData.map((m) => {
  const hat = m.machine.split(" ")[0].toLowerCase(); // kutu, pet, cam
  return (
    <Link
      key={m.machine}
      href={`/dashboard/${hat}/${encodeURIComponent(m.machine)}`}
      onClick={(e) => e.stopPropagation()}
      className={`flex items-center justify-between rounded-lg px-3 py-2 border transition-all hover:opacity-80 ${getStatusStyle(m.status)}`}>
      <div className="flex items-center gap-2">
        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${getDotColor(m.status)}`} />
        <span className="text-xs font-semibold text-slate-300">{m.machine}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs font-black text-slate-400">%{m.eff}</span>
        <span className={`text-xs font-black ${getStatusColor(m.status)}`}>
          {getStatusText(m.status)}
        </span>
      </div>
    </Link>
  );
})}
      </div>
      <p className="text-xs mt-3 font-semibold text-center" style={{ color }}>→ Detay için tıklayın</p>
    </button>
  );
}

function DetailModal({ dateStr, machines, hatName, color, onClose }: {
  dateStr: string; machines: string[]; hatName: string; color: string; onClose: () => void;
}) {
  const [modalDate, setModalDate] = useState(dateStr);
  const [weekData, setWeekData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, [modalDate]);

  const fetchData = async () => {
    setLoading(true);
    const rows = [];
    const { data: capsData } = await supabase.from("machine_capacities").select("*");
  const capacities = capsData || [];
    for (let i = 0; i <= 6; i++) {
      const d = new Date(modalDate);
      d.setDate(d.getDate() - i);
      const ds = d.toISOString().split("T")[0];
      const [stops, endOfDay, startLogs] = await Promise.all([
        supabase.from("machine_stop_logs").select("*").gte("created_at", ds).lt("created_at", ds + "T23:59:59"),
        supabase.from("end_of_day_logs").select("*").gte("created_at", ds).lt("created_at", ds + "T23:59:59"),
        supabase.from("machine_start_logs").select("*").gte("start_time", ds).lt("start_time", ds + "T23:59:59"),
      ]);
      
      const hasAnyData = (startLogs.data?.length || 0) > 0 || (stops.data?.length || 0) > 0 || (endOfDay.data?.length || 0) > 0;
      if (!hasAnyData) continue;

        const machineRows = machines.map((m) => {
      const ms = (stops.data || []).filter((s: any) => s.machine_name === m);
      const mins = ms.reduce((a: number, s: any) => a + (s.duration_minutes || 0), 0);
      const dayEnd = (endOfDay.data || []).find((e: any) => e.machine_name === m);
      const lastStart = (startLogs.data || []).find((s: any) => s.machine_name === m);
      const activeStop = ms.find((s: any) => !s.end_time);
      
      // Ürün tipini al, DB kapasitesini bul
      const productType = lastStart?.product_type || dayEnd?.product_type || null;
      const capRow = productType ? capacities.find(c => c.machine_name === m && c.product_type === productType) : null;
      
      const eff = capRow && capRow.capacity_per_shift > 0
        ? calcEffFromDB(capRow, m, mins, dayEnd?.net_cans, dayEnd?.fire_count, dayEnd?.fire_unit)
        : calcEff(m, mins, dayEnd?.net_cans, dayEnd?.fire_count, dayEnd?.fire_unit);
      
      let status = "idle";
      if (dayEnd) status = "closed";
      else if (activeStop) status = "stopped";
      else if (lastStart) status = "running";
      return { machine: m, eff, stopMin: mins, status };
    });
      rows.push({ date: d.toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" }), dateStr: ds, machines: machineRows });
    }
    setWeekData(rows);
    setLoading(false);
  };

  const isModalToday = modalDate === new Date().toISOString().split("T")[0];
  const changeModalDate = (days: number) => {
    const d = new Date(modalDate);
    d.setDate(d.getDate() + days);
    if (d <= new Date()) setModalDate(d.toISOString().split("T")[0]);
  };

  const getEffColor = (eff: number) => eff >= 90 ? "text-lime-400" : eff >= 75 ? "text-orange-400" : "text-red-400";
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "running": return <span className="px-2 py-0.5 rounded-full text-xs bg-green-900/50 text-green-400 border border-green-700">● Çalışıyor</span>;
      case "stopped": return <span className="px-2 py-0.5 rounded-full text-xs bg-red-900/50 text-red-400 border border-red-700">● Duruyor</span>;
      case "closed": return <span className="px-2 py-0.5 rounded-full text-xs bg-blue-900/50 text-blue-400 border border-blue-700">✓ Kapanış</span>;
      default: return <span className="px-2 py-0.5 rounded-full text-xs bg-slate-700 text-slate-400">● Pasif</span>;
    }
  };

  const cols = machines.length <= 4 ? machines.length : 4;

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
      <div className="bg-[#0f172a] border border-slate-700 rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-slate-700 sticky top-0 bg-[#0f172a] z-10">
          <h3 className="font-black text-lg" style={{ color }}>{hatName} — Detaylı Verimlilik</h3>
          <div className="flex items-center gap-2">
            <button onClick={() => changeModalDate(-1)} className="w-8 h-8 bg-slate-800 hover:bg-slate-700 rounded-lg flex items-center justify-center">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="relative bg-slate-800 border border-slate-600 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 cursor-pointer"
              onClick={() => (document.getElementById("modalDateInput") as HTMLInputElement)?.showPicker()}>
              {new Date(modalDate).toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" })}
              <input id="modalDateInput" type="date" value={modalDate}
                max={new Date().toISOString().split("T")[0]}
                onChange={(e) => setModalDate(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full" />
            </div>
            <button onClick={() => changeModalDate(1)} disabled={isModalToday}
              className="w-8 h-8 bg-slate-800 hover:bg-slate-700 rounded-lg flex items-center justify-center disabled:opacity-30">
              <ChevronRight className="w-4 h-4" />
            </button>
            <button onClick={onClose} className="w-8 h-8 bg-red-900/50 hover:bg-red-800 rounded-lg flex items-center justify-center ml-2">
              <X className="w-4 h-4 text-red-400" />
            </button>
          </div>
        </div>
        <div className="p-5">
          {loading ? (
            <div className="text-center py-12 text-slate-400">Yükleniyor...</div>
          ) : weekData.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-slate-400 font-bold text-lg">Bu dönemde veri bulunamadı</p>
            </div>
          ) : (
            <div className="space-y-3">
              {weekData.map((row, i) => (
                <div key={i} className={`bg-slate-800/50 rounded-xl p-4 border ${row.dateStr === modalDate ? "border-lime-700" : "border-slate-700"}`}>
                  <div className="flex items-center justify-between mb-3">
                    <p className="font-bold text-slate-200">{row.date}</p>
                    {row.dateStr === modalDate && <span className="text-xs font-bold" style={{ color }}>Seçili Gün</span>}
                  </div>
                  <div className={`grid grid-cols-${cols} gap-3`}>
                    {row.machines.map((m: any) => (
                      <div key={m.machine} className="bg-slate-800 rounded-xl p-3">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-xs font-bold text-slate-300">{m.machine}</p>
                          {getStatusBadge(m.status)}
                        </div>
                        <p className={`text-2xl font-black ${getEffColor(m.eff)}`}>%{m.eff}</p>
                        <div className="w-full bg-slate-700 rounded-full h-1.5 mt-2">
                          <div className={`h-1.5 rounded-full ${m.eff >= 90 ? "bg-lime-500" : m.eff >= 75 ? "bg-orange-400" : "bg-red-500"}`}
                            style={{ width: `${m.eff}%` }} />
                        </div>
                        <div className="mt-2 text-xs text-slate-500">
                          <span className="text-red-400">{m.stopMin > 0 ? `${m.stopMin}dk duruş` : "Duruş yok"}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminHomePage() {
  const [globalDate, setGlobalDate] = useState(new Date().toISOString().split("T")[0]);
  const [kutuData, setKutuData] = useState<any[]>([]);
  const [petData, setPetData] = useState<any[]>([]);
  const [camData, setCamData] = useState<any[]>([]);
  const [weekData, setWeekData] = useState<any[]>([]);
  const [petWeekData, setPetWeekData] = useState<any[]>([]);
  const [kutuPoints, setKutuPoints] = useState<number[]>([]);
  const [petPoints, setPetPoints] = useState<number[]>([]);
  const [camPoints, setCamPoints] = useState<number[]>([]);
  const [camWeekData, setCamWeekData] = useState<any[]>([]);
  const [tanks, setTanks] = useState<any[]>([]);
  const [kutuEff, setKutuEff] = useState(0);
  const [petEff, setPetEff] = useState(0);
  const [camEff, setCamEff] = useState(0);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [modalDate, setModalDate] = useState(new Date().toISOString().split("T")[0]);
  const [activeHat, setActiveHat] = useState<{ name: string; machines: string[]; color: string } | null>(null);

  const isToday = globalDate === new Date().toISOString().split("T")[0];

  const changeDate = (days: number) => {
    const d = new Date(globalDate);
    d.setDate(d.getDate() + days);
    if (d <= new Date()) setGlobalDate(d.toISOString().split("T")[0]);
  };

  const calcMachineData = (
  machines: string[],
  stops: any[],
  startLogs: any[],
  recentEnds: any[],
  dateStr: string,
  capacities: any[]  // ✅ yeni parametre
) => {
  return machines.map((machine) => {
    const machineStops = stops.filter((s: any) => s.machine_name === machine);
    const now = new Date();
    const totalStopMin = machineStops.reduce((a: number, s: any) => {
      if (s.duration_minutes) return a + s.duration_minutes;
      if (!s.end_time) {
        const elapsed = Math.round((now.getTime() - new Date(s.start_time).getTime()) / 60000);
        return a + elapsed;
      }
      return a;
    }, 0);
    const activeStop = machineStops.find((s: any) => !s.end_time);
    const lastStart = startLogs.find((s: any) => s.machine_name === machine);
    const dayEnd = recentEnds.find((e: any) => e.machine_name === machine && e.created_at?.startsWith(dateStr));
    
    // O günkü ürün tipini start log'dan al
    const productType = lastStart?.product_type || dayEnd?.product_type || null;
    
    // DB'den kapasiteyi bul
    const capRow = productType
      ? capacities.find(c => c.machine_name === machine && c.product_type === productType)
      : null;

    let eff = 0;
if (capRow && capRow.capacity_per_shift > 0) {
  // DB'den kapasite var — tam hesaplama
  eff = calcEffFromDB(capRow, machine, totalStopMin, dayEnd?.net_cans, dayEnd?.fire_count, dayEnd?.fire_unit);
} else if (CAPACITY_MAP[machine] > 0) {
  // Kutu 330 ML sabit kapasite
  eff = calcEff(machine, totalStopMin, dayEnd?.net_cans, dayEnd?.fire_count, dayEnd?.fire_unit);
} else {
  // Kapasite girilmemiş — her zaman %100'den başla, duruşla düş
  eff = Math.max(0, Math.round(((480 - totalStopMin) / 480) * 100));
}

    let status = "idle";
    if (dayEnd) status = "closed";
    else if (activeStop) status = "stopped";
    else if (lastStart) status = "running";
    
    return { machine, eff, totalStopMin, status, productType };
  });
};

  const fetchAll = useCallback(async () => {
  const dateStr = globalDate;
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [stops, startLogs, tankData, recentStops, recentEnds, allStarts, caps] = await Promise.all([
    supabase.from("machine_stop_logs").select("*").gte("created_at", dateStr).lt("created_at", dateStr + "T23:59:59"),
    supabase.from("machine_start_logs").select("*").gte("start_time", dateStr).lt("start_time", dateStr + "T23:59:59").order("start_time", { ascending: false }),
    supabase.from("tank_logs").select("*").order("tank_name"),
    supabase.from("machine_stop_logs").select("*").gte("created_at", thirtyDaysAgo.toISOString()),
    supabase.from("end_of_day_logs").select("*").gte("created_at", thirtyDaysAgo.toISOString()),
    supabase.from("machine_start_logs").select("start_time, machine_name, product_type").gte("start_time", thirtyDaysAgo.toISOString()).order("start_time", { ascending: false }),
    supabase.from("machine_capacities").select("*"), // ✅ yeni
  ]);

  const s = stops.data || [];
  const sl = startLogs.data || [];
  const re = recentEnds.data || [];
  const capacities = caps.data || []; // ✅ yeni

  const kutu = calcMachineData(KUTU_MACHINES, s, sl, re, dateStr, capacities);
  const pet = calcMachineData(PET_MACHINES, s, sl, re, dateStr, capacities);
  const cam = calcMachineData(CAM_MACHINES, s, sl, re, dateStr, capacities);

  const avg = (arr: any[]) => arr.length > 0 ? Math.round(arr.reduce((a, m) => a + m.eff, 0) / arr.length) : 0;

  const uniqueStartDates = Array.from(new Set(
    (allStarts.data || []).map((log: any) => log.start_time.split("T")[0])
  )).slice(0, 7);

  const rows = [];
const petRows = [];
const camRows = [];

for (const ds of uniqueStartDates) {
  const d = new Date(ds);
  
  // Kutu
  const kutuRow: any = { date: d.toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" }), dateStr: ds };
  KUTU_MACHINES.forEach((m) => {
    const ms = (recentStops.data || []).filter((s: any) => s.machine_name === m && s.created_at?.startsWith(ds));
    const mins = ms.reduce((a: number, s: any) => a + (s.duration_minutes || 0), 0);
    const dayEnd = re.find((e: any) => e.machine_name === m && e.created_at?.startsWith(ds));
    const startLog = (allStarts.data || []).find((sl: any) => sl.machine_name === m && sl.start_time?.startsWith(ds));
    const productType = startLog?.product_type || dayEnd?.product_type || null;
    const capRow = productType ? capacities.find(c => c.machine_name === m && c.product_type === productType) : null;
    kutuRow[m] = capRow && capRow.capacity_per_shift > 0
      ? calcEffFromDB(capRow, m, mins, dayEnd?.net_cans)
      : null;
  });
  rows.push(kutuRow);

  // Pet
  const petRow: any = { date: d.toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" }), dateStr: ds };
  PET_MACHINES.forEach((m) => {
    const ms = (recentStops.data || []).filter((s: any) => s.machine_name === m && s.created_at?.startsWith(ds));
    const mins = ms.reduce((a: number, s: any) => a + (s.duration_minutes || 0), 0);
    const dayEnd = re.find((e: any) => e.machine_name === m && e.created_at?.startsWith(ds));
    const startLog = (allStarts.data || []).find((sl: any) => sl.machine_name === m && sl.start_time?.startsWith(ds));
    const productType = startLog?.product_type || dayEnd?.product_type || null;
    const capRow = productType ? capacities.find(c => c.machine_name === m && c.product_type === productType) : null;
    petRow[m] = capRow && capRow.capacity_per_shift > 0
      ? calcEffFromDB(capRow, m, mins, dayEnd?.net_cans)
      : null; 
  });
  petRows.push(petRow);

  // Cam
  const camRow: any = { date: d.toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" }), dateStr: ds };
  CAM_MACHINES.forEach((m) => {
    const ms = (recentStops.data || []).filter((s: any) => s.machine_name === m && s.created_at?.startsWith(ds));
    const mins = ms.reduce((a: number, s: any) => a + (s.duration_minutes || 0), 0);
    const dayEnd = re.find((e: any) => e.machine_name === m && e.created_at?.startsWith(ds));
    const startLog = (allStarts.data || []).find((sl: any) => sl.machine_name === m && sl.start_time?.startsWith(ds));
    const productType = startLog?.product_type || dayEnd?.product_type || null;
    const capRow = productType ? capacities.find(c => c.machine_name === m && c.product_type === productType) : null;
    camRow[m] = capRow && capRow.capacity_per_shift > 0
      ? calcEffFromDB(capRow, m, mins, dayEnd?.net_cans)
      : null;
  });
  camRows.push(camRow);
}

const kPoints = rows.map((row: any) => {
  const vals = KUTU_MACHINES.map(m => row[m]).filter(v => v !== null && v !== undefined);
  return vals.length > 0 ? Math.round(vals.reduce((a: number, b: number) => a + b, 0) / vals.length) : 100;
}).reverse();

const pPoints = petRows.map((row: any) => {
  const vals = PET_MACHINES.map(m => row[m]).filter(v => v !== null && v !== undefined);
  return vals.length > 0 ? Math.round(vals.reduce((a: number, b: number) => a + b, 0) / vals.length) : 100;
}).reverse();

const cPoints = camRows.map((row: any) => {
  const vals = CAM_MACHINES.map(m => row[m]).filter(v => v !== null && v !== undefined);
  return vals.length > 0 ? Math.round(vals.reduce((a: number, b: number) => a + b, 0) / vals.length) : 100;
}).reverse();

setKutuPoints(kPoints);
setPetPoints(pPoints);
setCamPoints(cPoints);

  setKutuData(kutu);
  setPetData(pet);
  setCamData(cam);
  setKutuEff(avg(kutu));
  setPetEff(avg(pet));
  setCamEff(avg(cam));
  setWeekData(rows);
  setPetWeekData(petRows);
  setCamWeekData(camRows);
  setTanks(tankData.data || []);
  setLastUpdated(new Date());
  setLoading(false);
}, [globalDate]);

  // İlk yükleme
  useEffect(() => {
    setLoading(true);
    fetchAll();
  }, [fetchAll]);

  // Realtime güncelleme
  useEffect(() => {
    const channel = supabase
      .channel("admin-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "machine_stop_logs" }, () => fetchAll())
      .on("postgres_changes", { event: "*", schema: "public", table: "machine_start_logs" }, () => fetchAll())
      .on("postgres_changes", { event: "*", schema: "public", table: "end_of_day_logs" }, () => fetchAll())
      .on("postgres_changes", { event: "*", schema: "public", table: "tank_logs" }, () => fetchAll())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [fetchAll]);

  const getTankColor = (pct: number) => pct >= 60 ? "#22c55e" : pct >= 30 ? "#f97316" : "#ef4444";
  const getTankIcon = (name: string) => name.includes("Azot") ? "N₂" : "CO₂";
  const getEffColor = (eff: number) => eff >= 90 ? "text-lime-400" : eff >= 75 ? "text-orange-400" : "text-red-400";

  return (
    <div className="min-h-screen bg-[#0a0f1e] text-white">
      {modalOpen && activeHat && (
        <DetailModal
          dateStr={modalDate}
          machines={activeHat.machines}
          hatName={activeHat.name}
          color={activeHat.color}
          onClose={() => { setModalOpen(false); setActiveHat(null); }}
        />
      )}

      <div className="p-6 space-y-6">
        {/* Tarih seçici */}
        <div className="flex items-center justify-between bg-[#0f172a] p-4 rounded-2xl border border-slate-700">
          <div>
            <h1 className="text-xl font-bold text-slate-200">Fabrika Yönetim Sistemi</h1>
            <p className="text-xs text-slate-600 mt-0.5">
              Son güncelleme: {lastUpdated.toLocaleTimeString("tr-TR")}
              <span className="ml-2 text-green-500">● Canlı</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => fetchAll()}
              className="w-8 h-8 bg-slate-800 hover:bg-slate-700 rounded-lg flex items-center justify-center transition-all"
              title="Yenile">
              <RefreshCw className="w-4 h-4 text-slate-400" />
            </button>
            <button onClick={() => changeDate(-1)} className="w-8 h-8 bg-slate-800 hover:bg-slate-700 rounded-lg flex items-center justify-center transition-all">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="relative bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-300 cursor-pointer"
              onClick={() => (document.getElementById("homeDateInput") as HTMLInputElement)?.showPicker()}>
              {new Date(globalDate).toLocaleDateString("tr-TR", { day: "2-digit", month: "long", year: "numeric" })}
              <input id="homeDateInput" type="date" value={globalDate}
                max={new Date().toISOString().split("T")[0]}
                onChange={(e) => setGlobalDate(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full" />
            </div>
            <button onClick={() => changeDate(1)} disabled={isToday} className="w-8 h-8 bg-slate-800 hover:bg-slate-700 rounded-lg flex items-center justify-center transition-all disabled:opacity-30">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Hat kartları */}
        <div className="grid grid-cols-4 gap-4">
          <HatCard
            hatName="KUTU HATTI" color="#84cc16"
            machines={KUTU_MACHINES} machineData={kutuData}
            eff={kutuEff} globalDate={globalDate}
            weekPoints={kutuPoints}
            onDetailClick={() => { setModalDate(globalDate); setActiveHat({ name: "KUTU HATTI", machines: KUTU_MACHINES, color: "#84cc16" }); setModalOpen(true); }}
          />
          <HatCard
            hatName="CAM HATTI" color="#38bdf8"
            machines={CAM_MACHINES} machineData={camData}
            eff={camEff} globalDate={globalDate}
            weekPoints={camPoints}
            onDetailClick={() => { setModalDate(globalDate); setActiveHat({ name: "CAM HATTI", machines: CAM_MACHINES, color: "#38bdf8" }); setModalOpen(true); }}
          />
          <HatCard
            hatName="PET HATTI" color="#c084fc"
            machines={PET_MACHINES} machineData={petData}
            eff={petEff} globalDate={globalDate}
            weekPoints={petPoints}
            onDetailClick={() => { setModalDate(globalDate); setActiveHat({ name: "PET HATTI", machines: PET_MACHINES, color: "#c084fc" }); setModalOpen(true); }}
          />

          {/* Tanklar */}
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-black text-sm text-blue-400">TANK DOLULUK ORANLARI</h3>
              <Link href="/dashboard/tanklar" className="text-xs text-slate-500 hover:text-blue-400 transition-all">Güncelle →</Link>
            </div>
            <div className="space-y-4">
              {tanks.map((tank) => {
                const cap = tank.capacity_kg || 100000;
                const filled = Math.round((tank.percentage / 100) * cap);
                const color = getTankColor(tank.percentage);
                const isAzot = tank.tank_name.includes("Azot");
                return (
                  <div key={tank.id} className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-black border flex-shrink-0 ${isAzot ? "bg-green-900/30 border-green-700 text-green-400" : "bg-blue-900/30 border-blue-700 text-blue-400"}`}>
                      {getTankIcon(tank.tank_name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-center">
                        <p className="text-xs font-bold text-slate-300">{tank.tank_name}</p>
                        <p className="text-lg font-black" style={{ color }}>%{tank.percentage}</p>
                      </div>
                      <p className="text-slate-500 text-xs">Kapasite: {cap.toLocaleString()} KG</p>
                      <div className="w-full bg-slate-700 rounded-full h-2 mt-1">
                        <div className="h-2 rounded-full transition-all" style={{ width: `${tank.percentage}%`, backgroundColor: color }} />
                      </div>
                     <p className="text-slate-500 text-xs mt-0.5">{filled.toLocaleString()} / {cap.toLocaleString()} KG | {tank.bar_level} bar</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Alt tablolar */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-5">
            <h3 className="text-xs font-black text-lime-400 mb-4">KUTU HATTI — AKTİF GÜNLER VERİMLİLİK RAPORU</h3>
            {weekData.length > 0 ? (
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-700 text-slate-500">
                    <th className="text-left p-2 font-semibold">TARİH</th>
                    {KUTU_MACHINES.map((m) => (
                      <th key={m} className="text-center p-2 font-semibold">{m.replace("Kutu ", "").toUpperCase()}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {weekData.map((row, i) => (
                    <tr key={i}
                      onClick={() => { setModalDate(row.dateStr); setActiveHat({ name: "KUTU HATTI", machines: KUTU_MACHINES, color: "#84cc16" }); setModalOpen(true); }}
                      className="border-b border-slate-800 hover:bg-slate-700/40 cursor-pointer transition-all">
                      <td className="p-2 text-slate-400 whitespace-nowrap">{row.date}</td>
                      {KUTU_MACHINES.map((m) => {
                        const v = row[m];
return <td key={m} className={`p-2 text-center font-black ${v !== null ? getEffColor(v) : "text-slate-600"}`}>
  {v !== null ? `%${v}` : "—"}
</td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className="flex items-center justify-center h-32 text-slate-600 italic">
                Henüz makine start kaydı bulunmuyor.
              </div>
            )}
          </div>

          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-5">
  <h3 className="text-xs font-black text-sky-400 mb-4">CAM HATTI — AKTİF GÜNLER VERİMLİLİK RAPORU</h3>
  {camWeekData.length > 0 ? (
    <table className="w-full text-xs">
      <thead>
        <tr className="border-b border-slate-700 text-slate-500">
          <th className="text-left p-2 font-semibold">TARİH</th>
          {CAM_MACHINES.map((m) => (
            <th key={m} className="text-center p-2 font-semibold">{m.replace("Cam ", "").toUpperCase()}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {camWeekData.map((row, i) => (
          <tr key={i}
            onClick={() => { setModalDate(row.dateStr); setActiveHat({ name: "CAM HATTI", machines: CAM_MACHINES, color: "#38bdf8" }); setModalOpen(true); }}
            className="border-b border-slate-800 hover:bg-slate-700/40 cursor-pointer transition-all">
            <td className="p-2 text-slate-400 whitespace-nowrap">{row.date}</td>
            {CAM_MACHINES.map((m) => {
             const v = row[m];
return <td key={m} className={`p-2 text-center font-black ${v !== null ? getEffColor(v) : "text-slate-600"}`}>
  {v !== null ? `%${v}` : "—"}
</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  ) : (
    <div className="flex items-center justify-center h-32 text-slate-600 italic">
      Henüz cam hattı verisi bulunmuyor.
    </div>
  )}
</div>

<div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-5">
  <h3 className="text-xs font-black text-purple-400 mb-4">PET HATTI — AKTİF GÜNLER VERİMLİLİK RAPORU</h3>
  {petWeekData.length > 0 ? (
    <table className="w-full text-xs">
      <thead>
        <tr className="border-b border-slate-700 text-slate-500">
          <th className="text-left p-2 font-semibold">TARİH</th>
          {PET_MACHINES.map((m) => (
            <th key={m} className="text-center p-2 font-semibold">{m.replace("Pet ", "").toUpperCase()}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {petWeekData.map((row, i) => (
          <tr key={i}
            onClick={() => { setModalDate(row.dateStr); setActiveHat({ name: "PET HATTI", machines: PET_MACHINES, color: "#c084fc" }); setModalOpen(true); }}
            className="border-b border-slate-800 hover:bg-slate-700/40 cursor-pointer transition-all">
            <td className="p-2 text-slate-400 whitespace-nowrap">{row.date}</td>
            {PET_MACHINES.map((m) => {
              const v = row[m];
return <td key={m} className={`p-2 text-center font-black ${v !== null ? getEffColor(v) : "text-slate-600"}`}>
  {v !== null ? `%${v}` : "—"}
</td>;
            })}
          </tr>
        ))}
      </tbody>
    </table>
  ) : (
    <div className="flex items-center justify-center h-32 text-slate-600 italic">
      Henüz pet hattı verisi bulunmuyor.
    </div>
  )}
</div>
        </div>
      </div>

      {loading && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40">
          <div className="bg-slate-800 rounded-2xl p-6 text-white font-bold">Yükleniyor...</div>
        </div>
      )}
    </div>
  );
}