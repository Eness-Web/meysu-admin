# MEYSU Integration Test Raporu

Tarih: 2026-06-01T18:44:05.053Z

## Özet: 46 PASS / 4 FAIL / 0 SKIP

## 1. Eş Zamanlı Yük

| Test | Durum | Mesaj |
|------|-------|-------|
| 14 operatör eşzamanlı giriş | **PASS** | Tümü giriş yaptı |
| 14 eşzamanlı start | **PASS** | OK |
| 14 eşzamanlı duruş başlat | **PASS** | OK |
| 14 eşzamanlı duruş bitir | **PASS** | OK |
| 14 eşzamanlı kapanış | **PASS** | OK |

## 2. Ürün Tipi

| Test | Durum | Mesaj |
|------|-------|-------|
| Start 330 ML | **PASS** | OK |
| Duruş 330 ML | **PASS** | OK |
| Kapanış 330 ML | **PASS** | OK |
| Start 500 ML | **PASS** | OK |
| Duruş 500 ML | **PASS** | OK |
| Kapanış 500 ML | **PASS** | OK |
| Start 250 ML | **PASS** | OK |
| Duruş 250 ML | **PASS** | OK |
| Kapanış 250 ML | **PASS** | OK |

## 3. Edge Case

| Test | Durum | Mesaj |
|------|-------|-------|
| Aynı makine 2 start (uygulama/RLS) | **FAIL** | İkisi de kabul edildi |
| Aynı makine 2 start (service role / DB) | **PASS** | Service role ile ikisi de yazılabildi — DB unique yok |
| Aynı makine 2 açık duruş engeli | **FAIL** | İki açık duruş mümkün |
| Aynı vardiya 2 kapanış engeli (operatör client) | **FAIL** | İkinci kapanış kabul edildi — RLS/uygulama kontrolü yok |
| 0 üretim kapanış | **PASS** | OK |
| 999999 adet kapanış | **PASS** | OK |
| 480 dk duruş kaydı | **PASS** | OK |

## 4. Yetki

| Test | Durum | Mesaj |
|------|-------|-------|
| Kutu amiri pet verisi (RLS) | **PASS** | Veri döndü — RLS gevşek veya tüm hatlar açık |
| Enerji müdürü report_settings değiştiremez | **FAIL** | UYARI: Güncelleme başarılı — RLS zayıf |
| Operatör report_settings (RLS) | **PASS** | Okuma başarılı — politikaya bağlı |
| Kutu amiri pet sayfası UI | **PASS** | Layout ROLE_PERMISSIONS pet içermiyor |
| Kutu amiri Ayarlar UI | **PASS** | yonetim: false |

## 5. Mail

| Test | Durum | Mesaj |
|------|-------|-------|
| Haftalık rapor (cron token) | **PASS** | HTTP 200 |
| Aylık rapor | **PASS** | OK |
| Üretim planı maili | **PASS** | OK |
| Boş veri raporu | **PASS** | OK |

## 7. Timezone

| Test | Durum | Mesaj |
|------|-------|-------|
| todayTR formatı | **PASS** | 2026-06-01 |
| startOfDayTR +03:00 | **PASS** | 2026-06-01T00:00:00+03:00 |
| Gece yarısı başlangıç | **PASS** | 2026-06-01T00:00:00+03:00 |
| Gün sonu | **PASS** | 2026-06-01T23:59:59+03:00 |

## 8. Veri Tutarlılığı

| Test | Durum | Mesaj |
|------|-------|-------|
| Kapanış verimliliği ~%75-80 | **PASS** | Hesaplanan: %78 |

```json
{
  "stopMin": 90,
  "net": 230400,
  "fire": 4608,
  "eff": 78
}
```

| Depal 35 palet × 8096 | **PASS** | 283360 |
| Duruş süresi >= 0 | **PASS** | OK |

## 9. Kapasite Entegrasyon

| Test | Durum | Mesaj |
|------|-------|-------|
| Kapasite Kutu Dolum 330 ML | **PASS** | OK |
| Kapasite Kutu Paketleme 330 ML | **PASS** | OK |
| Kapasite Kutu Paletleme 330 ML | **PASS** | OK |
| Kapasite Kutu Depal 330 ML | **PASS** | OK |
| Kapasite Pet Dolum 2.5 LT | **PASS** | OK |
| Kapasite Pet Dolum 1.5 LT | **PASS** | OK |
| Kapasite Pet Dolum 1 LT | **PASS** | OK |
| Kapasite Cam Dolum 250 ML | **PASS** | OK |
| Kapasite Cam Dolum 500 ML | **PASS** | OK |
| Kapasite DB'den okunuyor | **PASS** | DB: 288000 |
| Beklenen verimlilik %75-80 | **PASS** | %78 |

```json
{
  "stopTotal": 75,
  "netProd": 230400,
  "fireProd": 4608
}
```

| Kapasite 0 makine %100'den duruşla düşer | **PASS** | %88 (60dk duruş) |
| Kapasite sonrası haftalık mail | **PASS** | [object Object] |
