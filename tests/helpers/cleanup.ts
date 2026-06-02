import { adminClient } from "./supabase";
import { TEST_MARKER } from "./env";
import { todayTR, startOfDayTR, endOfDayTR } from "../../src/lib/dateUtils";

const TABLES = [
  "machine_start_logs",
  "machine_stop_logs",
  "end_of_day_logs",
] as const;

export async function cleanupTestData() {
  const admin = adminClient();
  const today = todayTR();
  for (const table of TABLES) {
    await admin
      .from(table)
      .delete()
      .gte("created_at", startOfDayTR(today))
      .lte("created_at", endOfDayTR(today))
      .like("operator_name", `%${TEST_MARKER}%`);
  }
}

export async function cleanupTestCapacities() {
  // Kapasiteler kalıcı yapılandırma — test sonrası geri alınmaz (manuel reset)
}
