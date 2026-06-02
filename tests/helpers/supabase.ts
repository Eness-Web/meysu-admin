import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_ANON, SUPABASE_SERVICE, TEST_PASSWORD } from "./env";
import { OPERATORS, ADMIN_USERS } from "./operators";

export function adminClient(): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export function anonClient(): SupabaseClient {
  return createClient(SUPABASE_URL, SUPABASE_ANON, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function signInAs(email: string): Promise<SupabaseClient> {
  const client = anonClient();
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password: TEST_PASSWORD,
  });
  if (error) throw new Error(`Giriş başarısız (${email}): ${error.message}`);
  return client;
}

/** Tüm operatör ve test admin hesaplarına test şifresi ata */
export async function ensureTestPasswords() {
  const admin = adminClient();
  const emails = [
    ...OPERATORS.map((o) => o.email),
    ...Object.values(ADMIN_USERS),
  ];
  const { data } = await admin.auth.admin.listUsers({ perPage: 200 });
  const byEmail = new Map(data.users.map((u) => [u.email, u.id]));
  for (const email of emails) {
    const id = byEmail.get(email);
    if (!id) continue;
    await admin.auth.admin.updateUserById(id, { password: TEST_PASSWORD });
  }
}

export async function getUserId(email: string): Promise<string> {
  const admin = adminClient();
  const { data } = await admin.auth.admin.listUsers({ perPage: 200 });
  const u = data.users.find((x) => x.email === email);
  if (!u) throw new Error(`Kullanıcı bulunamadı: ${email}`);
  return u.id;
}
