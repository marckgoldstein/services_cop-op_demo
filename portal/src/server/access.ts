/** Who can open which service. Shared by the portal tiles and the sign-in gate. */
export type ServiceForAccess = {
  status: "draft" | "coming_soon" | "live" | "paused";
  audience: "members" | "admins";
};

export function isAdmin(role: string | null | undefined) {
  return role === "admin";
}

/** Admins can open any service (so they can test one before it launches). Members only live ones meant for them. */
export function canOpenService(svc: ServiceForAccess, role: string | null | undefined) {
  if (isAdmin(role)) return true;
  return svc.status === "live" && svc.audience === "members";
}

/** Whether a member sees the service's tile on their portal at all. */
export function canSeeService(svc: ServiceForAccess, role: string | null | undefined) {
  if (isAdmin(role)) return true;
  if (svc.audience === "admins") return false;
  return svc.status !== "draft";
}
