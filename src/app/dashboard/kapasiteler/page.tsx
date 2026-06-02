"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { X, Check } from "lucide-react";
import AccessDenied from "@/components/AccessDenied";

const HAT_MACHINES: Record<string, string[]> = {
  "KUTU": ["Kutu Dolum", "Kutu Paketleme", "Kutu Paletleme", "Kutu Depal"],
  "PET": ["Pet Dolum", "Pet Şişirme", "Pet Etiketleme", "Pet Paketleme", "Pet Paletleme"],
  "CAM": ["Cam Dolum", "Cam Depal", "Cam Etiket", "Cam Paketleme", "Cam Paletleme"],
};

const HAT_PRODUCTS: Record<string, string[]> = {
  "KUTU": ["330 ML", "500 ML", "250 ML"],
  "PET": ["2.5 LT", "1.5 LT", "1 LT"],
  "CAM": ["250 ML", "500 ML"],
};

const HAT_COLORS: Record<string, { text: string; border: string; bg: string }> = {
  "KUTU": { text: "text-lime-400", border: "border-lime-700", bg: "bg-lime-900/20" },
  "PET":  { text: "text-purple-400", border: "border-purple-700", bg: "bg-purple-900/20" },
  "CAM":  { text: "text-sky-400", border: "border-sky-700", bg: "bg-sky-900/20" },
};

const ROLE_HAT_MAP: Record<string, string[]> = {
  admin: ["KUTU", "PET", "CAM"],
  uretim_muduru: ["KUTU", "PET", "CAM"],
  fabrika_yoneticisi: ["KUTU", "PET", "CAM"],
  kutu_amiri: ["KUTU"],
  muhendis: ["KUTU", "CAM"],
  pet_amiri: ["PET"],
  cam_amiri: ["CAM"],
};

// Makine tipine göre hangi alanlar gösterilecek
function getMachineType(machine: string): "dolum" | "paketleme" | "paletleme" {
  if (machine.includes("Paketleme")) return "paketleme";
  if (machine.includes("Paletleme")) return "paletleme";
  return "dolum"; // Dolum, Depal, Şişirme, Etiketleme
}

export default function KapasitelerPage() {
  const [userRole, setUserRole] = useState<string | null>(null);
  const [capacities, setCapacities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Modal state
  const [modal, setModal] = useState<{
    machine: string;
    product: string;
    hat: string;
    cap: any;
  } | null>(null);
  
  // Form state
  const [formCapacity, setFormCapacity] = useState("");
  const [formKoliBasi, setFormKoliBasi] = useState("");
  const [formPaletBasiKoli, setFormPaletBasiKoli] = useState("");

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUserRole(session?.user?.user_metadata?.role || null);
    });
    fetchCapacities();
  }, []);

  const fetchCapacities = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("machine_capacities")
      .select("*");
    if (data) setCapacities(data);
    setLoading(false);
  };

  const canEdit = (hat: string) => {
    if (!userRole) return false;
    return (ROLE_HAT_MAP[userRole] || []).includes(hat);
  };

  const getCapacity = (machine: string, product: string) => {
    return capacities.find(c => c.machine_name === machine && c.product_type === product);
  };

  const openModal = (machine: string, product: string, hat: string) => {
    const cap = getCapacity(machine, product);
    setModal({ machine, product, hat, cap });
    setFormCapacity(cap?.capacity_per_shift?.toString() || "");
    setFormKoliBasi(cap?.koli_basi?.toString() || "");
    setFormPaletBasiKoli(cap?.palet_basi_koli?.toString() || "");
  };

  const handleSave = async () => {
    if (!modal) return;
    setSaving(true);
    const capacity = Number(formCapacity) || 0;
    const koliBasi = Number(formKoliBasi) || 0;
    const paletBasiKoli = Number(formPaletBasiKoli) || 0;
    const capPerMin = capacity > 0 ? Math.round((capacity / 480) * 100) / 100 : 0;
    const machineType = getMachineType(modal.machine);
    const unit = machineType === "paletleme" ? "palet" : machineType === "paketleme" ? "koli" : "adet";

    const { error } = await supabase
      .from("machine_capacities")
      .update({
        capacity_per_shift: capacity,
        capacity_per_minute: capPerMin,
        koli_basi: koliBasi,
        palet_basi_koli: paletBasiKoli,
        unit,
      })
      .eq("id", modal.cap.id);

    if (!error) {
      toast.success("Kapasite güncellendi!");
      setModal(null);
      fetchCapacities();
    } else toast.error("Hata oluştu");
    setSaving(false);
  };

  const ALLOWED_ROLES = Object.keys(ROLE_HAT_MAP);
  if (userRole !== null && !ALLOWED_ROLES.includes(userRole)) {
    return <AccessDenied />;
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64 text-slate-400">Yükleniyor...</div>
  );

  const machineType = modal ? getMachineType(modal.machine) : "dolum";

  return (
    <div className="min-h-screen bg-[#0a0f1e] text-white">
      <div className="border-b border-slate-800 px-6 py-4">
        <h2 className="text-xl font-black text-white">Makine Kapasiteleri</h2>
        <p className="text-slate-400 text-sm">Makineye tıklayarak kapasite girin</p>
      </div>

      <div className="p-6 space-y-8">
        {Object.entries(HAT_MACHINES).map(([hat, machines]) => {
          const colors = HAT_COLORS[hat];
          const products = HAT_PRODUCTS[hat];
          return (
            <div key={hat} className={`bg-[#0f172a] border rounded-2xl p-6 ${colors.border}`}>
              <div className="flex items-center justify-between mb-6">
                <h3 className={`font-black text-lg ${colors.text}`}>{hat} HATTI</h3>
                {!canEdit(hat) && (
                  <span className="text-xs text-slate-600 bg-slate-800 px-3 py-1 rounded-full">Salt Okunur</span>
                )}
              </div>

              <div className="space-y-4">
                {machines.map(machine => {
                  const type = getMachineType(machine);
                  return (
                    <div key={machine}>
                      <p className="text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">{machine}</p>
                      <div className="grid grid-cols-3 gap-3">
                        {products.map(product => {
                          const cap = getCapacity(machine, product);
                          const hasData = cap && cap.capacity_per_shift > 0;
                          return (
                            <button
                              key={product}
                              onClick={() => canEdit(hat) && openModal(machine, product, hat)}
                              className={`rounded-xl p-4 border text-left transition-all ${
                                hasData
                                  ? `${colors.bg} ${colors.border} hover:opacity-80`
                                  : "bg-slate-800/50 border-slate-700 hover:border-slate-500"
                              } ${!canEdit(hat) ? "cursor-default" : "cursor-pointer"}`}
                            >
                              <p className={`text-xs font-bold mb-2 ${colors.text}`}>{product}</p>
                              {hasData ? (
                                <div className="space-y-0.5">
                                  <p className="text-white font-black text-lg">
                                    {Number(cap.capacity_per_shift).toLocaleString("tr-TR")}
                                  </p>
                                  <p className="text-slate-400 text-xs">{cap.unit}/vardiya</p>
                                  {cap.koli_basi > 0 && (
                                    <p className="text-slate-500 text-xs">{cap.koli_basi} adet/koli</p>
                                  )}
                                  {cap.palet_basi_koli > 0 && (
                                    <p className="text-slate-500 text-xs">{cap.palet_basi_koli} koli/palet</p>
                                  )}
                                </div>
                              ) : (
                                <p className="text-slate-600 text-xs italic">
                                  {canEdit(hat) ? "Verimlilik girmek için tıklayın" : "Girilmemiş"}
                                </p>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {modal && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-800 border border-slate-600 rounded-2xl p-6 w-full max-w-sm">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-black text-lg text-white">{modal.machine}</h3>
              <button onClick={() => setModal(null)} className="w-8 h-8 bg-slate-700 hover:bg-slate-600 rounded-lg flex items-center justify-center">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className={`text-sm font-bold mb-6 ${HAT_COLORS[modal.hat].text}`}>{modal.product}</p>

            <div className="space-y-4">
              {/* Tüm makine tipleri için kapasite */}
              <div>
                <label className="block text-sm font-bold text-slate-300 mb-2">
                  {machineType === "paletleme" ? "Maksimum Kapasite (palet/vardiya)" :
                   machineType === "paketleme" ? "Maksimum Kapasite (koli/vardiya)" :
                   "Maksimum Kapasite (adet/vardiya)"}
                </label>
                <input
                  type="number"
                  value={formCapacity}
                  onChange={(e) => setFormCapacity(e.target.value)}
                  placeholder="0"
                  className="w-full bg-slate-700 border border-slate-600 rounded-xl p-3 text-2xl font-black text-white focus:border-blue-500 outline-none"
                />
                {formCapacity && (
                  <p className="text-slate-500 text-xs mt-1">
                    = {Math.round(Number(formCapacity) / 480 * 100) / 100} {
                      machineType === "paletleme" ? "palet" :
                      machineType === "paketleme" ? "koli" : "adet"
                    }/dk
                  </p>
                )}
              </div>

              {/* Paketleme için koli başı adet */}
              {machineType === "paketleme" && (
                <div>
                  <label className="block text-sm font-bold text-slate-300 mb-2">
                    Koli Başı Adet
                  </label>
                  <input
                    type="number"
                    value={formKoliBasi}
                    onChange={(e) => setFormKoliBasi(e.target.value)}
                    placeholder="24"
                    className="w-full bg-slate-700 border border-slate-600 rounded-xl p-3 text-2xl font-black text-white focus:border-blue-500 outline-none"
                  />
                </div>
              )}

              {/* Paletleme için palet başı koli */}
              {machineType === "paletleme" && (
                <div>
                  <label className="block text-sm font-bold text-slate-300 mb-2">
                    Palet Başı Koli
                  </label>
                  <input
                    type="number"
                    value={formPaletBasiKoli}
                    onChange={(e) => setFormPaletBasiKoli(e.target.value)}
                    placeholder="100"
                    className="w-full bg-slate-700 border border-slate-600 rounded-xl p-3 text-2xl font-black text-white focus:border-blue-500 outline-none"
                  />
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button onClick={handleSave} disabled={saving}
                  className="flex-1 h-12 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl transition-all flex items-center justify-center gap-2">
                  <Check className="w-4 h-4" />
                  {saving ? "Kaydediliyor..." : "Kaydet"}
                </button>
                <button onClick={() => setModal(null)}
                  className="px-5 h-12 bg-slate-700 hover:bg-slate-600 text-slate-300 font-bold rounded-xl">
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