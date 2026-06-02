import { describe, expect, it } from "vitest";
import { isValidAdminToken } from "./adminAuth";

describe("isValidAdminToken", () => {
  it("returns false when token missing", () => {
    process.env.ADMIN_SECRET_TOKEN = "secret";
    const headers = new Headers();
    expect(isValidAdminToken(headers)).toBe(false);
  });

  it("returns true when token matches", () => {
    process.env.ADMIN_SECRET_TOKEN = "secret";
    const headers = new Headers({ "x-admin-token": "secret" });
    expect(isValidAdminToken(headers)).toBe(true);
  });

  it("returns false when token mismatches", () => {
    process.env.ADMIN_SECRET_TOKEN = "secret";
    const headers = new Headers({ "x-admin-token": "nope" });
    expect(isValidAdminToken(headers)).toBe(false);
  });
});

