"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/integrations/supabase/client";
import { Home, Package, Wine, Cylinder, Droplets, BarChart2, Building2, ChevronDown, ChevronRight, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { Database } from "lucide-react";


const ROLE_PERMISSIONS: Record<string, {
  hatlar: string[];
  tanklar: boolean;
  raporlar: boolean;
  yonetim: boolean;
}> = {
  fabrika_yoneticisi: {
  hatlar: ["kutu", "cam", "pet"],
  tanklar: true,
  raporlar: true,
  yonetim: true,
},

  admin: {
    hatlar: ["kutu", "cam", "pet"],
    tanklar: true,
    raporlar: true,
    yonetim: true,
  },
  uretim_muduru: {
    hatlar: ["kutu", "cam", "pet"],
    tanklar: true,
    raporlar: true,
    yonetim: true,
  },
  enerji_muduru: {
    hatlar: [],
    tanklar: true,
    raporlar: false,
    yonetim: false,
  },
  kutu_amiri: {
    hatlar: ["kutu"],
    tanklar: false,
    raporlar: true,
    yonetim: false,
  },
  muhendis: {
    hatlar: ["kutu", "cam"],
    tanklar: false,
    raporlar: true,
    yonetim: false,
  },
  pet_amiri: {
    hatlar: ["pet"],
    tanklar: false,
    raporlar: true,
    yonetim: false,
  },
  cam_amiri: {
    hatlar: ["cam"],
    tanklar: false,
    raporlar: true,
    yonetim: false,
  },
};



const ADMIN_ROLES = Object.keys(ROLE_PERMISSIONS);

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<any>(null);
  const [kutuOpen, setKutuOpen] = useState(true);
  const [petOpen, setPetOpen] = useState(false);
  const [camOpen, setCamOpen] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) { router.replace("/"); return; }
      const role = session.user.user_metadata?.role;
      if (!ADMIN_ROLES.includes(role)) { router.replace("/"); return; }
      setSession({
        id: session.user.id,
        displayName: session.user.user_metadata?.display_name || "",
        role,
      });
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") router.replace("/");
    });

    return () => subscription.unsubscribe();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.replace("/");
  };

  if (!session) return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center">
      <p className="text-slate-400">Yükleniyor...</p>
    </div>
  );

  const perms = ROLE_PERMISSIONS[session.role] || ROLE_PERMISSIONS.kutu_amiri;
  const isActive = (href: string) => pathname === href;

  const getRoleLabel = (role: string) => {
    const labels: Record<string, string> = {
      fabrika_yoneticisi: "Fabrika Yöneticisi",
      admin: "Sistem Yöneticisi",
      uretim_muduru: "Üretim Müdürü",
      enerji_muduru: "Enerji Müdürü",
      kutu_amiri: "Kutu Hattı Amiri",
      pet_amiri: "Pet Hattı Amiri",
      cam_amiri: "Cam Hattı Amiri",
      muhendis: "Mühendis",
    };
    return labels[role] || role;
  };

  return (
    <div className="min-h-screen bg-slate-900 flex">
      <aside className="w-48 bg-slate-900 border-r border-slate-700 flex flex-col fixed top-0 left-0 h-full z-50">
        <div className="p-4 border-b border-slate-700">
          <h1 className="text-white font-black text-sm">Fabrika Yönetim</h1>
          <p className="text-slate-400 text-xs">Sistemi</p>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <Link href="/dashboard"
            className={cn("flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all",
              isActive("/dashboard") ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-700 hover:text-white")}>
            <Home className="w-4 h-4" /> Ana Sayfa
          </Link>

          {/* Hatlar */}
          {perms.hatlar.length > 0 && (
            <p className="text-slate-600 text-xs px-3 pt-3 pb-1 uppercase tracking-wider">Hatlar</p>
          )}

          {/* Kutu Hattı */}
          {perms.hatlar.includes("kutu") && (
            <div>
              <button onClick={() => setKutuOpen(!kutuOpen)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white transition-all">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4" /> Kutu Hattı
                </div>
                {kutuOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </button>
              {kutuOpen && (
                <div className="ml-4 mt-1 space-y-1">
                  {["Kutu Dolum", "Kutu Paketleme", "Kutu Depal", "Kutu Paletleme"].map((m) => (
                    <Link key={m} href={`/dashboard/kutu/${encodeURIComponent(m)}`}
                      className={cn("flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-all",
                        pathname === `/dashboard/kutu/${encodeURIComponent(m)}`
                          ? "text-lime-400 font-bold" : "text-slate-400 hover:text-white")}>
                      <div className="w-1.5 h-1.5 rounded-full bg-lime-500" /> {m}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Cam Hattı */}
          {perms.hatlar.includes("cam") && (
            <div>
              <button onClick={() => setCamOpen(!camOpen)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white transition-all">
                <div className="flex items-center gap-2">
                  <Wine className="w-4 h-4" /> Cam Hattı
                </div>
                {camOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </button>
              {camOpen && (
                <div className="ml-4 mt-1 space-y-1">
                  {["Cam Dolum", "Cam Paketleme", "Cam Paletleme", "Cam Depal", "Cam Etiket"].map((m) => (
                    <Link key={m} href={`/dashboard/cam/${encodeURIComponent(m)}`}
                      className={cn("flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-all",
                        pathname === `/dashboard/cam/${encodeURIComponent(m)}`
                          ? "text-sky-400 font-bold" : "text-slate-400 hover:text-white")}>
                      <div className="w-1.5 h-1.5 rounded-full bg-sky-500" /> {m}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Pet Hattı */}
          {perms.hatlar.includes("pet") && (
            <div>
              <button onClick={() => setPetOpen(!petOpen)}
                className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-semibold text-slate-300 hover:bg-slate-700 hover:text-white transition-all">
                <div className="flex items-center gap-2">
                  <Cylinder className="w-4 h-4" /> Pet Hattı
                </div>
                {petOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
              </button>
              {petOpen && (
                <div className="ml-4 mt-1 space-y-1">
                  {["Pet Dolum", "Pet Şişirme", "Pet Etiketleme", "Pet Paketleme", "Pet Paletleme"].map((m) => (
                    <Link key={m} href={`/dashboard/pet/${encodeURIComponent(m)}`}
                      className={cn("flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-all",
                        pathname === `/dashboard/pet/${encodeURIComponent(m)}`
                          ? "text-purple-400 font-bold" : "text-slate-400 hover:text-white")}>
                      <div className="w-1.5 h-1.5 rounded-full bg-purple-500" /> {m}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tanklar */}
          {perms.tanklar && (
            <Link href="/dashboard/tanklar"
              className={cn("flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all",
                isActive("/dashboard/tanklar") ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-700 hover:text-white")}>
              <Droplets className="w-4 h-4" /> Tanklar
            </Link>
          )}

          <p className="text-slate-600 text-xs px-3 pt-3 pb-1 uppercase tracking-wider">Diğer</p>
          
<Link href="/dashboard/kapasiteler"
  className={cn("flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all",
    isActive("/dashboard/kapasiteler") ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-700 hover:text-white")}>
  <Database className="w-4 h-4" /> Kapasiteler
</Link>
          {/* Raporlar */}
          {perms.raporlar && (
            <Link href="/dashboard/raporlar"
              className={cn("flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all",
                isActive("/dashboard/raporlar") ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-700 hover:text-white")}>
              <BarChart2 className="w-4 h-4" /> Raporlar
            </Link>
          )}

          {/* Yönetim Merkezi */}
          {perms.yonetim && (
            <Link href="/dashboard/Ayarlar"
              className={cn("flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all",
                isActive("/dashboard/Ayarlar") ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-700 hover:text-white")}>
              <Building2 className="w-4 h-4" /> Yönetim Merkezi
            </Link>
          )}
        </nav>

        <div className="p-3 border-t border-slate-700">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center text-xs font-black text-white">
              {session.displayName?.charAt(0)}
            </div>
            <div className="min-w-0">
              <p className="text-white text-xs font-bold truncate">{session.displayName}</p>
              <p className="text-slate-400 text-xs truncate">{getRoleLabel(session.role)}</p>
            </div>
          </div>
          <button onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-red-400 hover:bg-red-900/30 transition-all">
            <LogOut className="w-3 h-3" /> Çıkış Yap
          </button>
        </div>
      </aside>

      <main className="flex-1 ml-48">{children}</main>
    </div>

    

  );
}
