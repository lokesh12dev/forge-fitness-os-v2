export type ForgeRole = "CLIENT" | "TRAINER" | "NUTRITIONIST" | "STAFF" | "OWNER" | "ADMIN";

export type ConsentScope = {
  shareWorkouts: boolean;
  shareNutrition: boolean;
  shareBodyMetrics: boolean;
  shareFormClips: boolean;
  shareProgressPhotos: boolean;
};

export interface AuthActor {
  userId: string;
  role: ForgeRole;
  mfaVerified: boolean;
  gymIds?: string[];
  assignedClientIds?: string[];
}

export class ForbiddenError extends Error {
  readonly status = 403;
  constructor(message = "Forbidden") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export class MfaRequiredError extends Error {
  readonly status = 403;
  constructor(message = "MFA verification required for this role") {
    super(message);
    this.name = "MfaRequiredError";
  }
}

export function requiresMfa(role: ForgeRole): boolean {
  return role === "OWNER" || role === "ADMIN";
}

export function assertBusinessPortalAccess(actor: AuthActor): void {
  if (actor.role === "CLIENT") {
    throw new ForbiddenError("Clients must sign in via /login");
  }
  if (requiresMfa(actor.role) && !actor.mfaVerified) {
    throw new MfaRequiredError();
  }
}

export function assertClientDataAccess(
  actor: AuthActor,
  targetClientId: string,
  requiredScope?: keyof ConsentScope,
  grantedScopes?: ConsentScope,
): void {
  if (actor.role === "ADMIN") {
    throw new ForbiddenError("Admins cannot read client health records without audited support flow");
  }
  if (actor.role === "CLIENT") {
    if (actor.userId !== targetClientId) {
      throw new ForbiddenError("Cannot read another client's data");
    }
    return;
  }
  if (actor.role === "TRAINER" || actor.role === "NUTRITIONIST") {
    const assigned = actor.assignedClientIds ?? [];
    if (!assigned.includes(targetClientId)) {
      throw new ForbiddenError("Coach is not assigned to this client");
    }
    if (requiredScope && (!grantedScopes || !grantedScopes[requiredScope])) {
      throw new ForbiddenError(`Client has not granted ${requiredScope} consent`);
    }
    return;
  }
  throw new ForbiddenError("Role cannot access client personal training records");
}

export function assertGymAccess(actor: AuthActor, gymId: string): void {
  if (actor.role === "ADMIN") {
    assertBusinessPortalAccess(actor);
    return;
  }
  if (actor.role === "OWNER" || actor.role === "STAFF" || actor.role === "TRAINER") {
    if (requiresMfa(actor.role) && !actor.mfaVerified) {
      throw new MfaRequiredError();
    }
    if (!actor.gymIds?.includes(gymId)) {
      throw new ForbiddenError("Not authorized for this gym");
    }
    return;
  }
  throw new ForbiddenError("Gym portal access denied");
}
