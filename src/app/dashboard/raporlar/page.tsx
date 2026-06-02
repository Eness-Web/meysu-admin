"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ChevronLeft, ChevronRight, CheckCircle } from "lucide-react";
import AccessDenied from "@/components/AccessDenied";
import { calcEff } from "@/lib/kpi";

const HATLAR = {
  "KUTU": ["Kutu Dolum", "Kutu Paketleme", "Kutu Paletleme", "Kutu Depal"],
  "PET":  ["Pet Dolum", "Pet Şişirme", "Pet Etiketleme", "Pet Paketleme", "Pet Paletleme"],
  "CAM":["Cam Dolum", "Cam Paketleme", "Cam Paletleme", "Cam Etiket", "Cam Depal"],
};

const HAT_COLORS: Record<string, string> = {
  "KUTU": "#84cc16",
  "PET":  "#c084fc",
  "CAM":  "#38bdf8",
};


const MAKINE_TIPLERI = ["Hepsi", "Dolum", "Paketleme", "Paletleme", "Depal", "Şişirme", "Etiketleme"];



function getEffColor(e: number) { return e >= 90 ? "text-lime-400" : e >= 75 ? "text-orange-400" : "text-red-400"; }
function getEffBg(e: number) { return e >= 90 ? "bg-lime-500" : e >= 75 ? "bg-orange-400" : "bg-red-500"; }

function MachineCard({ machine, stops, eod, days, color }: { machine: string; stops: any[]; eod: any[]; days: string[]; color: string }) {
  const mStops = stops.filter(s => s.machine_name === machine);
  const mEod = eod.filter(e => e.machine_name === machine);
  const totalStopMin = mStops.reduce((a, s) => a + (s.duration_minutes || 0), 0);
  const totalNet = mEod.reduce((a, e) => a + (e.net_cans || 0), 0);
  const stopCount = mStops.length;

  const avgEff = days.length > 0
    ? Math.round(days.reduce((a, ds) => {
        const dMin = mStops.filter(s => s.created_at?.startsWith(ds)).reduce((x, s) => x + (s.duration_minutes || 0), 0);
        const dEod = mEod.find(e => e.created_at?.startsWith(ds));
        return a + calcEff(machine, dMin, dEod?.net_cans);
      }, 0) / days.length)
    : 0;

  const reasonMap: Record<string, number> = {};
  mStops.forEach(s => { reasonMap[s.stop_reason] = (reasonMap[s.stop_reason] || 0) + (s.duration_minutes || 0); });
  const topReason = Object.entries(reasonMap).sort((a, b) => b[1] - a[1])[0];

  const hat = machine.split(" ")[0].toUpperCase(); // "KUTU", "PET", "CAM"

  return (
    <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full mb-1 inline-block"
            style={{ backgroundColor: HAT_COLORS[hat] + "30", color: HAT_COLORS[hat] }}>
            {hat} Hattı
          </span>
          <h3 className="font-black text-slate-200">{machine}</h3>
        </div>
        <span className={`text-2xl font-black ${getEffColor(avgEff)}`}>%{avgEff}</span>
      </div>
      <div className="w-full bg-slate-700 rounded-full h-2 mb-3">
        <div className={`h-2 rounded-full ${getEffBg(avgEff)}`} style={{ width: `${avgEff}%` }} />
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-slate-800 rounded-lg p-2">
          <p className="text-xs text-slate-500">Duruş</p>
          <p className="text-red-400 font-black">{stopCount}×</p>
        </div>
        <div className="bg-slate-800 rounded-lg p-2">
          <p className="text-xs text-slate-500">Süre</p>
          <p className="text-orange-400 font-black">{totalStopMin}dk</p>
        </div>
        <div className="bg-slate-800 rounded-lg p-2">
          <p className="text-xs text-slate-500">Üretim</p>
          <p className="text-blue-400 font-black text-xs">{totalNet > 0 ? totalNet.toLocaleString("tr-TR") : "—"}</p>
        </div>
      </div>
      {topReason && (
        <div className="mt-2 bg-red-900/20 border border-red-800 rounded-lg p-2">
          <p className="text-xs text-slate-500">En Sık Duruş</p>
          <p className="text-xs text-red-300 font-bold truncate">⚠ {topReason[0]} — {topReason[1]}dk</p>
        </div>
      )}
    </div>
  );
}

function StopReasonChart({ stops, machines }: { stops: any[]; machines: string[] }) {
  const filtered = stops.filter(s => machines.includes(s.machine_name));
  const reasonMap: Record<string, { totalMin: number; count: number }> = {};
  filtered.forEach(s => {
    if (!reasonMap[s.stop_reason]) reasonMap[s.stop_reason] = { totalMin: 0, count: 0 };
    reasonMap[s.stop_reason].totalMin += s.duration_minutes || 0;
    reasonMap[s.stop_reason].count++;
  });
  const reasons = Object.entries(reasonMap).sort((a, b) => b[1].totalMin - a[1].totalMin).slice(0, 6);
  const max = reasons[0]?.[1].totalMin || 1;

  if (reasons.length === 0) return (
    <div className="flex items-center justify-center h-32 text-slate-600">
      <div className="text-center">
        <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
        <p className="text-sm font-bold">Bu dönemde duruş yok</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-2">
      {reasons.map(([reason, data], i) => (
        <div key={reason} className="flex items-center gap-3">
          <div className="w-28 text-right flex-shrink-0">
            <p className="text-xs text-slate-300 font-semibold truncate">{reason}</p>
          </div>
          <div className="flex-1 flex items-center gap-2">
            <div className="flex-1 bg-slate-700 rounded-full h-5 overflow-hidden">
              <div className="h-5 rounded-full flex items-center justify-end pr-2 transition-all"
                style={{ width: `${(data.totalMin / max) * 100}%`, backgroundColor: i === 0 ? "#ef4444" : "#f97316", minWidth: "40px" }}>
                <span className="text-xs font-black text-white">{data.totalMin}dk</span>
              </div>
            </div>
            <span className="text-xs text-slate-500 w-8">{data.count}×</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function RaporlarPage() {
  const [mode, setMode] = useState<"haftalik" | "aylik">("haftalik");
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedTip, setSelectedTip] = useState("Hepsi");
  const [stopLogs, setStopLogs] = useState<any[]>([]);
  const [endOfDay, setEndOfDay] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const isToday = endDate === new Date().toISOString().split("T")[0];
  const [userRole, setUserRole] = useState<string | null>(null);

 useEffect(() => {
  supabase.auth.getSession().then(({ data: { session } }) => {
    setUserRole(session?.user?.user_metadata?.role || null);
  });
  fetchData();
}, [mode, endDate]);

  const fetchData = async () => {
    setLoading(true);
    const end = new Date(endDate);
    const start = new Date(endDate);
    start.setDate(start.getDate() - (mode === "haftalik" ? 6 : 29));

    const [stops, eod] = await Promise.all([
      supabase.from("machine_stop_logs").select("*").gte("created_at", start.toISOString()).lte("created_at", end.toISOString() + "T23:59:59").order("created_at", { ascending: false }),
      supabase.from("end_of_day_logs").select("*").gte("created_at", start.toISOString()).lte("created_at", end.toISOString() + "T23:59:59"),
    ]);
    setStopLogs(stops.data || []);
    setEndOfDay(eod.data || []);
    setLoading(false);
  };

  const changeDate = (days: number) => {
    const d = new Date(endDate);
    d.setDate(d.getDate() + days);
    if (d <= new Date()) setEndDate(d.toISOString().split("T")[0]);
  };

  const endD = new Date(endDate);
  const startD = new Date(endDate);
  startD.setDate(startD.getDate() - (mode === "haftalik" ? 6 : 29));

  const days: string[] = [];
  for (let d = new Date(startD); d <= endD; d.setDate(d.getDate() + 1)) {
    days.push(d.toISOString().split("T")[0]);
  }

  // Tüm aktif makineler
  const allMachines = [
    ...HATLAR["KUTU"],
    ...HATLAR["PET"],
    ...HATLAR["CAM"],
  ];

  // Seçilen tipe göre filtrele
  const filteredMachines = selectedTip === "Hepsi"
    ? allMachines
    : allMachines.filter(m => m.includes(selectedTip));

  // Veri olan makineler
  const activeMachines = filteredMachines.filter(machine => {
    const hasStop = stopLogs.some(s => s.machine_name === machine);
    const hasEod = endOfDay.some(e => e.machine_name === machine);
    return hasStop || hasEod;
  });

  // Özet istatistikler
  const totalStopMin = stopLogs.filter(s => filteredMachines.includes(s.machine_name)).reduce((a, s) => a + (s.duration_minutes || 0), 0);
  const totalStopCount = stopLogs.filter(s => filteredMachines.includes(s.machine_name)).length;
  const totalNet = endOfDay.filter(e => filteredMachines.includes(e.machine_name)).reduce((a, e) => a + (e.net_cans || 0), 0);

  if (userRole !== null && !["admin", "uretim_muduru", "fabrika_yoneticisi", "kutu_amiri", "pet_amiri", "cam_amiri", "muhendis"].includes(userRole)) {
  return <AccessDenied />;
}

  return (
    <div className="min-h-screen bg-[#0a0f1e] text-white">
      {/* Header */}
      <div className="border-b border-slate-800 px-6 py-3 flex items-center justify-between flex-wrap gap-3">
        <h2 className="text-xl font-black"> Raporlar</h2>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Haftalık/Aylık */}
          <div className="flex bg-slate-800 rounded-xl p-1">
            {(["haftalik", "aylik"] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${mode === m ? "bg-slate-600 text-white" : "text-slate-400"}`}>
                {m === "haftalik" ? "Haftalık" : "Aylık"}
              </button>
            ))}
          </div>

          {/* Tarih */}
          <div className="flex items-center gap-1">
            <button onClick={() => changeDate(-(mode === "haftalik" ? 7 : 30))}
              className="w-8 h-8 bg-slate-800 hover:bg-slate-700 rounded-lg flex items-center justify-center">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="relative bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-300 cursor-pointer"
              onClick={() => (document.getElementById("dateInput") as HTMLInputElement)?.showPicker()}>
              {startD.toLocaleDateString("tr-TR", { day: "2-digit", month: "short" })} —{" "}
              {endD.toLocaleDateString("tr-TR", { day: "2-digit", month: "short", year: "numeric" })}
              <input id="dateInput" type="date" value={endDate} max={new Date().toISOString().split("T")[0]}
                onChange={(e) => setEndDate(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer w-full" />
            </div>
            <button onClick={() => changeDate(mode === "haftalik" ? 7 : 30)} disabled={isToday}
              className="w-8 h-8 bg-slate-800 hover:bg-slate-700 rounded-lg flex items-center justify-center disabled:opacity-30">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Makine tipi seçici */}
      <div className="px-6 py-3 border-b border-slate-800 flex items-center gap-2 flex-wrap">
        <p className="text-xs text-slate-500 font-bold">MAKİNE TİPİ:</p>
        {MAKINE_TIPLERI.map((tip) => (
          <button key={tip} onClick={() => setSelectedTip(tip)}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold transition-all ${selectedTip === tip ? "bg-lime-600 text-white" : "bg-slate-800 text-slate-400 hover:text-white"}`}>
            {tip === "Hepsi" ? " Hepsi" : tip}
            {tip !== "Hepsi" && (
              <span className="ml-1 opacity-60">
                ({allMachines.filter(m => m.includes(tip)).length})
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64 text-slate-400">Yükleniyor...</div>
      ) : (
        <div className="p-6 space-y-6">
          {/* Özet */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-5">
              <p className="text-xs text-slate-500 mb-1">Toplam Duruş Süresi</p>
              <p className="text-4xl font-black text-red-400">{totalStopMin} dk</p>
              <p className="text-slate-600 text-xs mt-1">{totalStopCount} kez | {Math.round(totalStopMin / 60 * 10) / 10} saat</p>
            </div>
            <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-5">
              <p className="text-xs text-slate-500 mb-1">Toplam Üretim</p>
              <p className="text-4xl font-black text-blue-400">{totalNet > 0 ? totalNet.toLocaleString("tr-TR") : "—"}</p>
              <p className="text-slate-600 text-xs mt-1">{totalNet > 0 ? "adet" : "Kapanış verisi yok"}</p>
            </div>
            <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-5">
              <p className="text-xs text-slate-500 mb-1">Aktif Makine</p>
              <p className="text-4xl font-black text-lime-400">{activeMachines.length}</p>
              <p className="text-slate-600 text-xs mt-1">/ {filteredMachines.length} toplam</p>
            </div>
          </div>

          {/* Makine kartları — hat bazlı grupla */}
          {Object.entries(HATLAR).map(([hat, machines]) => {
            const filtered = selectedTip === "Hepsi"
              ? machines
              : machines.filter(m => m.includes(selectedTip));

            const active = filtered.filter(m =>
              stopLogs.some(s => s.machine_name === m) || endOfDay.some(e => e.machine_name === m)
            );

            if (filtered.length === 0) return null;

            return (
              <div key={hat}>
                <div className="flex items-center gap-3 mb-3">
                  <h3 className="font-black text-sm" style={{ color: HAT_COLORS[hat] }}>{hat} HATTI</h3>
                  {machines.length === 0 && (
                    <span className="text-xs bg-slate-800 text-slate-500 px-2 py-0.5 rounded-full">Yakında</span>
                  )}
                  {active.length === 0 && machines.length > 0 && (
                    <span className="text-xs bg-slate-800 text-slate-500 px-2 py-0.5 rounded-full">Bu dönemde veri yok</span>
                  )}
                </div>
                {active.length > 0 ? (
                  <div className="grid grid-cols-4 gap-4">
                    {active.map(machine => (
                      <MachineCard key={machine} machine={machine} stops={stopLogs} eod={endOfDay} days={days} color={HAT_COLORS[hat]} />
                    ))}
                  </div>
                ) : machines.length > 0 ? (
                  <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-8 text-center text-slate-600">
                    <p className="text-4xl mb-2"></p>
                    <p className="font-bold">Bu dönemde veri bulunamadı</p>
                  </div>
                ) : (
                  <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-8 text-center text-slate-600">
                    <p className="text-4xl mb-2">🚧</p>
                    <p className="font-bold">Yakında aktif olacak</p>
                  </div>
                )}
              </div>
            );
          })}

          {/* Duruş nedeni analizi */}
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-5">
            <h3 className="font-black text-slate-200 mb-4">
              Duruş Nedeni Analizi —{" "}
              <span className="text-lime-400">{selectedTip === "Hepsi" ? "Tüm Makineler" : selectedTip}</span>
            </h3>
            <StopReasonChart stops={stopLogs} machines={filteredMachines} />
          </div>
        </div>
      )}
    </div>
  );
}