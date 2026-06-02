import { NextRequest, NextResponse } from "next/server";
import { Resend } from "resend";
import { createClient } from "@supabase/supabase-js";


const resend = new Resend(process.env.RESEND_API_KEY);
const supabase = createClient(
  process.env.NEXT_PUBLIC_DATABASE_URL || "",
  process.env.DATABASE_SERVICE_ROLE_KEY || ""
);

function buildHatSection(hatName: string, machines: string[], stops: any[], eod: any[], days: number, monthlyTarget: number) {
  const hatStops = stops.filter(s => machines.includes(s.machine_name));
  const totalStopMin = hatStops.reduce((a, s) => a + (s.duration_minutes || 0), 0);
  const totalNet = eod.filter(e => machines.includes(e.machine_name)).reduce((a, e) => a + (e.net_cans || 0), 0);
  const stopCount = hatStops.length;
  const targetPercent = monthlyTarget > 0 ? Math.round((totalNet / monthlyTarget) * 100) : 0;
  const targetDiff = totalNet - monthlyTarget;

  const reasonMap: Record<string, number> = {};
  hatStops.forEach(s => { reasonMap[s.stop_reason] = (reasonMap[s.stop_reason] || 0) + (s.duration_minutes || 0); });
  const topReasons = Object.entries(reasonMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

  return `
    <div style="margin-bottom:24px;background:#0f172a;border-radius:12px;padding:24px;border:1px solid #334155;">
      <h2 style="color:#84cc16;margin:0 0 16px 0;font-size:18px;border-bottom:1px solid #1e293b;padding-bottom:12px;">${hatName}</h2>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">
        <div style="background:#1e293b;border-radius:8px;padding:16px;text-align:center;">
          <p style="color:#94a3b8;font-size:11px;margin:0 0 4px 0;">TOPLAM DURUŞ</p>
          <p style="color:#ef4444;font-size:32px;font-weight:900;margin:0;">${totalStopMin} dk</p>
          <p style="color:#64748b;font-size:11px;margin:4px 0 0 0;">${stopCount} kez — ${Math.round(totalStopMin / 60 * 10) / 10} saat</p>
        </div>
        <div style="background:#1e293b;border-radius:8px;padding:16px;text-align:center;">
          <p style="color:#94a3b8;font-size:11px;margin:0 0 4px 0;">TOPLAM ÜRETİM</p>
          <p style="color:#3b82f6;font-size:32px;font-weight:900;margin:0;">${totalNet > 0 ? totalNet.toLocaleString("tr-TR") : "—"}</p>
          <p style="color:#64748b;font-size:11px;margin:4px 0 0 0;">adet</p>
        </div>
      </div>
      ${monthlyTarget > 0 ? `
      <div style="background:#1e293b;border-radius:8px;padding:16px;margin-bottom:12px;">
        <p style="color:#94a3b8;font-size:11px;margin:0 0 10px 0;">AYLIK HEDEF DURUMU</p>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <span style="color:#cbd5e1;font-size:13px;">Hedef: ${monthlyTarget.toLocaleString("tr-TR")} adet</span>
          <span style="color:${targetPercent >= 100 ? '#22c55e' : targetPercent >= 80 ? '#f97316' : '#ef4444'};font-size:22px;font-weight:900;">%${targetPercent}</span>
        </div>
        <div style="background:#334155;border-radius:999px;height:10px;margin-bottom:10px;">
          <div style="background:${targetPercent >= 100 ? '#22c55e' : targetPercent >= 80 ? '#f97316' : '#ef4444'};border-radius:999px;height:10px;width:${Math.min(100, targetPercent)}%;"></div>
        </div>
        <p style="color:${targetDiff >= 0 ? '#22c55e' : '#ef4444'};font-size:13px;margin:0;font-weight:700;">
          ${targetDiff >= 0 ? '✓ Hedef aşıldı: +' : '✗ Hedefe eksik: '}${Math.abs(targetDiff).toLocaleString("tr-TR")} adet
        </p>
      </div>` : ""}
      ${topReasons.length > 0 ? `
      <div style="background:#1e293b;border-radius:8px;padding:12px;">
        <p style="color:#94a3b8;font-size:11px;margin:0 0 10px 0;">EN SIK DURUŞ NEDENLERİ</p>
        ${topReasons.map((r, i) => `
          <div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #334155;">
            <span style="color:#cbd5e1;font-size:12px;">${i + 1}. ${r[0]}</span>
            <span style="color:#ef4444;font-size:12px;font-weight:700;">${r[1]} dk</span>
          </div>`).join("")}
      </div>` : `
      <div style="background:#1e293b;border-radius:8px;padding:12px;text-align:center;">
        <p style="color:#22c55e;margin:0;">✓ Bu dönemde duruş kaydı yok!</p>
      </div>`}
    </div>`;
}

function buildPlanSection(schedule: any[], startDate: string, endDate: string) {
  const hatlar = ["KUTU", "PET", "CAM"];
  const hatColors: Record<string, string> = {
    "KUTU": "#84cc16",
    "PET": "#c084fc",
    "CAM": "#38bdf8",
  };

  const hatSections = hatlar.map(hat => {
    const items = schedule.filter(s => s.hat === hat).sort((a, b) => a.week_number - b.week_number);
    if (items.length === 0) return "";
    return `
      <div style="margin-bottom:16px;">
        <h3 style="color:${hatColors[hat]};font-size:14px;font-weight:900;margin:0 0 8px 0;">${hat} HATTI</h3>
        ${items.map(item => `
          <div style="background:#1e293b;border-radius:8px;padding:12px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;">
            <div>
              <span style="background:#334155;color:#94a3b8;font-size:11px;padding:2px 8px;border-radius:99px;font-weight:700;">${item.week_number}. Hafta</span>
              <span style="color:#e2e8f0;font-size:13px;font-weight:700;margin-left:8px;">${item.product_name}</span>
            </div>
            <div style="text-align:right;">
              ${item.capacity_per_shift > 0 ? `<p style="color:#64748b;font-size:11px;margin:0;">${Number(item.capacity_per_shift).toLocaleString("tr-TR")} adet/vardiya</p>` : ""}
              ${item.start_date && item.end_date ? `<p style="color:#475569;font-size:11px;margin:4px 0 0 0;">${new Date(item.start_date).toLocaleDateString("tr-TR")} — ${new Date(item.end_date).toLocaleDateString("tr-TR")}</p>` : ""}
            </div>
          </div>`).join("")}
      </div>`;
  }).join("");

  return `
    <div style="margin-bottom:24px;background:#0f172a;border-radius:12px;padding:24px;border:1px solid #334155;">
      <h2 style="color:#f97316;margin:0 0 6px 0;font-size:18px;border-bottom:1px solid #1e293b;padding-bottom:12px;">📅 AYLIK ÜRETİM PLANI</h2>
      <p style="color:#64748b;font-size:12px;margin:0 0 16px 0;">${new Date(startDate).toLocaleDateString("tr-TR")} — ${new Date(endDate).toLocaleDateString("tr-TR")}</p>
      ${hatSections || '<p style="color:#475569;text-align:center;">Plan girilmemiş</p>'}
    </div>`;
}

export async function POST(req: NextRequest) {
  // Cron-job.org token kontrolü
  const adminToken = req.headers.get("x-admin-token");
  const isCronRequest = adminToken === process.env.ADMIN_SECRET_TOKEN;

  if (!isCronRequest) {
    // Admin panelinden gelen istek — session kontrolü
    const authHeader = req.headers.get("authorization") || "";
    const token = authHeader.replace("Bearer ", "");
    const supabaseAuth = createClient(
      process.env.NEXT_PUBLIC_DATABASE_URL || "",
      process.env.NEXT_PUBLIC_DATABASE_PUBLISHABLE_KEY || ""
    );
    const { data: { user } } = await supabaseAuth.auth.getUser(token);
    const role = user?.user_metadata?.role;
    if (!["admin", "uretim_muduru", "fabrika_yoneticisi"].includes(role || "")) {
      return NextResponse.json({ success: false, error: "Yetkisiz erişim" }, { status: 401 });
    }
  }

  try {
    const body = await req.json();
    const {
      period = "aylik",
      testMode = false,
      startDate: customStart,
      endDate: customEnd,
      productionSchedule = [],
    } = body;

    const isPlanOnly = period === "plan";

    const endDate = customEnd ? new Date(customEnd) : new Date();
    const startDate = customStart ? new Date(customStart) : new Date();
    if (!customStart) startDate.setDate(startDate.getDate() - (period === "aylik" ? 29 : 6));

    const days = Math.round((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const dateRange = `${startDate.toLocaleDateString("tr-TR")} — ${endDate.toLocaleDateString("tr-TR")}`;
    const periodLabel = isPlanOnly ? "Üretim Planı" : period === "aylik" ? "Aylık" : "Haftalık";

    const [recipients, settingsRes] = await Promise.all([
      supabase.from("report_recipients").select("*").eq("active", true),
      supabase.from("report_settings").select("*").limit(1).single(),
    ]);

    const recipientsData = recipients.data || [];
    const s = settingsRes.data;

    // Plan maili
    if (isPlanOnly) {
      const planHtml = `<!DOCTYPE html>
      <html><head><meta charset="utf-8"></head>
      <body style="background:#0a0f1e;font-family:Arial,sans-serif;padding:24px;margin:0;">
        <div style="max-width:620px;margin:0 auto;">
          <div style="background:#0f172a;border-radius:16px;padding:28px;border:1px solid #1e293b;margin-bottom:20px;">
            <h1 style="color:#ffffff;margin:0 0 6px 0;font-size:22px;"> Meysu Gıda Fabrika</h1>
            <p style="color:#f97316;margin:0;font-size:15px;font-weight:700;">Aylık Üretim Planı</p>
            <p style="color:#64748b;margin:6px 0 0 0;font-size:13px;">📅 ${dateRange}</p>
          </div>
          ${buildPlanSection(productionSchedule, customStart, customEnd)}
          <p style="color:#334155;font-size:11px;text-align:center;margin-top:20px;">
            Bu rapor Meysu Gıda Fabrika Yönetim Sistemi tarafından oluşturulmuştur.
          </p>
        </div>
      </body></html>`;

      const mailPromises = recipientsData.map((recipient: any) =>
        resend.emails.send({
          from: "Meysu Rapor <onboarding@resend.dev>",
          to: [recipient.email],
          subject: `📅 Meysu Gıda — Üretim Planı | ${dateRange}`,
          html: planHtml,
        })
      );
      await Promise.all(mailPromises);
      return NextResponse.json({ success: true, sent: recipientsData.length, dateRange });
    }

    // Normal haftalık/aylık rapor
    const [stops, eod] = await Promise.all([
      supabase.from("machine_stop_logs").select("*").gte("created_at", startDate.toISOString()).lte("created_at", endDate.toISOString() + "T23:59:59"),
      supabase.from("end_of_day_logs").select("*").gte("created_at", startDate.toISOString()).lte("created_at", endDate.toISOString() + "T23:59:59"),
    ]);

    const stopsData = stops.data || [];
    const eodData = eod.data || [];
    const kutuTarget = period === "aylik" ? (s?.kutu_monthly_target || 0) : Math.round((s?.kutu_monthly_target || 0) / 30 * days);
    const petTarget = period === "aylik" ? (s?.pet_monthly_target || 0) : Math.round((s?.pet_monthly_target || 0) / 30 * days);
    const camTarget = period === "aylik" ? (s?.cam_monthly_target || 0) : Math.round((s?.cam_monthly_target || 0) / 30 * days);

    const HATLAR: Record<string, { machines: string[]; target: number }> = {
      "KUTU HATTI": { machines: ["Kutu Dolum", "Kutu Paketleme", "Kutu Paletleme", "Kutu Depal"], target: kutuTarget },
      "PET HATTI": { machines: ["Pet Dolum", "Pet Şişirme", "Pet Etiketleme", "Pet Paketleme", "Pet Paletleme"], target: petTarget },
      "CAM HATTI": { machines: ["Cam Dolum", "Cam Depal", "Cam Etiket", "Cam Paketleme", "Cam Paletleme"], target: camTarget },
    };

    const mailPromises = recipientsData.map(async (recipient: any) => {
      const hatSections: string[] = [];
      if (recipient.receives_kutu) hatSections.push(buildHatSection("KUTU HATTI", HATLAR["KUTU HATTI"].machines, stopsData, eodData, days, HATLAR["KUTU HATTI"].target));
      if (recipient.receives_pet) hatSections.push(buildHatSection("PET HATTI", HATLAR["PET HATTI"].machines, stopsData, eodData, days, HATLAR["PET HATTI"].target));
      if (recipient.receives_cam) hatSections.push(buildHatSection("CAM HATTI", HATLAR["CAM HATTI"].machines, stopsData, eodData, days, HATLAR["CAM HATTI"].target));
      if (hatSections.length === 0) return;

      // Üretim planı bölümü
      const planSection = productionSchedule.length > 0
        ? buildPlanSection(productionSchedule, customStart || startDate.toISOString().split("T")[0], customEnd || endDate.toISOString().split("T")[0])
        : "";

      const html = `<!DOCTYPE html>
      <html><head><meta charset="utf-8"></head>
      <body style="background:#0a0f1e;font-family:Arial,sans-serif;padding:24px;margin:0;">
        <div style="max-width:620px;margin:0 auto;">
          <div style="background:#0f172a;border-radius:16px;padding:28px;border:1px solid #1e293b;margin-bottom:20px;">
            <h1 style="color:#ffffff;margin:0 0 6px 0;font-size:22px;"> Meysu Gıda Fabrika</h1>
            <p style="color:#84cc16;margin:0;font-size:15px;font-weight:700;">${periodLabel} Üretim Raporu</p>
            <p style="color:#64748b;margin:6px 0 0 0;font-size:13px;">📅 ${dateRange} (${days} gün)</p>
          </div>
          ${hatSections.join("")}
          ${planSection}
          <p style="color:#334155;font-size:11px;text-align:center;margin-top:20px;">
            Bu rapor Meysu Gıda Fabrika Yönetim Sistemi tarafından otomatik oluşturulmuştur.
          </p>
        </div>
      </body></html>`;

      return resend.emails.send({
        from: "Meysu Rapor <onboarding@resend.dev>",
        to: testMode ? ["enesscelikk@outlook.com.tr"] : [recipient.email],
        subject: ` Meysu Gıda — ${periodLabel} Raporu | ${dateRange}`,
        html,
      });
    });

    await Promise.all(mailPromises.filter(Boolean));
    return NextResponse.json({ success: true, sent: recipientsData.length, dateRange });
  } catch (error: any) {
    console.error("Mail error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}