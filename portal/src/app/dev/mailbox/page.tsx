import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { emailLog } from "@/db/schema";
import { emailTransport } from "@/server/email";

export const metadata: Metadata = { title: "Dev mailbox", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Local development only: emails the portal "sent" with the dev transport, newest first. */
export default async function DevMailboxPage({ searchParams }: PageProps<"/dev/mailbox">) {
  if (emailTransport() !== "dev" || (process.env.NODE_ENV === "production" && process.env.ENABLE_DEV_MAILBOX !== "1")) notFound();
  const { to } = await searchParams;
  const rows = await db
    .select()
    .from(emailLog)
    .where(typeof to === "string" ? eq(emailLog.toEmail, to.toLowerCase()) : undefined)
    .orderBy(desc(emailLog.createdAt))
    .limit(50);
  return (
    <main id="main" className="wrap">
      <h1>Dev mailbox</h1>
      <p className="hint">Emails stay on this machine in development. Filter with ?to=address.</p>
      {rows.map((m) => (
        <article key={m.id} className="card" style={{ marginBottom: "1rem" }} data-testid="mail">
          <p className="hint">
            To {m.toEmail} · {m.template} · {m.createdAt.toISOString()}
          </p>
          <h2 style={{ fontSize: "1.1rem" }}>{m.subject}</h2>
          <pre className="mail">{m.body}</pre>
        </article>
      ))}
    </main>
  );
}
