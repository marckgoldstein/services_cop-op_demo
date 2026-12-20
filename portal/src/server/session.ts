import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAdmin } from "@/server/access";

/** The signed-in member, or null. */
export async function currentUser() {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

/** For member pages: sends visitors to sign in first. */
export async function requireMember(returnTo = "/portal") {
  const user = await currentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(returnTo)}`);
  return user;
}

/** For admin pages and actions. */
export async function requireAdmin() {
  const user = await requireMember("/admin");
  if (!isAdmin(user.role)) redirect("/portal");
  return user;
}
