/**
 * The service directory: each co-op service, where it lives, who can open it,
 * and (optionally) its sign-in client so members sign in to it through the portal.
 */
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { oauthClient, service } from "@/db/schema";
import { canSeeService } from "@/server/access";
import { config, isLocalHost } from "@/lib/config";

export const SERVICE_ICONS = [
  "tool-library.png",
  "mail.png",
  "recycle.png",
  "compost.png",
  "printer.png",
  "repair.png",
] as const;

const httpUrl = z
  .url({ protocol: /^https?$/, error: "Enter a full web address, starting with https://" })
  .refine((u) => u.startsWith("https://") || (config.isLocal && isLocalHost(new URL(u).hostname)), "Use an https:// address.");

const lines = (value: string) =>
  value
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

export const serviceInput = z.object({
  name: z.string().trim().min(1, "Enter the service's name.").max(60, "Use 60 characters or fewer."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/, "Use lowercase letters, numbers and dashes, like tools."),
  description: z.string().trim().max(280, "Use 280 characters or fewer.").default(""),
  url: httpUrl,
  icon: z.enum(SERVICE_ICONS).nullable().default(null),
  status: z.enum(["draft", "coming_soon", "live", "paused"]),
  audience: z.enum(["members", "admins"]),
  showOnSplash: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).default(100),
});
export type ServiceInput = z.input<typeof serviceInput>;

export const signInClientInput = z.object({
  callbackUrls: z
    .string()
    .transform(lines)
    .pipe(z.array(httpUrl).min(1, "Enter the service's sign-in callback address.").max(5)),
});

export class ServiceError extends Error {}

export type Service = typeof service.$inferSelect;

export async function listServices() {
  return db.select().from(service).orderBy(asc(service.sortOrder), asc(service.name));
}

/** Tiles for a member's portal. */
export async function servicesFor(role: string | null | undefined) {
  return (await listServices()).filter((s) => canSeeService(s, role));
}

/** What the public splash page lists: live and coming-soon services marked for the splash page. */
export async function splashServices() {
  return (await listServices()).filter(
    (s) => s.showOnSplash === 1 && s.audience === "members" && (s.status === "live" || s.status === "coming_soon"),
  );
}

export async function getService(id: string) {
  const [row] = await db.select().from(service).where(eq(service.id, id));
  return row ?? null;
}

function toRow(data: z.output<typeof serviceInput>) {
  return { ...data, showOnSplash: data.showOnSplash ? 1 : 0 };
}

export async function createService(input: ServiceInput) {
  const data = serviceInput.parse(input);
  const [existing] = await db.select({ id: service.id }).from(service).where(eq(service.slug, data.slug));
  if (existing) throw new ServiceError("Another service already uses that short name.");
  const [created] = await db.insert(service).values(toRow(data)).returning();
  return created!;
}

export async function updateService(id: string, input: ServiceInput) {
  const data = serviceInput.parse(input);
  const [clash] = await db.select({ id: service.id }).from(service).where(eq(service.slug, data.slug));
  if (clash && clash.id !== id) throw new ServiceError("Another service already uses that short name.");
  const [updated] = await db.update(service).set(toRow(data)).where(eq(service.id, id)).returning();
  if (!updated) throw new ServiceError("That service no longer exists.");
  return updated;
}

/**
 * Registers the service as a sign-in client of the portal (OpenID Connect).
 * Returns the client ID and secret; the secret is shown once and never stored in plain text.
 * Services are the co-op's own, so members aren't asked to consent each time.
 */
export async function enableSignIn(id: string, callbackUrls: string, headers: Headers) {
  const svc = await getService(id);
  if (!svc) throw new ServiceError("That service no longer exists.");
  if (svc.oauthClientId) throw new ServiceError("This service already signs in through the portal.");
  const { callbackUrls: redirectUris } = signInClientInput.parse({ callbackUrls });
  const client = await auth.api.adminCreateOAuthClient({
    headers,
    body: {
      client_name: svc.name,
      client_uri: svc.url,
      redirect_uris: redirectUris,
      post_logout_redirect_uris: [svc.url],
      token_endpoint_auth_method: "client_secret_basic",
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      scope: "openid profile email offline_access",
      skip_consent: true,
      enable_end_session: true,
      metadata: { serviceId: svc.id },
    },
  });
  await db.update(service).set({ oauthClientId: client.client_id }).where(eq(service.id, id));
  return { clientId: client.client_id, clientSecret: client.client_secret ?? null };
}

/** Issues a new client secret (the old one stops working). */
export async function rotateSignInSecret(id: string, headers: Headers) {
  const svc = await getService(id);
  if (!svc?.oauthClientId) throw new ServiceError("This service doesn't sign in through the portal yet.");
  const result = await auth.api.rotateClientSecret({ headers, body: { client_id: svc.oauthClientId } });
  return { clientId: svc.oauthClientId, clientSecret: result.client_secret ?? null };
}

/** The registered callback addresses, for the edit page. */
export async function signInClientDetails(clientId: string) {
  const [row] = await db
    .select({ clientId: oauthClient.clientId, redirectUris: oauthClient.redirectUris })
    .from(oauthClient)
    .where(eq(oauthClient.clientId, clientId));
  return row ?? null;
}
