import type { Metadata } from "next";
import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { requireMember } from "@/server/session";
import { answerConsent } from "./actions";

export const metadata: Metadata = { title: "Allow access" };

const SCOPE_TEXT: Record<string, string> = {
  openid: "Confirm that you're a co-op member",
  profile: "See your name",
  email: "See your email address",
  offline_access: "Keep you signed in",
};

/**
 * Co-op services skip this page (they're registered with skip_consent). It only
 * shows for a client registered without that, or one that asks with prompt=consent.
 */
export default async function ConsentPage({ searchParams }: PageProps<"/consent">) {
  const query = await searchParams;
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) for (const x of Array.isArray(v) ? v : v ? [v] : []) params.append(k, x);
  const oauthQuery = params.toString();
  await requireMember(`/consent?${oauthQuery}`);
  const valid = await verifyOAuthQueryParams(oauthQuery, process.env.BETTER_AUTH_SECRET!);
  const redirectHost = (() => {
    try {
      return new URL(params.get("redirect_uri") ?? "").host;
    } catch {
      return null;
    }
  })();
  const scopes = (params.get("scope") ?? "").split(" ").filter(Boolean);

  return (
    <main id="main" className="narrow">
      <div className="card">
        <h1>Allow access?</h1>
        {!valid || !redirectHost ? (
          <p className="notice error">This request has expired. Go back to the service and try again.</p>
        ) : (
          <>
            <p>
              <strong>{redirectHost}</strong> wants to:
            </p>
            <ul>
              {scopes.map((s) => (
                <li key={s}>{SCOPE_TEXT[s] ?? s}</li>
              ))}
            </ul>
            <form action={answerConsent} className="actions">
              <input type="hidden" name="oauth_query" value={oauthQuery} />
              <button className="button" type="submit" name="accept" value="yes">
                Allow
              </button>
              <button className="button secondary" type="submit" name="accept" value="no">
                Don&apos;t allow
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
