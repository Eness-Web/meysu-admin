const SHIFT_MINUTES = 480;

export const CAPACITY_MAP: Record<string, number> = {
  "Kutu Dolum": 288000,
  "Kutu Paketleme": 12000,
  "Kutu Paletleme": 120,
  "Kutu Depal": 288000,
  "Pet Dolum": 0, "Pet Şişirme": 0, "Pet Etiketleme": 0,
  "Pet Paketleme": 0, "Pet Paletleme": 0,
  "Cam Dolum": 0, "Cam Depal": 0, "Cam Etiket": 0,
  "Cam Paketleme": 0, "Cam Paletleme": 0,
};

// DB'den gelen kapasite objesiyle hesaplama
export function calcEffFromDB(
  capRow: { capacity_per_shift: number; koli_basi?: number; palet_basi_koli?: number; unit?: string },
  machine: string,
  stopMinutes: number,
  netCans?: number,
  fireCount?: number,
  fireUnit?: string
): number {
  const capacity = capRow.capacity_per_shift || 0;
  if (capacity === 0) return 0;
  const capacityPerMinute = capacity / SHIFT_MINUTES;

  if (netCans && netCans > 0) {
    // Kapanış girilmişse net üretim esas alınır; duruş dakikası tekrar düşülmez (çift ceza önlenir).
    let effectiveNet = netCans;
    if (fireCount && fireCount > 0) {
      const koliBasi = capRow.koli_basi || 24;
      const paletBasiKoli = capRow.palet_basi_koli || 100;
      if (capRow.unit === "palet") effectiveNet = netCans - fireCount / paletBasiKoli;
      else if (capRow.unit === "koli") effectiveNet = netCans - fireCount / koliBasi;
      else effectiveNet = netCans - fireCount;
    }
    return Math.max(0, Math.min(100, Math.round((effectiveNet / capacity) * 100)));
  }

  const lost = stopMinutes * capacityPerMinute;
  return Math.max(0, Math.round(((capacity - lost) / capacity) * 100));
}

// Geriye dönük uyumluluk — sabit CAPACITY_MAP ile
export function calcEff(
  machine: string,
  stopMinutes: number,
  netCans?: number,
  fireCount?: number,
  fireUnit?: string
): number {
  const capacity = CAPACITY_MAP[machine] || 0;
  if (capacity === 0) return 0;
  const capRow = {
    capacity_per_shift: capacity,
    koli_basi: machine === "Kutu Paketleme" ? 24 : 0,
    palet_basi_koli: machine === "Kutu Paletleme" ? 100 : 0,
    unit: machine === "Kutu Paletleme" ? "palet" : machine === "Kutu Paketleme" ? "koli" : "adet",
  };
  return calcEffFromDB(capRow, machine, stopMinutes, netCans, fireCount, fireUnit);
}

export function calcProduction(machine: string, stopMinutes: number): number {
  const capacity = CAPACITY_MAP[machine] || 0;
  if (capacity === 0) return 0;
  return Math.max(0, Math.round(capacity - stopMinutes * (capacity / SHIFT_MINUTES)));
}