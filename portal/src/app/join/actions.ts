"use server";

import { redirect } from "next/navigation";
import { joinRequestInput, requestToJoin } from "@/server/members";

export type JoinState = { errors?: Record<string, string>; values?: Record<string, string> };

export async function submitJoinRequest(_prev: JoinState, formData: FormData): Promise<JoinState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    note: String(formData.get("note") ?? ""),
  };
  const parsed = joinRequestInput.safeParse(values);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { errors, values };
  }
  await requestToJoin(parsed.data);
  redirect("/join/thanks");
}
