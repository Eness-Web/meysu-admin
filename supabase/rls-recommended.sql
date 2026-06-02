-- Production öncesi Supabase SQL Editor'da çalıştırın.
-- Uygulama katmanı kontrollerini destekleyen RLS önerileri.

-- report_settings: sadece admin rolleri güncelleyebilir
ALTER TABLE report_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS report_settings_update_admin ON report_settings;
CREATE POLICY report_settings_update_admin ON report_settings
  FOR UPDATE TO authenticated
  USING (
    (auth.jwt() -> 'user_metadata' ->> 'role') IN (
      'admin', 'uretim_muduru', 'fabrika_yoneticisi'
    )
  );

-- machine_stop_logs: aynı makinede açık duruş varken yeni duruş engeli (örnek)
-- Not: Tam politika için mevcut şemaya göre uyarlayın.
