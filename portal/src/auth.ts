/**
 * The co-op's identity provider.
 *
 * - Members sign in to the portal with an emailed link (no passwords).
 *   Membership is by invitation or approved request: a link is only sent to an
 *   existing member who isn't suspended, and everyone sees the same "check your
 *   email" page, so the form can't be used to find out who is a member.
 * - The portal is an OpenID Connect provider. Each co-op service (the tool
 *   library on tools.<domain>, and whatever comes next) is registered as a
 *   client from Admin › Services and signs its members in through the portal.
 *   Discovery: <PORTAL_URL>/api/auth/.well-known/openid-configuration
 * - Roles: "member" and "admin" (admin plugin). Suspending a member bans them
 *   and ends their sessions, so they can't sign in to any service either.
 */
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { admin, jwt, magicLink } from "better-auth/plugins";
import { ac, roles } from "@/lib/permissions";
import { oauthProvider } from "@better-auth/oauth-provider";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { config, isLocalHost } from "@/lib/config";
import { normalizeEmail, recentEmailCount, sendEmail } from "@/server/email";
import { canOpenService } from "@/server/access";

const LINK_MAX_AGE_SECONDS = 15 * 60;
/** At most this many sign-in links per address per 15 minutes. Browser tests raise it. */
const LINKS_PER_WINDOW = Number(process.env.AUTH_LINKS_PER_WINDOW) || 5;
/** Sign-in requests and link clicks per IP address per minute. Browser tests raise it (they all come from one address). */
const SIGN_IN_REQUESTS_PER_MINUTE = Number(process.env.AUTH_IP_REQUESTS_PER_MINUTE) || 10;

export const auth = betterAuth({
  appName: config.coopName,
  baseURL: config.portalUrl,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg", schema }),
  // The JWT plugin signs ID tokens for services; its own browser token route isn't needed.
  disabledPaths: ["/token"],
  session: {
    expiresIn: 30 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60,
  },
  user: {
    changeEmail: { enabled: false },
  },
  advanced: {
    database: { generateId: () => crypto.randomUUID() },
  },
  plugins: [
    magicLink({
      expiresIn: LINK_MAX_AGE_SECONDS,
      disableSignUp: true,
      storeToken: "hashed",
      rateLimit: { window: 60, max: SIGN_IN_REQUESTS_PER_MINUTE },
      async sendMagicLink({ email, url }) {
        const address = normalizeEmail(email);
        if ((await recentEmailCount(address, "auth.magic_link", LINK_MAX_AGE_SECONDS)) >= LINKS_PER_WINDOW) return;
        const [member] = await db.select().from(schema.user).where(eq(schema.user.email, address));
        if (!member || member.banned) return; // same page either way
        await sendEmail({
          to: address,
          template: "auth.magic_link",
          subject: `Your sign-in link for ${config.coopName}`,
          text: [
            "Use this link to sign in. It works once and expires in 15 minutes:",
            url,
            "If you didn't ask for this, you can ignore this email.",
          ].join("\n\n"),
        });
      },
    }),
    admin({ ac, roles, defaultRole: "member", adminRoles: ["admin"] }),
    jwt({ disableSettingJwtHeader: true }),
    oauthProvider({
      loginPage: "/sign-in",
      consentPage: "/consent",
      scopes: ["openid", "profile", "email", "offline_access"],
      grantTypes: ["authorization_code", "refresh_token"],
      requireOpenId: true,
      // Only admins register services, from Admin › Services (server-side).
      allowDynamicClientRegistration: false,
      clientPrivileges: ({ user }) => user?.role === "admin",
      // Plain-http callbacks only for services on this machine, while the portal itself runs locally.
      allowInsecureRedirectUri: (url) => config.isLocal && isLocalHost(url.hostname),
      // Profile and email go in the ID token too, so services that only read the ID token
      // (Auth.js's default for OpenID Connect) get them without a UserInfo call.
      customIdTokenClaims: ({ user, scopes }) => ({
        coop_role: user.role ?? "member",
        ...(scopes.includes("email") ? { email: user.email, email_verified: user.emailVerified } : {}),
        ...(scopes.includes("profile") ? { name: user.name } : {}),
      }),
      customUserInfoClaims: ({ user }) => ({ coop_role: user.role ?? "member" }),
    }),
    nextCookies(),
  ],
  hooks: {
    // A service a member can't open (admins only, not live yet, paused) sends them back to the portal.
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== "/oauth2/authorize") return;
      const clientId = typeof ctx.query?.client_id === "string" ? ctx.query.client_id : null;
      if (!clientId) return;
      const session = await getSessionFromCtx(ctx);
      if (!session) return; // not signed in yet: the provider sends them to the sign-in page first
      const [svc] = await db.select().from(schema.service).where(eq(schema.service.oauthClientId, clientId));
      if (!svc) return; // a client with no service record: nothing to gate
      if (!canOpenService(svc, session.user.role)) {
        throw ctx.redirect(`${config.portalUrl}/portal?unavailable=${encodeURIComponent(svc.slug)}`);
      }
    }),
  },
});

export type Session = typeof auth.$Infer.Session;
