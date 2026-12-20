import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { service } from "@/db/schema";
import { config } from "@/lib/config";
import { authorizeReturnPath, hasOAuthRequest, safeNextPath } from "@/server/oauth-return";
import { requestSignInLink } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const query = await searchParams;
  const fromService = hasOAuthRequest(query);
  const authorizePath = await authorizeReturnPath(query);
  const callback = authorizePath ?? safeNextPath(query.next);
  const [svc] =
    fromService && typeof query.client_id === "string"
      ? await db.select({ name: service.name }).from(service).where(eq(service.oauthClientId, query.client_id))
      : [];

  return (
    <main id="main" className="narrow">
      <div className="card">
        <h1>Sign in</h1>
        {fromService && !authorizePath ? (
          <p className="notice error">
            This sign-in request has expired. Go back to the service and choose sign in again.
          </p>
        ) : (
          <p>
            {svc ? (
              <>
                <strong>{svc.name}</strong> uses your {config.coopName} membership.{" "}
              </>
            ) : null}
            Enter the email address you use with the co-op and we&apos;ll send you a sign-in link.
          </p>
        )}
        {query.error === "email" && <p className="notice error">Enter an email address like name@example.com.</p>}
        <form action={requestSignInLink} className="form">
          <input type="hidden" name="callback" value={callback} />
          <div className="field">
            <label htmlFor="email">Email address</label>
            <input id="email" name="email" type="email" autoComplete="email" required autoFocus />
          </div>
          <div className="actions">
            <button type="submit" className="button">
              Email me a sign-in link
            </button>
          </div>
        </form>
        <p className="hint" style={{ marginTop: "1.5rem" }}>
          Not a member yet? <Link href="/join">Ask to join</Link>.
        </p>
      </div>
    </main>
  );
}
