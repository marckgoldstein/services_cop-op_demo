"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/auth";

export async function answerConsent(formData: FormData) {
  const accept = formData.get("accept") === "yes";
  const oauthQuery = String(formData.get("oauth_query") ?? "");
  const result = await auth.api.oauth2Consent({ headers: await headers(), body: { accept, oauth_query: oauthQuery } });
  redirect(result.url);
}
