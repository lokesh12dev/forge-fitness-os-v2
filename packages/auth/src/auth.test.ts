import { describe, expect, it } from "vitest";
import {
  assertBusinessPortalAccess,
  assertClientDataAccess,
  assertGymAccess,
  ForbiddenError,
  MfaRequiredError,
} from "./rbac";
import { computeTotpCode, generateTotpSecret, verifyTotpCode } from "./mfa";
import { checkAuthLockout, clearAuthFailures, recordAuthFailure } from "./rate-limit";

describe("Phase 2 Auth, RBAC, MFA & Isolation", () => {
  it("prevents Client A from reading Client B data", () => {
    const clientA = { userId: "client-a", role: "CLIENT" as const, mfaVerified: false };
    expect(() => assertClientDataAccess(clientA, "client-a")).not.toThrow();
    expect(() => assertClientDataAccess(clientA, "client-b")).toThrow(ForbiddenError);
  });

  it("prevents unassigned Trainer from reading client data and enforces consent scopes", () => {
    const trainer = {
      userId: "trainer-1",
      role: "TRAINER" as const,
      mfaVerified: false,
      assignedClientIds: ["client-a"],
    };
    expect(() => assertClientDataAccess(trainer, "client-b")).toThrow(ForbiddenError);
    expect(() =>
      assertClientDataAccess(trainer, "client-a", "shareBodyMetrics", {
        shareWorkouts: true,
        shareNutrition: true,
        shareBodyMetrics: false,
        shareFormClips: true,
        shareProgressPhotos: false,
      }),
    ).toThrow(ForbiddenError);
    expect(() =>
      assertClientDataAccess(trainer, "client-a", "shareWorkouts", {
        shareWorkouts: true,
        shareNutrition: true,
        shareBodyMetrics: false,
        shareFormClips: true,
        shareProgressPhotos: false,
      }),
    ).not.toThrow();
  });

  it("enforces mandatory MFA for OWNER and ADMIN on business portal and gym access", () => {
    const unverifiedOwner = {
      userId: "owner-1",
      role: "OWNER" as const,
      mfaVerified: false,
      gymIds: ["gym-1"],
    };
    expect(() => assertBusinessPortalAccess(unverifiedOwner)).toThrow(MfaRequiredError);
    expect(() => assertGymAccess(unverifiedOwner, "gym-1")).toThrow(MfaRequiredError);

    const verifiedOwner = { ...unverifiedOwner, mfaVerified: true };
    expect(() => assertBusinessPortalAccess(verifiedOwner)).not.toThrow();
    expect(() => assertGymAccess(verifiedOwner, "gym-1")).not.toThrow();
    expect(() => assertGymAccess(verifiedOwner, "gym-other")).toThrow(ForbiddenError);
  });

  it("limits STAFF to their own gym and blocks CLIENT from business portal", () => {
    const staff = { userId: "staff-1", role: "STAFF" as const, mfaVerified: false, gymIds: ["gym-1"] };
    expect(() => assertGymAccess(staff, "gym-1")).not.toThrow();
    expect(() => assertGymAccess(staff, "gym-2")).toThrow(ForbiddenError);

    const client = { userId: "client-1", role: "CLIENT" as const, mfaVerified: false };
    expect(() => assertBusinessPortalAccess(client)).toThrow(ForbiddenError);
  });

  it("generates and verifies RFC 6238 TOTP codes", () => {
    const secret = generateTotpSecret();
    const now = 1_700_000_000_000;
    const code = computeTotpCode(secret, now);
    expect(verifyTotpCode(secret, code, now)).toBe(true);
    expect(verifyTotpCode(secret, "000000", now)).toBe(false);
  });

  it("enforces exponential lockout after 5 auth failures", () => {
    const key = "login:test@forge.fit";
    clearAuthFailures(key);
    for (let i = 0; i < 4; i++) {
      expect(recordAuthFailure(key, 1000).locked).toBe(false);
    }
    const fifth = recordAuthFailure(key, 1000);
    expect(fifth.locked).toBe(true);
    expect(checkAuthLockout(key, 2000).allowed).toBe(false);
    clearAuthFailures(key);
    expect(checkAuthLockout(key, 2000).allowed).toBe(true);
  });
});
