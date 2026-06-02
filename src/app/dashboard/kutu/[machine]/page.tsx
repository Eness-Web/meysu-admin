"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/integrations/supabase/client";
import Link from "next/link";
import { ArrowLeft, AlertTriangle, Clock, CheckCircle, TrendingDown } from "lucide-react";
import AccessDenied from "@/components/AccessDenied";
import { todayTR, startOfDayTR, endOfDayTR } from "@/lib/dateUtils";

export default function MachineDetailPage() {
  const params = useParams();
  const machineName = decodeURIComponent(params.machine as string);
  const [stopLogs, setStopLogs] = useState<any[]>([]);
  const [stopReasons, setStopReasons] = useState<any[]>([]);
  const [todayData, setTodayData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
  supabase.auth.getSession().then(({ data: { session } }) => {
    setUserRole(session?.user?.user_metadata?.role || null);
  });
  fetchData();
}, [machineName])

  const fetchData = async () => {
    setLoading(true);
    const today = todayTR();
    const monthAgo = new Date();
    monthAgo.setDate(monthAgo.getDate() - 30);

    const [monthStops, todayStops, todayStart] = await Promise.all([
      supabase.from("machine_stop_logs").select("*")
        .eq("machine_name", machineName)
        .gte("created_at", monthAgo.toISOString())
        .order("created_at", { ascending: false }),
      supabase.from("machine_stop_logs").select("*")
        .eq("machine_name", machineName)
        .gte("created_at", startOfDayTR(today))
        .lte("created_at", endOfDayTR(today))
        .order("created_at", { ascending: false }),
      supabase.from("machine_start_logs").select("*")
        .eq("machine_name", machineName)
        .gte("start_time", today)
        .order("start_time", { ascending: false })
        .limit(1),
    ]);

    // Duruş nedeni istatistikleri
    const reasonMap: Record<string, { count: number; totalMin: number }> = {};
    (monthStops.data || []).forEach((s: any) => {
      if (!reasonMap[s.stop_reason]) reasonMap[s.stop_reason] = { count: 0, totalMin: 0 };
      reasonMap[s.stop_reason].count++;
      reasonMap[s.stop_reason].totalMin += s.duration_minutes || 0;
    });
    const reasons = Object.entries(reasonMap)
      .map(([reason, data]) => ({ reason, ...data }))
      .sort((a, b) => b.totalMin - a.totalMin);

    // Bugünkü durum
    const activeStop = (todayStops.data || []).find((s: any) => !s.end_time);
    const todayStopMin = (todayStops.data || []).reduce((a: number, s: any) => a + (s.duration_minutes || 0), 0);
    const hasStart = (todayStart.data || []).length > 0;

    let status = "idle";
    if (activeStop) status = "stopped";
    else if (hasStart) status = "running";

    setStopLogs(monthStops.data || []);
    setStopReasons(reasons);
    setTodayData({ activeStop, todayStopMin, stopCount: (todayStops.data || []).length, status });
    setLoading(false);
  };

  const fmt = (iso: string) => new Date(iso).toLocaleString("tr-TR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });

  const totalStopMin = stopLogs.reduce((a, s) => a + (s.duration_minutes || 0), 0);
  const maxReasonMin = stopReasons[0]?.totalMin || 1;

  if (userRole !== null && !["admin", "uretim_muduru", "fabrika_yoneticisi", "kutu_amiri", "muhendis"].includes(userRole)) {
  return <AccessDenied />;
}
  if (loading) return (
    <div className="min-h-screen bg-[#0a0f1e] flex items-center justify-center">
      <p className="text-white">Yükleniyor...</p>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0a0f1e] text-white">
      {/* Header */}
      <div className="border-b border-slate-800 px-6 py-4 flex items-center gap-4">
        <Link href="/dashboard" className="w-9 h-9 bg-slate-800 hover:bg-slate-700 rounded-xl flex items-center justify-center transition-all">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <p className="text-slate-500 text-xs">Kutu Hattı</p>
          <h2 className="text-2xl font-black">{machineName} Makinesi</h2>
        </div>
        <div className="ml-auto">
          <span className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm border ${
            todayData?.status === "running" ? "bg-green-900/30 border-green-700 text-green-400" :
            todayData?.status === "stopped" ? "bg-red-900/30 border-red-700 text-red-400" :
            "bg-slate-800 border-slate-700 text-slate-400"
          }`}>
            <div className={`w-2 h-2 rounded-full ${
              todayData?.status === "running" ? "bg-green-400 animate-pulse" :
              todayData?.status === "stopped" ? "bg-red-400 animate-pulse" :
              "bg-slate-500"
            }`} />
            {todayData?.status === "running" ? "Çalışıyor" :
             todayData?.status === "stopped" ? "Durdu" : "Pasif"}
          </span>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Bugünkü özet */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-2">
              <AlertTriangle className="w-5 h-5 text-red-400" />
              <p className="text-slate-400 text-sm">Bugün Duruş Sayısı</p>
            </div>
            <p className="text-4xl font-black text-red-400">{todayData?.stopCount || 0}</p>
            <p className="text-slate-500 text-xs mt-1">adet duruş</p>
          </div>
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-2">
              <Clock className="w-5 h-5 text-orange-400" />
              <p className="text-slate-400 text-sm">Bugün Toplam Duruş</p>
            </div>
            <p className="text-4xl font-black text-orange-400">{todayData?.todayStopMin || 0}</p>
            <p className="text-slate-500 text-xs mt-1">dakika</p>
          </div>
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-5">
            <div className="flex items-center gap-3 mb-2">
              <TrendingDown className="w-5 h-5 text-yellow-400" />
              <p className="text-slate-400 text-sm">Son 30 Gün Toplam</p>
            </div>
            <p className="text-4xl font-black text-yellow-400">{totalStopMin}</p>
            <p className="text-slate-500 text-xs mt-1">dakika ({stopLogs.length} duruş)</p>
          </div>
        </div>

        {/* Aktif duruş uyarısı */}
        {todayData?.activeStop && (
          <div className="bg-red-900/20 border-2 border-red-700 rounded-2xl p-5 flex items-start gap-4">
            <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse mt-1 flex-shrink-0" />
            <div>
              <p className="font-black text-red-400 text-lg">⚠️ AKTİF DURUŞ VAR!</p>
              <p className="text-red-300 font-bold mt-1">{todayData.activeStop.stop_reason}</p>
              <p className="text-red-400/70 text-sm mt-1">
                Başlangıç: {fmtTime(todayData.activeStop.start_time)} |
                Personel: {todayData.activeStop.personnel_name}
              </p>
              <p className="text-yellow-400 text-sm mt-2 font-bold">
                🔧 Bu arıza çözüldükten sonra bir dahaki duruşta kontrol edilecek!
              </p>
            </div>
          </div>
        )}

        {/* Duruş nedeni istatistikleri */}
        {stopReasons.length > 0 && (
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-5">
            <h3 className="font-black text-slate-200 mb-1">Son 30 Gün — Duruş Nedeni Analizi</h3>
            <p className="text-slate-500 text-xs mb-4">En fazla süreye göre sıralandı</p>
            <div className="space-y-3">
              {stopReasons.map((r, i) => (
                <div key={r.reason} className={`rounded-xl p-4 border ${i === 0 ? "bg-red-900/20 border-red-800" : "bg-slate-800/50 border-slate-700"}`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {i === 0 && <span className="text-red-400 text-xs font-black bg-red-900/50 px-2 py-0.5 rounded-full">EN FAZLA</span>}
                      <p className={`font-bold ${i === 0 ? "text-red-300" : "text-slate-200"}`}>{r.reason}</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-black text-lg ${i === 0 ? "text-red-400" : "text-orange-400"}`}>{r.totalMin} dk</p>
                      <p className="text-slate-500 text-xs">{r.count} kez</p>
                    </div>
                  </div>
                  <div className="w-full bg-slate-700 rounded-full h-2">
                    <div className={`h-2 rounded-full transition-all ${i === 0 ? "bg-red-500" : "bg-orange-400"}`}
                      style={{ width: `${(r.totalMin / maxReasonMin) * 100}%` }} />
                  </div>
                  {i === 0 && (
                    <p className="text-red-400/70 text-xs mt-2">
                       Bir sonraki duruşta bu arıza kontrol edilmeli!
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Son 30 günlük duruş kayıtları */}
        <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-5">
          <h3 className="font-black text-slate-200 mb-4">Son 30 Gün — Tüm Duruş Kayıtları</h3>
          {stopLogs.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
              <p className="text-green-400 font-bold">Son 30 günde duruş kaydı yok!</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {stopLogs.map((log) => (
                <div key={log.id} className={`rounded-xl p-4 border ${!log.end_time ? "bg-red-900/20 border-red-800" : "bg-slate-800/50 border-slate-700"}`}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-bold text-slate-200">{log.stop_reason}</p>
                        {!log.end_time && (
                          <span className="text-xs bg-red-900 text-red-300 px-2 py-0.5 rounded-full animate-pulse font-bold">Açık</span>
                        )}
                      </div>
                      <p className="text-slate-400 text-xs">
                         {fmt(log.start_time)}
                        {log.end_time && ` → ${fmtTime(log.end_time)}`}
                      </p>
                      <p className="text-slate-500 text-xs mt-0.5">
                        👤 {log.personnel_name} | {log.shift}
                      </p>
                      {log.solution && (
                        <p className="text-green-400 text-xs mt-1">✓ Çözüm: {log.solution}</p>
                      )}
                    </div>
                    <div className="text-right ml-4 flex-shrink-0">
                      {log.end_time ? (
  <div>
    <p className="text-red-400 font-black text-xl">{log.duration_minutes || 0}</p>
    <p className="text-slate-500 text-xs">dakika</p>
  </div>
) : (
  <p className="text-red-400 font-black text-sm animate-pulse">Devam ediyor</p>
)}
                    </div>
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