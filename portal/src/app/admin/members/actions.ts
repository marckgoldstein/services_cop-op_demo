"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { auth } from "@/auth";
import { requireAdmin } from "@/server/session";
import { addMember, decideRequest, MemberError, memberInput } from "@/server/members";

export type AddState = { errors?: Record<string, string>; values?: Record<string, string>; added?: string };

export async function addMemberAction(_prev: AddState, formData: FormData): Promise<AddState> {
  await requireAdmin();
  const values = { name: String(formData.get("name") ?? ""), email: String(formData.get("email") ?? "") };
  const parsed = memberInput.safeParse(values);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const i of parsed.error.issues) errors[String(i.path[0])] ??= i.message;
    return { errors, values };
  }
  try {
    await addMember(parsed.data, formData.get("role") === "admin" ? "admin" : "member");
  } catch (e) {
    if (e instanceof MemberError) return { errors: { email: e.message }, values };
    throw e;
  }
  revalidatePath("/admin/members");
  return { added: parsed.data.name };
}

export async function decideRequestAction(formData: FormData) {
  const admin = await requireAdmin();
  const decision = formData.get("decision") === "approve" ? "approved" : "declined";
  try {
    await decideRequest(String(formData.get("requestId")), decision, admin.id);
  } catch (e) {
    if (!(e instanceof MemberError)) throw e;
  }
  revalidatePath("/admin/members");
}

/** Change role, suspend or restore. An admin can't do any of these to themselves, so there's always an admin. */
export async function updateMemberAction(formData: FormData) {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId"));
  if (userId === admin.id) return;
  const h = await headers();
  switch (formData.get("change")) {
    case "make-admin":
      await auth.api.setRole({ headers: h, body: { userId, role: "admin" } });
      break;
    case "make-member":
      await auth.api.setRole({ headers: h, body: { userId, role: "member" } });
      break;
    case "suspend":
      // Bans the account and ends all of its sessions, so every service signs them out at its next check.
      await auth.api.banUser({ headers: h, body: { userId, banReason: "Suspended by an admin" } });
      break;
    case "restore":
      await auth.api.unbanUser({ headers: h, body: { userId } });
      break;
  }
  revalidatePath("/admin/members");
}
