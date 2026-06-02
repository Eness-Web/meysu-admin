import { timingSafeEqual } from "crypto";

function safeEqual(a: string, b: string) {
  const aBuf = Buffer.from(a);
  const bBuf = Buffer.from(b);
  if (aBuf.length !== bBuf.length) return false;
  return timingSafeEqual(aBuf, bBuf);
}

export function isValidAdminToken(headers: Headers) {
  const provided = headers.get("x-admin-token") ?? "";
  const expected = process.env.ADMIN_SECRET_TOKEN ?? "";
  if (!provided || !expected) return false;
  return safeEqual(provided, expected);
}

