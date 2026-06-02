"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { LogIn } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
  supabase.auth.getSession().then(({ data: { session } }) => {
    if (!session) return;
    const role = session.user.user_metadata?.role;
    const adminRoles = ["admin", "uretim_muduru", "enerji_muduru", "kutu_amiri", "pet_amiri", "cam_amiri", "muhendis", "fabrika_yoneticisi"];
    if (adminRoles.includes(role)) router.replace("/dashboard");
  });
}, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { toast.error("Email ve şifre giriniz"); return; }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) { toast.error("Email veya şifre hatalı"); return; }
      const role = data.user?.user_metadata?.role;
const adminRoles = ["admin", "uretim_muduru", "enerji_muduru", "kutu_amiri", "pet_amiri", "cam_amiri", "muhendis", "fabrika_yoneticisi"];
if (!adminRoles.includes(role)) {
  await supabase.auth.signOut();
  toast.error("Bu panele erişim yetkiniz yok");
  return;
}
      toast.success(`Hoş geldin, ${data.user?.user_metadata?.display_name}!`);
      router.push("/dashboard");
    } catch { toast.error("Hata oluştu"); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6 relative overflow-hidden">
      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-6">
            <img src="/meysu-logo.png" alt="Meysu Logo"
              className="w-28 h-28 object-contain drop-shadow-2xl" />
          </div>
          <h1 className="text-4xl font-black text-white tracking-tight">MEYSU GIDA</h1>
          <p className="text-lg text-slate-400 mt-2 font-medium">Fabrika Yönetim Paneli</p>
        </div>

        <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 shadow-2xl">
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-bold text-slate-300 mb-2">Email</label>
              <input value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="ornek@meysu.local"
                type="email"
                className="w-full bg-white/10 border border-white/20 rounded-xl p-3 text-lg font-bold text-white placeholder:text-slate-500 focus:border-slate-400 outline-none transition-all"
                autoComplete="off" />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-300 mb-2">Şifre</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="•••••••••••"
                className="w-full bg-white/10 border border-white/20 rounded-xl p-3 text-lg font-bold text-white placeholder:text-slate-500 focus:border-slate-400 outline-none transition-all"
                autoComplete="off" />
            </div>
            <button type="submit" disabled={loading}
              className="w-full h-14 bg-slate-700 hover:bg-slate-600 text-white font-black text-lg rounded-xl transition-all flex items-center justify-center gap-2 border border-slate-600">
              <LogIn className="w-5 h-5" />
              {loading ? "Giriş yapılıyor..." : "GİRİŞ YAP"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}