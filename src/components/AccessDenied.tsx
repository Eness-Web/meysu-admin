"use client";

import { ShieldX } from "lucide-react";

export default function AccessDenied() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="bg-[#0f172a] border border-red-800 rounded-2xl p-10 text-center max-w-md">
        <ShieldX className="w-16 h-16 text-red-500 mx-auto mb-4" />
        <h2 className="text-2xl font-black text-white mb-2">Erişim Reddedildi</h2>
        <p className="text-slate-400">Bu sayfaya görüntüleme yetkiniz bulunmuyor.</p>
        <p className="text-slate-600 text-sm mt-2">Yetki için sistem yöneticinize başvurun.</p>
      </div>
    </div>
  );
}