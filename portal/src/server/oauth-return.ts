/**
 * When a service sends a member to sign in, the provider passes its signed
 * authorization request to /sign-in. A sign-in link is clicked later, possibly
 * in another tab, so instead of keeping state we send the member back to the
 * authorize endpoint with the original request once they've signed in.
 */
import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { config } from "@/lib/config";

const AUTHORIZE_PARAMS = [
  "response_type",
  "client_id",
  "redirect_uri",
  "scope",
  "state",
  "nonce",
  "code_challenge",
  "code_challenge_method",
  "claims",
  "resource",
  "ui_locales",
  "login_hint",
];

type Query = Record<string, string | string[] | undefined>;

export function hasOAuthRequest(query: Query) {
  return typeof query.client_id === "string" && typeof query.sig === "string";
}

/** The authorize URL to come back to, or null if the request isn't a valid signed one. */
export async function authorizeReturnPath(query: Query) {
  if (!hasOAuthRequest(query)) return null;
  const signed = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) continue;
    for (const v of Array.isArray(value) ? value : [value]) signed.append(key, v);
  }
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || !(await verifyOAuthQueryParams(signed.toString(), secret))) return null;
  const params = new URLSearchParams();
  for (const name of AUTHORIZE_PARAMS) for (const v of signed.getAll(name)) params.append(name, v);
  return `/api/auth/oauth2/authorize?${params}`;
}

/** Only same-site paths, never another site. */
export function safeNextPath(next: unknown, fallback = "/portal") {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  try {
    const url = new URL(next, config.portalUrl);
    return url.origin === new URL(config.portalUrl).origin ? `${url.pathname}${url.search}` : fallback;
  } catch {
    return fallback;
  }
}
