"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { safeNextPath } from "@/server/oauth-return";

const input = z.object({ email: z.email(), callback: z.string() });

export async function requestSignInLink(formData: FormData) {
  const parsed = input.safeParse({ email: formData.get("email"), callback: formData.get("callback") ?? "" });
  if (!parsed.success) redirect("/sign-in?error=email");
  const { email, callback } = parsed.data;
  // The callback is either /portal-side path or the authorize endpoint (both same-site).
  const callbackURL = safeNextPath(callback);
  await auth.api.signInMagicLink({
    headers: await headers(),
    body: { email, callbackURL, errorCallbackURL: "/sign-in/error" },
  });
  redirect(`/sign-in/check-email?email=${encodeURIComponent(email)}`);
}
