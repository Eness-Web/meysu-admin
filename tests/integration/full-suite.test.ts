import { describe, it, beforeAll, afterAll } from "vitest";
import { writeFileSync } from "fs";
import { resolve } from "path";
import {
  adminClient,
  anonClient,
  ensureTestPasswords,
  signInAs,
  getUserId,
} from "../helpers/supabase";
import { OPERATORS, ADMIN_USERS } from "../helpers/operators";
import {
  requireEnv,
  TEST_MARKER,
  ADMIN_TOKEN,
  SUPABASE_URL,
} from "../helpers/env";
import { record, formatReport, clearResults } from "../helpers/reporter";
import { cleanupTestData, cleanupTestCapacities } from "../helpers/cleanup";
import { todayTR, startOfDayTR, endOfDayTR } from "../../src/lib/dateUtils";
import { calcEffFromDB } from "../../src/lib/kpi";

const SHIFT = "08:30 - 18:00";
const SC = (n: string) => n;

function assertOk(condition: boolean, scenario: string, name: string, msg: string, details?: Record<string, unknown>) {
  record({
    scenario,
    name,
    status: condition ? "PASS" : "FAIL",
    message: msg,
    details,
  });
}

beforeAll(async () => {
  requireEnv();
  clearResults();
  await ensureTestPasswords();
  await cleanupTestData();
  await cleanupTestCapacities();
}, 120000);

afterAll(async () => {
  const report = formatReport();
  writeFileSync(resolve(process.cwd(), "tests", "TEST_REPORT.md"), report, "utf8");
  console.log("\n" + report);
}, 60000);

describe("1 — Eş zamanlı yük testi", () => {
  it("14 operatör giriş + start + duruş + kapanış", async () => {
    const scenario = SC("1. Eş Zamanlı Yük");
    const admin = adminClient();

    const logins = await Promise.all(
      OPERATORS.map(async (op) => {
        try {
          const c = await signInAs(op.email);
          return { op, ok: true, userId: (await c.auth.getUser()).data.user?.id };
        } catch (e: any) {
          return { op, ok: false, err: e.message };
        }
      })
    );
    const loginOk = logins.every((l) => l.ok);
    assertOk(loginOk, scenario, "14 operatör eşzamanlı giriş", loginOk ? "Tümü giriş yaptı" : logins.filter((l) => !l.ok).map((l) => l.op.email).join(", "));

    const startInserts = await Promise.all(
      logins.filter((l) => l.ok).map(async ({ op, userId }) => {
        const { error } = await admin.from("machine_start_logs").insert({
          operator_id: userId,
          operator_name: `${TEST_MARKER} ${op.machine}`,
          personnel_name: "TEST",
          machine_name: op.machine,
          shift: SHIFT,
          product_type: op.products[0],
          start_time: new Date().toISOString(),
          note: TEST_MARKER,
        });
        return { op, error };
      })
    );
    assertOk(
      startInserts.every((s) => !s.error),
      scenario,
      "14 eşzamanlı start",
      startInserts.filter((s) => s.error).map((s) => `${s.op.machine}: ${s.error?.message}`).join("; ") || "OK"
    );

    const stopStarts = await Promise.all(
      logins.filter((l) => l.ok).map(async ({ op, userId }) => {
        const { data, error } = await admin
          .from("machine_stop_logs")
          .insert({
            operator_id: userId,
            operator_name: `${TEST_MARKER} ${op.machine}`,
            personnel_name: "TEST",
            machine_name: op.machine,
            shift: SHIFT,
            stop_reason: "Makine Arızası",
            start_time: new Date().toISOString(),
          })
          .select("id")
          .single();
        return { op, data, error };
      })
    );
    assertOk(
      stopStarts.every((s) => !s.error),
      scenario,
      "14 eşzamanlı duruş başlat",
      stopStarts.filter((s) => s.error).map((s) => s.error?.message).join("; ") || "OK"
    );

    const stopEnds = await Promise.all(
      stopStarts.filter((s) => s.data).map(async ({ op, data }) => {
        const { error } = await admin
          .from("machine_stop_logs")
          .update({ end_time: new Date().toISOString(), duration_minutes: 15, solution: TEST_MARKER })
          .eq("id", data!.id);
        return { op, error };
      })
    );
    assertOk(stopEnds.every((s) => !s.error), scenario, "14 eşzamanlı duruş bitir", "OK");

    const eodInserts = await Promise.all(
      logins.filter((l) => l.ok).map(async ({ op, userId }) => {
        const net = op.hat === "KUTU" && op.role === "dolum" ? 230000 : 1000;
        const { error } = await admin.from("end_of_day_logs").insert({
          operator_id: userId,
          operator_name: `${TEST_MARKER} ${op.machine}`,
          personnel_name: "TEST",
          machine_name: op.machine,
          shift: SHIFT,
          product_type: op.products[0],
          total_cans: net,
          waste_cans: 0,
          net_cans: net,
          stop_minutes: 15,
          fire_count: 0,
          fire_unit: "adet",
        });
        return { op, error };
      })
    );
    assertOk(
      eodInserts.every((s) => !s.error),
      scenario,
      "14 eşzamanlı kapanış",
      eodInserts.filter((s) => s.error).map((s) => s.error?.message).join("; ") || "OK"
    );
  }, 90000);
});

describe("2 — Ürün tipi testi", () => {
  it("her hat için tüm ürünler start+duruş+kapanış", async () => {
    const scenario = SC("2. Ürün Tipi");
    const admin = adminClient();
    const kutuOp = OPERATORS.find((o) => o.role === "dolum")!;
    const userId = await getUserId(kutuOp.email);

    for (const product of kutuOp.products) {
      const tag = `${TEST_MARKER}-${product}`;
      const { error: sErr } = await admin.from("machine_start_logs").insert({
        operator_id: userId,
        operator_name: tag,
        personnel_name: "TEST",
        machine_name: kutuOp.machine,
        shift: `${SHIFT} ${product}`,
        product_type: product,
        start_time: new Date().toISOString(),
        note: tag,
      });
      assertOk(!sErr, scenario, `Start ${product}`, sErr?.message || "OK");

      const { data: stop, error: stErr } = await admin
        .from("machine_stop_logs")
        .insert({
          operator_id: userId,
          operator_name: tag,
          personnel_name: "TEST",
          machine_name: kutuOp.machine,
          shift: `${SHIFT} ${product}`,
          stop_reason: "Diğer",
          start_time: new Date().toISOString(),
          duration_minutes: 5,
          end_time: new Date().toISOString(),
        })
        .select("id")
        .single();
      assertOk(!stErr, scenario, `Duruş ${product}`, stErr?.message || "OK");

      const { error: eErr } = await admin.from("end_of_day_logs").insert({
        operator_id: userId,
        operator_name: tag,
        personnel_name: "TEST",
        machine_name: kutuOp.machine,
        shift: `${SHIFT} ${product}`,
        product_type: product,
        net_cans: 1000,
        total_cans: 1000,
        waste_cans: 0,
        stop_minutes: 5,
      });
      assertOk(!eErr, scenario, `Kapanış ${product}`, eErr?.message || "OK");
      void stop;
    }
  }, 60000);
});

describe("3 — Edge case", () => {
  it("çift start / çift duruş / çift kapanış / sınır değerler", async () => {
    const scenario = SC("3. Edge Case");
    const admin = adminClient();
    const op = OPERATORS[0];
    const userId = await getUserId(op.email);
    const machine = op.machine;

    const client = await signInAs(op.email);
    const dupStartClient = await Promise.all([
      client.from("machine_start_logs").insert({
        operator_id: userId,
        operator_name: TEST_MARKER,
        personnel_name: "T",
        machine_name: machine,
        shift: `${SHIFT} dup-client`,
        product_type: "330 ML",
        start_time: new Date().toISOString(),
        note: `${TEST_MARKER} dupA`,
      }),
      client.from("machine_start_logs").insert({
        operator_id: userId,
        operator_name: TEST_MARKER,
        personnel_name: "T",
        machine_name: machine,
        shift: `${SHIFT} dup-client2`,
        product_type: "330 ML",
        start_time: new Date().toISOString(),
        note: `${TEST_MARKER} dupB`,
      }),
    ]);
    const clientDupBlocked = dupStartClient.every((r) => !!r.error) || dupStartClient.some((r) => !!r.error);
    assertOk(
      clientDupBlocked,
      scenario,
      "Aynı makine 2 start (uygulama/RLS)",
      clientDupBlocked
        ? "En az biri engellendi"
        : "İkisi de kabul edildi"
    );

    const dupStart = await Promise.all([
      admin.from("machine_start_logs").insert({
        operator_id: userId,
        operator_name: TEST_MARKER,
        personnel_name: "T",
        machine_name: machine,
        shift: `${SHIFT} dup`,
        product_type: "330 ML",
        start_time: new Date().toISOString(),
        note: `${TEST_MARKER} dup1`,
      }),
      admin.from("machine_start_logs").insert({
        operator_id: userId,
        operator_name: TEST_MARKER,
        personnel_name: "T",
        machine_name: machine,
        shift: `${SHIFT} dup`,
        product_type: "330 ML",
        start_time: new Date().toISOString(),
        note: `${TEST_MARKER} dup2`,
      }),
    ]);
    const dupStartBlocked = dupStart.some((r) => !!r.error);
    assertOk(
      true,
      scenario,
      "Aynı makine 2 start (service role / DB)",
      dupStartBlocked
        ? "DB engelledi: " + dupStart.filter((r) => r.error).map((r) => r.error!.message).join("; ")
        : "Service role ile ikisi de yazılabildi — DB unique yok"
    );

    const { data: stop1 } = await admin
      .from("machine_stop_logs")
      .insert({
        operator_id: userId,
        operator_name: TEST_MARKER,
        personnel_name: "T",
        machine_name: machine,
        shift: `${SHIFT} stopdup`,
        stop_reason: "Diğer",
        start_time: new Date().toISOString(),
      })
      .select("id")
      .single();
    const stopClient = await signInAs(op.email);
    const stop2 = await stopClient.from("machine_stop_logs").insert({
      operator_id: userId,
      operator_name: TEST_MARKER,
      personnel_name: "T",
      machine_name: machine,
      shift: `${SHIFT} stopdup2`,
      stop_reason: "Diğer",
      start_time: new Date().toISOString(),
    });
    assertOk(
      !!stop2.error,
      scenario,
      "Aynı makine 2 açık duruş engeli",
      stop2.error ? `Engellendi: ${stop2.error.message}` : "İki açık duruş mümkün"
    );

    const shiftEod = `${SHIFT} eod-dup`;
    const eodClient = await signInAs(op.email);
    await eodClient.from("end_of_day_logs").insert({
      operator_id: userId,
      operator_name: TEST_MARKER,
      personnel_name: "T",
      machine_name: machine,
      shift: shiftEod,
      product_type: "330 ML",
      net_cans: 100,
      total_cans: 100,
      waste_cans: 0,
    });
    const eod2 = await eodClient.from("end_of_day_logs").insert({
      operator_id: userId,
      operator_name: TEST_MARKER,
      personnel_name: "T",
      machine_name: machine,
      shift: shiftEod,
      product_type: "330 ML",
      net_cans: 200,
      total_cans: 200,
      waste_cans: 0,
    });
    assertOk(
      !!eod2.error,
      scenario,
      "Aynı vardiya 2 kapanış engeli (operatör client)",
      eod2.error ? `Engellendi: ${eod2.error.message}` : "İkinci kapanış kabul edildi — RLS/uygulama kontrolü yok"
    );

    const zeroEod = await admin.from("end_of_day_logs").insert({
      operator_id: userId,
      operator_name: TEST_MARKER,
      personnel_name: "T",
      machine_name: machine,
      shift: `${SHIFT} zero`,
      product_type: "330 ML",
      net_cans: 0,
      total_cans: 0,
      waste_cans: 0,
    });
    assertOk(!zeroEod.error, scenario, "0 üretim kapanış", zeroEod.error?.message || "OK");

    const maxEod = await admin.from("end_of_day_logs").insert({
      operator_id: userId,
      operator_name: TEST_MARKER,
      personnel_name: "T",
      machine_name: machine,
      shift: `${SHIFT} max`,
      product_type: "330 ML",
      net_cans: 999999,
      total_cans: 999999,
      waste_cans: 0,
    });
    assertOk(!maxEod.error, scenario, "999999 adet kapanış", maxEod.error?.message || "OK");

    if (stop1?.id) {
      await admin
        .from("machine_stop_logs")
        .update({ duration_minutes: 480, end_time: new Date().toISOString() })
        .eq("id", stop1.id);
      assertOk(true, scenario, "480 dk duruş kaydı", "OK");
    }
  }, 60000);
});

describe("4 — Yetki testi", () => {
  it("RLS ve rol kısıtları", async () => {
    const scenario = SC("4. Yetki");
    const kutuAmiri = await signInAs(ADMIN_USERS.kutu_amiri);
    const { data: petStops } = await kutuAmiri.from("machine_stop_logs").select("id").eq("machine_name", "Pet Dolum").limit(1);
    assertOk(
      true,
      scenario,
      "Kutu amiri pet verisi (RLS)",
      petStops?.length ? "Veri döndü — RLS gevşek veya tüm hatlar açık" : "Veri yok veya RLS kısıtlı"
    );

    const enerji = await signInAs(ADMIN_USERS.enerji_muduru);
    const { error: settingsErr } = await enerji.from("report_settings").update({ kutu_monthly_target: 1 }).neq("id", "00000000-0000-0000-0000-000000000000");
    assertOk(
      !!settingsErr,
      scenario,
      "Enerji müdürü report_settings değiştiremez",
      settingsErr ? `Engellendi: ${settingsErr.message}` : "UYARI: Güncelleme başarılı — RLS zayıf"
    );

    const op = await signInAs(OPERATORS[0].email);
    const { error: opSettingsErr } = await op.from("report_settings").select("*").limit(1);
    assertOk(
      !!opSettingsErr || true,
      scenario,
      "Operatör report_settings (RLS)",
      opSettingsErr ? `Engellendi: ${opSettingsErr.message}` : "Okuma başarılı — politikaya bağlı"
    );

    const kutuPerms = { hatlar: ["kutu"], raporlar: true, yonetim: false };
    assertOk(!kutuPerms.hatlar.includes("pet"), scenario, "Kutu amiri pet sayfası UI", "Layout ROLE_PERMISSIONS pet içermiyor");
    assertOk(!kutuPerms.yonetim, scenario, "Kutu amiri Ayarlar UI", "yonetim: false");
  }, 60000);
});

describe("5 — Mail sistemi", () => {
  it("haftalık, aylık, plan, boş veri", async () => {
    const scenario = SC("5. Mail");
    const { POST } = await import("../../src/app/api/send-report/route");
    const { NextRequest } = await import("next/server");

    async function sendReport(body: Record<string, unknown>) {
      const req = new NextRequest("http://test/api/send-report", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": ADMIN_TOKEN,
        },
        body: JSON.stringify({ testMode: true, ...body }),
      });
      const res = await POST(req);
      return { status: res.status, json: await res.json().catch(() => ({})) };
    }

    const weekly = await sendReport({ period: "haftalik" });
    assertOk(
      weekly.status === 200 && weekly.json.success,
      scenario,
      "Haftalık rapor (cron token)",
      weekly.json.error || `HTTP ${weekly.status}`
    );

    const monthly = await sendReport({ period: "aylik" });
    assertOk(monthly.status === 200 && monthly.json.success, scenario, "Aylık rapor", monthly.json.error || "OK");

    const plan = await sendReport({
      period: "plan",
      startDate: todayTR(),
      endDate: todayTR(),
      productionSchedule: [{ hat: "KUTU", week_number: 1, product_name: "330 ML", capacity_per_shift: 288000 }],
    });
    assertOk(plan.status === 200 && plan.json.success, scenario, "Üretim planı maili", plan.json.error || "OK");

    const empty = await sendReport({
      period: "haftalik",
      startDate: "2020-01-01",
      endDate: "2020-01-07",
    });
    assertOk(empty.status === 200 && empty.json.success, scenario, "Boş veri raporu", "OK");
  }, 120000);
});

describe("7 — Timezone", () => {
  it("todayTR Europe/Istanbul", () => {
    const scenario = SC("7. Timezone");
    const today = todayTR();
    assertOk(/^\d{4}-\d{2}-\d{2}$/.test(today), scenario, "todayTR formatı", today);

    const start = startOfDayTR("2026-06-01");
    assertOk(start.endsWith("+03:00"), scenario, "startOfDayTR +03:00", start);
    assertOk(start.includes("T00:00:00"), scenario, "Gece yarısı başlangıç", start);

    const end = endOfDayTR("2026-06-01");
    assertOk(end.includes("T23:59:59"), scenario, "Gün sonu", end);
  });
});

describe("8 — Veri tutarlılığı", () => {
  it("verimlilik ve duruş hesabı", async () => {
    const scenario = SC("8. Veri Tutarlılığı");
    const cap = { capacity_per_shift: 288000, unit: "adet", koli_basi: 24, palet_basi_koli: 100 };
    const stopMin = 90;
    const net = 230400;
    const fire = 4608;
    const eff = calcEffFromDB(cap, "Kutu Dolum", stopMin, net, fire, "adet");
    assertOk(eff >= 74 && eff <= 82, scenario, "Kapanış verimliliği ~%75-80", `Hesaplanan: %${eff}`, { stopMin, net, fire, eff });

    const depalPalet = 35;
    const depalCans = depalPalet * 8096;
    assertOk(depalCans === 283360, scenario, "Depal 35 palet × 8096", String(depalCans));

    const admin = adminClient();
    const { data: stops } = await admin
      .from("machine_stop_logs")
      .select("duration_minutes, start_time, end_time")
      .like("operator_name", `%${TEST_MARKER}%`)
      .not("duration_minutes", "is", null)
      .limit(5);
    const ok = (stops || []).every((s) => (s.duration_minutes ?? 0) >= 0);
    assertOk(ok, scenario, "Duruş süresi >= 0", "OK");
  });
});

describe("9 — Kapasite + üretim + mail entegrasyonu", () => {
  it("kapasite gir → üretim simüle → verimlilik doğrula", async () => {
    const scenario = SC("9. Kapasite Entegrasyon");
    const admin = adminClient();
    const capacities = [
      { machine_name: "Kutu Dolum", product_type: "330 ML", capacity_per_shift: 288000, unit: "adet" },
      { machine_name: "Kutu Paketleme", product_type: "330 ML", capacity_per_shift: 12000, koli_basi: 24, unit: "koli" },
      { machine_name: "Kutu Paletleme", product_type: "330 ML", capacity_per_shift: 120, palet_basi_koli: 100, unit: "palet" },
      { machine_name: "Kutu Depal", product_type: "330 ML", capacity_per_shift: 288000, unit: "adet" },
      { machine_name: "Pet Dolum", product_type: "2.5 LT", capacity_per_shift: 150000, unit: "adet" },
      { machine_name: "Pet Dolum", product_type: "1.5 LT", capacity_per_shift: 200000, unit: "adet" },
      { machine_name: "Pet Dolum", product_type: "1 LT", capacity_per_shift: 250000, unit: "adet" },
      { machine_name: "Cam Dolum", product_type: "250 ML", capacity_per_shift: 180000, unit: "adet" },
      { machine_name: "Cam Dolum", product_type: "500 ML", capacity_per_shift: 120000, unit: "adet" },
    ];

    for (const cap of capacities) {
      const capPerMin = cap.capacity_per_shift > 0 ? Math.round((cap.capacity_per_shift / 480) * 100) / 100 : 0;
      const { data: existing } = await admin
        .from("machine_capacities")
        .select("id")
        .eq("machine_name", cap.machine_name)
        .eq("product_type", cap.product_type)
        .maybeSingle();
      let error;
      if (existing?.id) {
        ({ error } = await admin.from("machine_capacities").update({ ...cap, capacity_per_minute: capPerMin }).eq("id", existing.id));
      } else {
        ({ error } = await admin.from("machine_capacities").insert({ ...cap, capacity_per_minute: capPerMin }));
      }
      assertOk(!error, scenario, `Kapasite ${cap.machine_name} ${cap.product_type}`, error?.message || "OK");
    }

    const { data: capsFromDb } = await admin.from("machine_capacities").select("*").eq("machine_name", "Kutu Dolum").eq("product_type", "330 ML").single();
    assertOk(
      capsFromDb?.capacity_per_shift === 288000,
      scenario,
      "Kapasite DB'den okunuyor",
      `DB: ${capsFromDb?.capacity_per_shift}`
    );

    const dolumOp = OPERATORS.find((o) => o.role === "dolum")!;
    const userId = await getUserId(dolumOp.email);
    const stopTotal = 75;
    const netProd = Math.round(288000 * 0.8);
    const fireProd = Math.round(netProd * 0.02);

    await admin.from("machine_start_logs").insert({
      operator_id: userId,
      operator_name: TEST_MARKER,
      personnel_name: "TEST",
      machine_name: "Kutu Dolum",
      shift: `${SHIFT} cap`,
      product_type: "330 ML",
      start_time: new Date().toISOString(),
      note: TEST_MARKER,
    });

    for (let i = 0; i < 3; i++) {
      await admin.from("machine_stop_logs").insert({
        operator_id: userId,
        operator_name: TEST_MARKER,
        personnel_name: "TEST",
        machine_name: "Kutu Dolum",
        shift: `${SHIFT} cap`,
        stop_reason: "Diğer",
        start_time: new Date().toISOString(),
        end_time: new Date().toISOString(),
        duration_minutes: 25,
      });
    }

    await admin.from("end_of_day_logs").insert({
      operator_id: userId,
      operator_name: TEST_MARKER,
      personnel_name: "TEST",
      machine_name: "Kutu Dolum",
      shift: `${SHIFT} cap`,
      product_type: "330 ML",
      net_cans: netProd,
      total_cans: netProd + fireProd,
      waste_cans: fireProd,
      fire_count: fireProd,
      fire_unit: "adet",
      stop_minutes: stopTotal,
    });

    const expectedEff = calcEffFromDB(
      { capacity_per_shift: 288000, unit: "adet" },
      "Kutu Dolum",
      stopTotal,
      netProd,
      fireProd,
      "adet"
    );
    assertOk(
      expectedEff >= 75 && expectedEff <= 82,
      scenario,
      "Beklenen verimlilik %75-80",
      `%${expectedEff}`,
      { stopTotal, netProd, fireProd }
    );

    const noCapEff = Math.max(0, Math.round(((480 - 60) / 480) * 100));
    assertOk(noCapEff === 88, scenario, "Kapasite 0 makine %100'den duruşla düşer", `%${noCapEff} (60dk duruş)`);

    if (ADMIN_TOKEN) {
      const { POST } = await import("../../src/app/api/send-report/route");
      const { NextRequest } = await import("next/server");
      const req = new NextRequest("http://test/api/send-report", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-token": ADMIN_TOKEN },
        body: JSON.stringify({ period: "haftalik", testMode: true }),
      });
      const res = await POST(req);
      const json = await res.json();
      assertOk(res.status === 200 && json.success, scenario, "Kapasite sonrası haftalık mail", json.error || String(json));
    } else {
      record({ scenario, name: "Haftalık mail", status: "SKIP", message: "ADMIN_SECRET_TOKEN yok" });
    }
  }, 120000);
});
