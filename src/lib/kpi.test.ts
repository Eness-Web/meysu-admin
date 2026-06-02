import { describe, expect, it } from "vitest";
import { calcEff, calcEffFromDB } from "./kpi";

describe("calcEffFromDB", () => {
  const cap330 = {
    capacity_per_shift: 288000,
    koli_basi: 24,
    palet_basi_koli: 100,
    unit: "adet",
  };

  it("90 dk duruş, kapasite %80 üretim → ~75-80 verimlilik", () => {
    const net = Math.round(288000 * 0.8);
    const fire = Math.round(net * 0.02);
    const eff = calcEffFromDB(cap330, "Kutu Dolum", 90, net, fire, "adet");
    expect(eff).toBeGreaterThanOrEqual(74);
    expect(eff).toBeLessThanOrEqual(82);
  });

  it("kapanış yoksa sadece duruşa göre hesaplar", () => {
    const eff = calcEffFromDB(cap330, "Kutu Dolum", 90);
    expect(eff).toBe(81); // (288000 - 90*600) / 288000 ≈ 81%
  });

  it("kapasite 0 ise 0 döner", () => {
    expect(calcEffFromDB({ capacity_per_shift: 0, unit: "adet" }, "X", 10)).toBe(0);
  });

  it("paketleme fire koli biriminde", () => {
    const cap = { capacity_per_shift: 12000, koli_basi: 24, unit: "koli" };
    const eff = calcEffFromDB(cap, "Kutu Paketleme", 60, 9600, 48, "adet");
    expect(eff).toBeGreaterThan(0);
    expect(eff).toBeLessThanOrEqual(100);
  });

  it("paletleme fire palet biriminde", () => {
    const cap = {
      capacity_per_shift: 120,
      koli_basi: 24,
      palet_basi_koli: 100,
      unit: "palet",
    };
    const eff = calcEffFromDB(cap, "Kutu Paletleme", 30, 96, 2, "koli");
    expect(eff).toBeGreaterThan(0);
  });
});

describe("calcEff (sabit CAPACITY_MAP)", () => {
  it("Kutu Dolum 90 dk duruş", () => {
    expect(calcEff("Kutu Dolum", 90)).toBe(81);
  });

  it("Pet Dolum kapasite 0 → 0", () => {
    expect(calcEff("Pet Dolum", 10)).toBe(0);
  });
});

describe("Depal palet × 8096", () => {
  const DEPAL_PER_PALET = 8096;
  it("palet adedi kutu adedine çevrilir", () => {
    const palet = 35;
    const netCans = palet * DEPAL_PER_PALET;
    expect(netCans).toBe(283360);
  });
});
