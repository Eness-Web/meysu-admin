"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import AccessDenied from "@/components/AccessDenied";

function TankTower({ tank, onEdit }: { tank: any; onEdit: () => void }) {
  const isAzot = tank.tank_name.includes("Azot");
  const cap = tank.capacity_kg || 100000;
  const filledKg = Math.round((tank.percentage / 100) * cap);
  const color = tank.percentage >= 60 ? "#22c55e" : tank.percentage >= 30 ? "#f97316" : "#ef4444";
  const glowColor = tank.percentage >= 60 ? "shadow-green-500/20" : tank.percentage >= 30 ? "shadow-orange-500/20" : "shadow-red-500/20";

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="text-center">
        <p className="font-black text-lg" style={{ color: isAzot ? "#4ade80" : "#38bdf8" }}>
          {tank.tank_name.toUpperCase()}
        </p>
        <p className="text-slate-400 text-sm">Kapasite: {cap.toLocaleString("tr-TR")} KG</p>
      </div>

      <div className={`relative shadow-2xl ${glowColor}`}>
        <svg width="160" height="320" viewBox="0 0 160 320">
          <defs>
            <linearGradient id={`tank-${tank.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.9" />
              <stop offset="100%" stopColor={color} stopOpacity="0.5" />
            </linearGradient>
            <linearGradient id={`shine-${tank.id}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="white" stopOpacity="0.1" />
              <stop offset="40%" stopColor="white" stopOpacity="0.05" />
              <stop offset="100%" stopColor="white" stopOpacity="0" />
            </linearGradient>
            <clipPath id={`clip-${tank.id}`}>
              <rect x="10" y="30" width="140" height="240" rx="8" />
            </clipPath>
          </defs>
          <rect x="35" y="280" width="12" height="35" fill="#334155" rx="2" />
          <rect x="113" y="280" width="12" height="35" fill="#334155" rx="2" />
          <rect x="25" y="272" width="110" height="12" fill="#475569" rx="4" />
          <rect x="10" y="30" width="140" height="248" fill="#1e293b" rx="10" stroke="#334155" strokeWidth="2" />
          <g clipPath={`url(#clip-${tank.id})`}>
            <rect x="10" y={30 + 240 - (tank.percentage / 100) * 240} width="140" height={(tank.percentage / 100) * 240} fill={`url(#tank-${tank.id})`} />
            <ellipse cx="80" cy={30 + 240 - (tank.percentage / 100) * 240} rx="70" ry="6" fill={color} opacity="0.7" />
          </g>
          <rect x="10" y="30" width="140" height="248" fill={`url(#shine-${tank.id})`} rx="10" />
          <ellipse cx="80" cy="30" rx="70" ry="12" fill="#334155" stroke="#475569" strokeWidth="2" />
          <ellipse cx="80" cy="30" rx="50" ry="8" fill="#475569" />
          <rect x="70" y="5" width="20" height="28" fill="#475569" rx="3" />
          <rect x="65" y="3" width="30" height="6" fill="#64748b" rx="2" />
          <rect x="70" y="278" width="20" height="15" fill="#475569" rx="3" />
          {[0, 25, 50, 75, 100].map((v) => (
            <g key={v}>
              <line x1="150" y1={30 + 240 - (v / 100) * 240} x2="155" y2={30 + 240 - (v / 100) * 240} stroke="#475569" strokeWidth="1" />
              <text x="158" y={30 + 240 - (v / 100) * 240 + 4} fill="#64748b" fontSize="8">%{v}</text>
            </g>
          ))}
          <text x="80" y="130" textAnchor="middle" fill="white" fontSize="28" fontWeight="900" opacity="0.3">
            {isAzot ? "N₂" : "CO₂"}
          </text>
          <text x="80" y="190" textAnchor="middle" fill="white" fontSize="20" fontWeight="900">
            %{tank.percentage}
          </text>
          <text x="80" y="215" textAnchor="middle" fill="white" fontSize="12" opacity="0.7">
            {filledKg.toLocaleString("tr-TR")} KG
          </text>
        </svg>
      </div>

      <div className="bg-slate-800 border border-slate-700 rounded-xl p-4 w-48 space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Doluluk</span>
          <span className="font-black" style={{ color }}>%{tank.percentage}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Miktar</span>
          <span className="text-white font-bold">{filledKg.toLocaleString("tr-TR")} KG</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Kapasite</span>
          <span className="text-slate-300">{cap.toLocaleString("tr-TR")} KG</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-400">Basınç</span>
          <span className="text-white font-bold">{tank.bar_level} BAR</span>
        </div>
        <div className="w-full bg-slate-700 rounded-full h-2 mt-1">
          <div className="h-2 rounded-full transition-all" style={{ width: `${tank.percentage}%`, backgroundColor: color }} />
        </div>
        <p className="text-slate-500 text-xs text-center">
          Son güncelleme: {new Date(tank.updated_at).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}
        </p>
        <button onClick={onEdit}
          className="w-full py-2 rounded-lg font-bold text-sm transition-all mt-1"
          style={{ backgroundColor: `${color}20`, color, border: `1px solid ${color}40` }}>
          Güncelle
        </button>
      </div>
    </div>
  );
}

export default function TanklarPage() {
  const [tanks, setTanks] = useState<any[]>([]);
  const [editing, setEditing] = useState<any | null>(null);
  const [editKg, setEditKg] = useState("");
  const [editBar, setEditBar] = useState("");
  const [editCapacity, setEditCapacity] = useState("");
  const [saving, setSaving] = useState(false);
  const [userName, setUserName] = useState("admin");
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
  supabase.auth.getSession().then(({ data: { session } }) => {
    if (session) {
      setUserName(session.user.user_metadata?.display_name || "admin");
      setUserRole(session.user.user_metadata?.role || null);
    }
  });
  fetchTanks();
}, []);

  const fetchTanks = async () => {
    const { data } = await supabase.from("tank_logs").select("*").order("tank_name");
    if (data) setTanks(data);
  };

  const handleSave = async () => {
    const kg = Number(editKg);
    const bar = Number(editBar);
    const cap = Number(editCapacity) || editing.capacity_kg || 100000;
    if (kg < 0 || kg > cap) { toast.error(`KG değeri 0 ile ${cap.toLocaleString("tr-TR")} arasında olmalı`); return; }
    const pct = Math.round((kg / cap) * 100);
    setSaving(true);
    try {
      const { error } = await supabase.from("tank_logs").update({
        percentage: pct,
        bar_level: bar,
        capacity_kg: cap,
        updated_at: new Date().toISOString(),
        updated_by: userName,
      }).eq("id", editing.id);
      if (error) throw error;
      toast.success(`Tank güncellendi! %${pct} (${kg.toLocaleString("tr-TR")} KG)`);
      setEditing(null);
      fetchTanks();
    } catch { toast.error("Hata oluştu"); }
    finally { setSaving(false); }
  };

  // Anlık yüzde hesapla
  const previewPct = editing
    ? Math.min(100, Math.round((Number(editKg) / (Number(editCapacity) || editing.capacity_kg || 100000)) * 100))
    : 0;
  
    if (userRole !== null && !["admin", "uretim_muduru", "fabrika_yoneticisi", "enerji_muduru"].includes(userRole)) {
  return <AccessDenied/>;
}

  return (
    <div className="min-h-screen bg-[#0a0f1e] text-white">
      <div className="border-b border-slate-800 px-6 py-3">
        <h2 className="text-xl font-black text-white">Tanklar</h2>
        <p className="text-slate-400 text-sm">KG bazında doluluk ve basınç seviyeleri</p>
      </div>

      <div className="p-8">
        <div className="flex items-end justify-center gap-16 py-8">
          {tanks.map((tank) => (
            <TankTower key={tank.id} tank={tank} onEdit={() => {
              setEditing(tank);
              const cap = tank.capacity_kg || 100000;
              const kg = Math.round((tank.percentage / 100) * cap);
              setEditKg(kg.toString());
              setEditBar(tank.bar_level.toString());
              setEditCapacity(cap.toString());
            }} />
          ))}
        </div>

        <div className="mt-8 bg-slate-800/50 border border-slate-700 rounded-2xl p-6">
          <h3 className="font-black text-slate-300 mb-4">Tank Özeti</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700 text-slate-400">
                <th className="text-left p-3">Tank Adı</th>
                <th className="text-center p-3">Doluluk %</th>
                <th className="text-center p-3">Miktar (KG)</th>
                <th className="text-center p-3">Kapasite (KG)</th>
                <th className="text-center p-3">Basınç</th>
                <th className="text-center p-3">Son Güncelleme</th>
                <th className="text-center p-3">Güncelleyen</th>
              </tr>
            </thead>
            <tbody>
              {tanks.map((tank) => {
                const cap = tank.capacity_kg || 100000;
                const filledKg = Math.round((tank.percentage / 100) * cap);
                const c = tank.percentage >= 60 ? "text-green-400" : tank.percentage >= 30 ? "text-orange-400" : "text-red-400";
                return (
                  <tr key={tank.id} className="border-b border-slate-700/50 hover:bg-slate-700/20">
                    <td className="p-3 font-bold text-white">{tank.tank_name}</td>
                    <td className={`p-3 text-center font-black text-lg ${c}`}>%{tank.percentage}</td>
                    <td className="p-3 text-center text-slate-300">{filledKg.toLocaleString("tr-TR")} KG</td>
                    <td className="p-3 text-center text-slate-400">{cap.toLocaleString("tr-TR")} KG</td>
                    <td className="p-3 text-center text-slate-300">{tank.bar_level} BAR</td>
                    <td className="p-3 text-center text-slate-400 text-xs">{new Date(tank.updated_at).toLocaleString("tr-TR")}</td>
                    <td className="p-3 text-center text-slate-400 text-xs">{tank.updated_by}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-600 rounded-2xl p-6 w-full max-w-sm">
            <h3 className="font-black text-xl mb-1">{editing.tank_name}</h3>
            <p className="text-slate-400 text-sm mb-5">KG cinsinden değer girin</p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-300 mb-2">
                  Kapasite (KG)
                </label>
                <input type="number" value={editCapacity} onChange={(e) => setEditCapacity(e.target.value)}
                  className="w-full bg-slate-700 border border-slate-600 rounded-xl p-3 text-xl font-black text-white focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-300 mb-2">
                  Mevcut Miktar (KG)
                </label>
                <input type="number" value={editKg} onChange={(e) => setEditKg(e.target.value)}
                  min="0" max={editCapacity}
                  className="w-full bg-slate-700 border border-slate-600 rounded-xl p-3 text-2xl font-black text-white focus:border-blue-500 outline-none" />
                {editKg && (
                  <p className="text-slate-400 text-sm mt-1">
                    = %{previewPct} doluluk
                  </p>
                )}
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-300 mb-2">Basınç (BAR)</label>
                <input type="number" value={editBar} onChange={(e) => setEditBar(e.target.value)}
                  step="0.1" min="0"
                  className="w-full bg-slate-700 border border-slate-600 rounded-xl p-3 text-2xl font-black text-white focus:border-blue-500 outline-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={handleSave} disabled={saving}
                  className="flex-1 h-12 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl transition-all">
                  {saving ? "Kaydediliyor..." : "Kaydet"}
                </button>
                <button onClick={() => setEditing(null)}
                  className="px-5 h-12 bg-slate-700 hover:bg-slate-600 text-slate-300 font-bold rounded-xl transition-all">
                  İptal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}