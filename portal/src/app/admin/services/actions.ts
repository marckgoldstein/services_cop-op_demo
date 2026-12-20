"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/server/session";
import {
  createService,
  enableSignIn,
  rotateSignInSecret,
  serviceInput,
  ServiceError,
  signInClientInput,
  updateService,
} from "@/server/services";

export type FormState = { errors?: Record<string, string>; values?: Record<string, string>; saved?: boolean };

function readService(formData: FormData) {
  const raw = Object.fromEntries(
    ["name", "slug", "description", "url", "icon", "status", "audience", "sortOrder"].map((k) => [k, String(formData.get(k) ?? "")]),
  );
  return {
    raw: { ...raw, showOnSplash: formData.get("showOnSplash") === "on" ? "on" : "" },
    input: { ...raw, icon: raw.icon || null, showOnSplash: formData.get("showOnSplash") === "on" },
  };
}

function issuesToErrors(issues: { path: PropertyKey[]; message: string }[]) {
  const errors: Record<string, string> = {};
  for (const issue of issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return errors;
}

export async function saveService(serviceId: string | null, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const { raw, input } = readService(formData);
  const parsed = serviceInput.safeParse(input);
  if (!parsed.success) return { errors: issuesToErrors(parsed.error.issues), values: raw };
  let id = serviceId;
  try {
    if (id) await updateService(id, parsed.data);
    else id = (await createService(parsed.data)).id;
  } catch (e) {
    if (e instanceof ServiceError) return { errors: { slug: e.message }, values: raw };
    throw e;
  }
  revalidatePath("/admin/services");
  revalidatePath("/portal");
  if (!serviceId) redirect(`/admin/services/${id}?created=1`);
  return { saved: true, values: raw };
}

export type ClientState = { errors?: Record<string, string>; clientId?: string; clientSecret?: string | null; callbackUrls?: string };

export async function turnOnSignIn(serviceId: string, _prev: ClientState, formData: FormData): Promise<ClientState> {
  await requireAdmin();
  const callbackUrls = String(formData.get("callbackUrls") ?? "");
  const parsed = signInClientInput.safeParse({ callbackUrls });
  if (!parsed.success) return { errors: issuesToErrors(parsed.error.issues), callbackUrls };
  try {
    const result = await enableSignIn(serviceId, callbackUrls, await headers());
    revalidatePath(`/admin/services/${serviceId}`);
    return result;
  } catch (e) {
    if (e instanceof ServiceError) return { errors: { callbackUrls: e.message }, callbackUrls };
    throw e;
  }
}

export async function newSecret(serviceId: string, _prev: ClientState): Promise<ClientState> {
  await requireAdmin();
  try {
    return await rotateSignInSecret(serviceId, await headers());
  } catch (e) {
    if (e instanceof ServiceError) return { errors: { form: e.message } };
    throw e;
  }
}
