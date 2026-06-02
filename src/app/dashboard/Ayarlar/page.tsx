"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, Mail, Send, Target, Building2, Calendar, Edit2, Check, X, ChevronDown, ChevronRight } from "lucide-react";

const HATLAR = ["KUTU", "PET", "CAM"];
const HAT_COLORS: Record<string, string> = {
  "KUTU": "text-lime-400",
  "PET": "text-purple-400", 
  "CAM": "text-sky-400",
};
const HAT_BG: Record<string, string> = {
  "KUTU": "bg-lime-900/20 border-lime-700",
  "PET": "bg-purple-900/20 border-purple-700",
  "CAM": "bg-sky-900/20 border-sky-700",
};



export default function AyarlarPage() {
  const [activeTab, setActiveTab] = useState<"hedefler" | "alicilar">("hedefler");
  const [settings, setSettings] = useState<any>(null);
  const [recipients, setRecipients] = useState<any[]>([]);
  const [schedule, setSchedule] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState("");
  const [newKutu, setNewKutu] = useState(false);
  const [newPet, setNewPet] = useState(false);
  const [newCam, setNewCam] = useState(false);
  const [addingRecipient, setAddingRecipient] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState<string | null>(null);
  const [editProduct, setEditProduct] = useState("");
  const [editCapacity, setEditCapacity] = useState("");
  const [editStartDate, setEditStartDate] = useState("");
  const [editEndDate, setEditEndDate] = useState("");
  const [addingSchedule, setAddingSchedule] = useState(false);
  const [newHat, setNewHat] = useState("KUTU");
  const [newWeek, setNewWeek] = useState(1);
  const [newProduct, setNewProduct] = useState("");
  const [newCapacity, setNewCapacity] = useState("");
  const [newStartDate, setNewStartDate] = useState("");
  const [newEndDate, setNewEndDate] = useState("");
  const [planStartDate, setPlanStartDate] = useState("");
  const [planEndDate, setPlanEndDate] = useState("");
const [sendingPlan, setSendingPlan] = useState(false);
const [userRole, setUserRole] = useState<string | null>(null);

useEffect(() => {
  supabase.auth.getSession().then(({ data: { session } }) => {
    const role = session?.user?.user_metadata?.role || "";
    setUserRole(role);
    fetchAll();
  });
}, []);

  const fetchAll = async () => {
    setLoading(true);
    const [s, r, sc] = await Promise.all([
      supabase.from("report_settings").select("*").limit(1).single(),
      supabase.from("report_recipients").select("*").order("created_at"),
      supabase.from("production_schedule").select("*").order("hat").order("week_number"),
    ]);
    if (s.data) setSettings(s.data);
    setRecipients(r.data || []);
    setSchedule(sc.data || []);
    setLoading(false);
  };

  const saveSettings = async () => {
    setSavingSettings(true);
    const { error } = await supabase.from("report_settings")
      .update({
        kutu_monthly_target: settings.kutu_monthly_target,
        pet_monthly_target: settings.pet_monthly_target,
        cam_monthly_target: settings.cam_monthly_target,
        updated_at: new Date().toISOString(),
      }).eq("id", settings.id);
    if (!error) toast.success("Hedefler kaydedildi!");
    else toast.error("Hata oluştu");
    setSavingSettings(false);
  };

  const addRecipient = async () => {
    if (!newName || !newEmail) { toast.error("İsim ve email zorunlu"); return; }
    if (!newKutu && !newPet && !newCam) { toast.error("En az bir hat seçin"); return; }
    setAddingRecipient(true);
    const { error } = await supabase.from("report_recipients").insert({
      name: newName, email: newEmail, role: newRole,
      receives_kutu: newKutu, receives_pet: newPet, receives_cam: newCam,
    });
    if (!error) {
      toast.success("Alıcı eklendi!");
      setNewName(""); setNewEmail(""); setNewRole("");
      setNewKutu(false); setNewPet(false); setNewCam(false);
      fetchAll();
    } else toast.error("Hata oluştu");
    setAddingRecipient(false);
  };

  const toggleRecipient = async (id: string, active: boolean) => {
    await supabase.from("report_recipients").update({ active: !active }).eq("id", id);
    fetchAll();
  };

  const deleteRecipient = async (id: string) => {
    if (!confirm("Bu alıcıyı silmek istediğinize emin misiniz?")) return;
    await supabase.from("report_recipients").delete().eq("id", id);
    toast.success("Alıcı silindi");
    fetchAll();
  };

const sendPlanMail = async () => {
  if (!planStartDate || !planEndDate) { toast.error("Tarih aralığı seçiniz"); return; }
  setSendingPlan(true);
  try {
  const { data: { session } } = await supabase.auth.getSession();
  const res = await fetch("/api/send-report", {
  method: "POST",
  headers: { 
    "Content-Type": "application/json",
    "Authorization": `Bearer ${session?.access_token}`,
  },
      body: JSON.stringify({
        period: "plan",
        startDate: planStartDate,
        endDate: planEndDate,
        productionSchedule: schedule,
      }),
    });
    const data = await res.json();
    if (data.success) toast.success(`Üretim planı ${data.sent} kişiye gönderildi!`);
    else toast.error("Hata: " + data.error);
  } catch { toast.error("Bağlantı hatası"); }
  setSendingPlan(false);
};

  const sendReport = async (period: "haftalik" | "aylik") => {
    
    setSending(true);
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - (period === "aylik" ? 29 : 6));
    try {
  const { data: { session } } = await supabase.auth.getSession();
const res = await fetch("/api/send-report", {
  method: "POST",
  headers: { 
    "Content-Type": "application/json",
    "Authorization": `Bearer ${session?.access_token}`,
  },
  body: JSON.stringify({
    period,
    testMode: false,
    startDate: startDate.toISOString().split("T")[0],
    endDate: endDate.toISOString().split("T")[0],
    productionSchedule: schedule,
  }),
});
      const data = await res.json();
      if (data.success) toast.success(`Rapor ${data.sent} kişiye gönderildi!`);
      else toast.error("Hata: " + data.error);
    } catch { toast.error("Bağlantı hatası"); }
    setSending(false);
  };

  const saveScheduleEdit = async (id: string) => {
    const { error } = await supabase.from("production_schedule").update({
      product_name: editProduct,
      capacity_per_shift: Number(editCapacity) || 0,
      start_date: editStartDate || null,
      end_date: editEndDate || null,
      updated_at: new Date().toISOString(),
    }).eq("id", id);
    if (!error) { toast.success("Güncellendi!"); setEditingSchedule(null); fetchAll(); }
    else toast.error("Hata oluştu");
  };

  const deleteSchedule = async (id: string) => {
    if (!confirm("Silmek istediğinize emin misiniz?")) return;
    await supabase.from("production_schedule").delete().eq("id", id);
    toast.success("Silindi");
    fetchAll();
  };

  const addSchedule = async () => {
    if (!newProduct) { toast.error("Ürün adı zorunlu"); return; }
    const { error } = await supabase.from("production_schedule").insert({
      hat: newHat, week_number: newWeek, product_name: newProduct,
      capacity_per_shift: Number(newCapacity) || 0,
      start_date: newStartDate || null,
      end_date: newEndDate || null,
    });
    if (!error) {
      toast.success("Üretim planı eklendi!");
      setNewProduct(""); setNewCapacity("");
      setNewStartDate(""); setNewEndDate("");
      setAddingSchedule(false);
      fetchAll();
    } else toast.error("Hata oluştu");
  };

  const ROLES = ["Selim Güldüoğlu", "Üretim Müdürü", "Enerji Müdürü", "Kutu Amiri", "Pet Amiri", "Cam Amiri", "Diğer"];

  const yetkiliRoller = ["admin", "uretim_muduru", "fabrika_yoneticisi"];
if (userRole !== null && !yetkiliRoller.includes(userRole)) {
  return (
    <div className="min-h-screen bg-[#0a0f1e] flex items-center justify-center">
      <div className="bg-[#0f172a] border border-red-700 rounded-2xl p-8 text-center">
        <p className="text-red-400 font-black text-xl mb-2">Erişim Reddedildi</p>
        <p className="text-slate-400 text-sm">Bu sayfaya görüntüleme yetkiniz yok.</p>
      </div>
    </div>
  );
}

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-slate-400">Yükleniyor...</div>
  );

  return (
    <div className="min-h-screen bg-[#0a0f1e] text-white">
      <div className="border-b border-slate-800 px-6 py-4">
        <h2 className="text-xl font-black flex items-center gap-2">
          <Building2 className="w-5 h-5 text-blue-400" /> Yönetim Merkezi
        </h2>
      </div>

      {/* Sekmeler */}
      <div className="px-6 pt-4 flex gap-2">
        {[
          { key: "hedefler", label: "Üretim Hedefleri & Plan", icon: Target },
          { key: "alicilar", label: "Rapor Alıcıları", icon: Mail },
        ].map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setActiveTab(key as any)}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${
              activeTab === key
                ? "bg-blue-600 text-white"
                : "bg-[#0f172a] text-slate-400 hover:text-white border border-slate-700"
            }`}>
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      <div className="p-6 space-y-6">

        {/* ===== SEKME 1: Üretim Hedefleri & Plan ===== */}
        {activeTab === "hedefler" && (
          <>
            {/* Aylık Hedefler */}
            <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-6">
              <div className="flex items-center gap-2 mb-4">
                <Target className="w-5 h-5 text-lime-400" />
                <h3 className="font-black text-slate-200">Aylık Üretim Hedefleri</h3>
              </div>
              <div className="grid grid-cols-3 gap-4">
                {[
                  { key: "kutu_monthly_target", label: "Kutu Hattı", color: "bg-lime-400" },
                  { key: "pet_monthly_target", label: "Pet Hattı", color: "bg-purple-400" },
                  { key: "cam_monthly_target", label: "Cam Hattı", color: "bg-sky-400" },
                ].map(({ key, label, color }) => (
                  <div key={key}>
                    <label className="text-xs text-slate-500 mb-2 flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${color} inline-block`} /> {label} (adet/ay)
                    </label>
                    <input type="text"
                      value={settings?.[key] ? Number(settings[key]).toLocaleString("tr-TR") : ""}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, "");
                        setSettings({ ...settings, [key]: val === "" ? 0 : Number(val) });
                      }}
                      className="w-full bg-slate-800 border border-slate-600 text-white font-black px-4 py-3 rounded-xl outline-none text-lg" />
                  </div>
                ))}
              </div>
              <button onClick={saveSettings} disabled={savingSettings}
                className="w-full mt-4 py-3 bg-lime-600 hover:bg-lime-500 text-white font-black rounded-xl transition-all disabled:opacity-50">
                {savingSettings ? "Kaydediliyor..." : " Hedefleri Kaydet"}
              </button>
            </div>

            {/* Üretim Planı */}
            <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-orange-400" />
                  <h3 className="font-black text-slate-200">Aylık Üretim Planı</h3>
                  <span className="text-xs text-slate-500">(maile otomatik eklenir)</span>
                </div>
                <button onClick={() => setAddingSchedule(!addingSchedule)}
                  className="flex items-center gap-2 px-4 py-2 bg-orange-700 hover:bg-orange-600 rounded-xl text-sm font-bold transition-all">
                  {addingSchedule ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  {addingSchedule ? "İptal" : "Yeni Ekle"}
                </button>
              </div>

              {/* Yeni plan ekleme formu */}
              {addingSchedule && (
                <div className="bg-slate-800/50 border border-orange-700/50 rounded-xl p-4 mb-6 space-y-3">
                  <h4 className="text-sm font-bold text-orange-400">Yeni Plan Ekle</h4>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-500 mb-1 block">Hat</label>
                      <select value={newHat} onChange={(e) => setNewHat(e.target.value)}
                        className="w-full bg-slate-700 border border-slate-600 text-white px-3 py-2 rounded-lg outline-none text-sm">
                        {HATLAR.map(h => <option key={h} value={h}>{h} HATTI</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs text-slate-500 mb-1 block">Hafta</label>
                      <select value={newWeek} onChange={(e) => setNewWeek(Number(e.target.value))}
                        className="w-full bg-slate-700 border border-slate-600 text-white px-3 py-2 rounded-lg outline-none text-sm">
                        {[1, 2, 3, 4].map(w => <option key={w} value={w}>{w}. Hafta</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">Ürün Adı</label>
                    <input value={newProduct} onChange={(e) => setNewProduct(e.target.value)}
                      className="w-full bg-slate-700 border border-slate-600 text-white px-3 py-2 rounded-lg outline-none text-sm" />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">Vardiya Kapasitesi (adet) — opsiyonel</label>
                    <input type="number" value={newCapacity} onChange={(e) => setNewCapacity(e.target.value)}
                      className="w-full bg-slate-700 border border-slate-600 text-white px-3 py-2 rounded-lg outline-none text-sm" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-500 mb-1 block">Başlangıç Tarihi — opsiyonel</label>
                      <input type="date" value={newStartDate} onChange={(e) => setNewStartDate(e.target.value)}
                        className="w-full bg-slate-700 border border-slate-600 text-white px-3 py-2 rounded-lg outline-none text-sm" />
                    </div>
                    <div>
                      <label className="text-xs text-slate-500 mb-1 block">Bitiş Tarihi — opsiyonel</label>
                      <input type="date" value={newEndDate} onChange={(e) => setNewEndDate(e.target.value)}
                        className="w-full bg-slate-700 border border-slate-600 text-white px-3 py-2 rounded-lg outline-none text-sm" />
                    </div>
                  </div>
                  <button onClick={addSchedule}
                    className="w-full py-2.5 bg-orange-600 hover:bg-orange-500 text-white font-black rounded-lg transition-all">
                    ✓ Ekle
                  </button>
                </div>
              )}

{/* Plan Mail Gönder */}
<div className="bg-slate-800/50 border border-slate-600 rounded-xl p-4 mb-4">
  <p className="text-sm font-bold text-slate-300 mb-3 flex items-center gap-2">
    <Send className="w-4 h-4 text-orange-400" /> Üretim Planını Maile Gönder
  </p>
  <div className="grid grid-cols-2 gap-3 mb-3">
    <div>
      <label className="text-xs text-slate-500 mb-1 block">Başlangıç Tarihi</label>
      <input type="date" value={planStartDate} onChange={(e) => setPlanStartDate(e.target.value)}
        className="w-full bg-slate-700 border border-slate-600 text-white px-3 py-2 rounded-lg outline-none text-sm" />
    </div>
    <div>
      <label className="text-xs text-slate-500 mb-1 block">Bitiş Tarihi</label>
      <input type="date" value={planEndDate} onChange={(e) => setPlanEndDate(e.target.value)}
        className="w-full bg-slate-700 border border-slate-600 text-white px-3 py-2 rounded-lg outline-none text-sm" />
    </div>
  </div>
  <button onClick={sendPlanMail} disabled={sendingPlan}
    className="w-full py-2.5 bg-orange-600 hover:bg-orange-500 text-white font-black rounded-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2">
    <Send className="w-4 h-4" />
    {sendingPlan ? "Gönderiliyor..." : "Üretim Planını Gönder"}
  </button>
</div>

              {/* Hat bazlı plan listesi */}
              <div className="space-y-4">
                {HATLAR.map(hat => {
                  const hatSchedule = schedule.filter(s => s.hat === hat);
                  return (
                    <div key={hat} className={`border rounded-xl p-4 ${HAT_BG[hat]}`}>
                      <div className="flex items-center justify-between mb-3">
                        <h4 className={`text-sm font-black ${HAT_COLORS[hat]}`}>
                          {hat} HATTI
                        </h4>
                        <span className="text-xs text-slate-500">{hatSchedule.length} ürün</span>
                      </div>
                      {hatSchedule.length === 0 ? (
                        <p className="text-xs text-slate-600 italic">Plan eklenmemiş</p>
                      ) : (
                        <div className="space-y-2">
                          {hatSchedule.map(s => (
                            <div key={s.id} className="bg-slate-800/70 rounded-lg p-3">
                              {editingSchedule === s.id ? (
                                <div className="space-y-2">
                                  <input value={editProduct} onChange={(e) => setEditProduct(e.target.value)}
                                    className="w-full bg-slate-700 border border-slate-600 text-white px-3 py-1.5 rounded-lg outline-none text-sm" />
                                  <input type="number" value={editCapacity} onChange={(e) => setEditCapacity(e.target.value)}
                                    placeholder="Kapasite (adet/vardiya)"
                                    className="w-full bg-slate-700 border border-slate-600 text-white px-3 py-1.5 rounded-lg outline-none text-sm" />
                                  <div className="grid grid-cols-2 gap-2">
                                    <input type="date" value={editStartDate} onChange={(e) => setEditStartDate(e.target.value)}
                                      className="w-full bg-slate-700 border border-slate-600 text-white px-3 py-1.5 rounded-lg outline-none text-sm" />
                                    <input type="date" value={editEndDate} onChange={(e) => setEditEndDate(e.target.value)}
                                      className="w-full bg-slate-700 border border-slate-600 text-white px-3 py-1.5 rounded-lg outline-none text-sm" />
                                  </div>
                                  <div className="flex gap-2">
                                    <button onClick={() => saveScheduleEdit(s.id)}
                                      className="flex-1 bg-green-700 hover:bg-green-600 text-white font-bold py-1.5 rounded-lg text-sm flex items-center justify-center gap-1">
                                      <Check className="w-3 h-3" /> Kaydet
                                    </button>
                                    <button onClick={() => setEditingSchedule(null)}
                                      className="flex-1 bg-slate-700 text-slate-300 font-bold py-1.5 rounded-lg text-sm flex items-center justify-center gap-1">
                                      <X className="w-3 h-3" /> İptal
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-center justify-between">
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs bg-slate-700 text-slate-400 px-2 py-0.5 rounded-full font-bold">{s.week_number}. Hafta</span>
                                      <p className="text-sm font-bold text-slate-200">{s.product_name}</p>
                                    </div>
                                    <div className="flex items-center gap-3 mt-1">
                                      {s.capacity_per_shift > 0 && (
                                        <p className="text-xs text-slate-500">{Number(s.capacity_per_shift).toLocaleString("tr-TR")} adet/vardiya</p>
                                      )}
                                      {s.start_date && s.end_date && (
                                        <p className="text-xs text-slate-600">
                                          {new Date(s.start_date).toLocaleDateString("tr-TR")} — {new Date(s.end_date).toLocaleDateString("tr-TR")}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <button onClick={() => {
                                      setEditingSchedule(s.id);
                                      setEditProduct(s.product_name);
                                      setEditCapacity(s.capacity_per_shift?.toString() || "");
                                      setEditStartDate(s.start_date || "");
                                      setEditEndDate(s.end_date || "");
                                    }}
                                      className="w-8 h-8 bg-slate-700 hover:bg-slate-600 rounded-lg flex items-center justify-center">
                                      <Edit2 className="w-3 h-3 text-slate-400" />
                                    </button>
                                    <button onClick={() => deleteSchedule(s.id)}
                                      className="w-8 h-8 bg-red-900/30 hover:bg-red-900/60 rounded-lg flex items-center justify-center">
                                      <Trash2 className="w-3 h-3 text-red-400" />
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {/* ===== SEKME 2: Rapor Alıcıları ===== */}
        {activeTab === "alicilar" && (
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-blue-400" />
                <h3 className="font-black text-slate-200">Rapor Alıcıları</h3>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => sendReport("haftalik")} disabled={sending}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-700 hover:bg-blue-600 rounded-xl text-sm font-bold transition-all disabled:opacity-50">
                  <Send className="w-4 h-4" /> Haftalık Gönder
                </button>
                <button onClick={() => sendReport("aylik")} disabled={sending}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-700 hover:bg-purple-600 rounded-xl text-sm font-bold transition-all disabled:opacity-50">
                  <Send className="w-4 h-4" /> Aylık Gönder
                </button>
              </div>
            </div>

            <div className="space-y-2 mb-6">
              {recipients.length === 0 ? (
                <div className="text-center py-8 text-slate-600">
                  <Mail className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p>Henüz alıcı eklenmedi</p>
                </div>
              ) : (
                recipients.map((r) => (
                  <div key={r.id} className={`flex items-center justify-between rounded-xl p-4 border transition-all ${r.active ? "bg-slate-800/50 border-slate-700" : "bg-slate-900/50 border-slate-800 opacity-50"}`}>
                    <div className="flex items-center gap-3">
                      <div className={`w-2 h-2 rounded-full ${r.active ? "bg-green-400" : "bg-slate-600"}`} />
                      <div>
                        <p className="font-bold text-slate-200">{r.name}</p>
                        <p className="text-xs text-slate-500">{r.role} — {r.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="flex gap-1">
                        {r.receives_kutu && <span className="text-xs bg-lime-900/50 text-lime-400 border border-lime-700 px-2 py-0.5 rounded-full">Kutu</span>}
                        {r.receives_pet && <span className="text-xs bg-purple-900/50 text-purple-400 border border-purple-700 px-2 py-0.5 rounded-full">Pet</span>}
                        {r.receives_cam && <span className="text-xs bg-sky-900/50 text-sky-400 border border-sky-700 px-2 py-0.5 rounded-full">Cam</span>}
                      </div>
                      <button onClick={() => toggleRecipient(r.id, r.active)}
                        className={`text-xs px-3 py-1 rounded-lg font-bold transition-all ${r.active ? "bg-slate-700 hover:bg-slate-600 text-slate-300" : "bg-green-900/50 hover:bg-green-800 text-green-400"}`}>
                        {r.active ? "Pasif Et" : "Aktif Et"}
                      </button>
                      <button onClick={() => deleteRecipient(r.id)}
                        className="w-8 h-8 bg-red-900/30 hover:bg-red-900/60 rounded-lg flex items-center justify-center transition-all">
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-slate-700 pt-6">
              <h4 className="font-bold text-slate-300 mb-4 flex items-center gap-2">
                <Plus className="w-4 h-4" /> Yeni Alıcı Ekle
              </h4>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <input value={newName} onChange={(e) => setNewName(e.target.value)}
                  placeholder="İsim Soyisim"
                  className="bg-slate-800 border border-slate-600 text-white px-3 py-2.5 rounded-xl outline-none text-sm" />
                <input value={newEmail} onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="email@firma.com" type="email"
                  className="bg-slate-800 border border-slate-600 text-white px-3 py-2.5 rounded-xl outline-none text-sm" />
              </div>
              <div className="mb-3">
                <select value={newRole} onChange={(e) => setNewRole(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-600 text-white px-3 py-2.5 rounded-xl outline-none text-sm">
                  <option value="">— Görev seçin —</option>
                  {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-4 mb-4">
                <p className="text-xs text-slate-500">Hangi hatları alsın:</p>
                {[
                  { label: "Kutu Hattı", value: newKutu, setter: setNewKutu, color: "text-lime-400" },
                  { label: "Pet Hattı", value: newPet, setter: setNewPet, color: "text-purple-400" },
                  { label: "Cam Hattı", value: newCam, setter: setNewCam, color: "text-sky-400" },
                ].map(({ label, value, setter, color }) => (
                  <label key={label} className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={value} onChange={(e) => setter(e.target.checked)} className="w-4 h-4 rounded" />
                    <span className={`text-sm font-bold ${color}`}>{label}</span>
                  </label>
                ))}
              </div>
              <button onClick={addRecipient} disabled={addingRecipient}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-xl transition-all disabled:opacity-50">
                {addingRecipient ? "Ekleniyor..." : "✓ Alıcı Ekle"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}