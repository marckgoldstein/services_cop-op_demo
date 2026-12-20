import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Check your email" };

export default async function CheckEmailPage({ searchParams }: PageProps<"/sign-in/check-email">) {
  const { email } = await searchParams;
  return (
    <main id="main" className="narrow">
      <div className="card">
        <h1>Check your email</h1>
        <p>
          If {typeof email === "string" ? <strong>{email}</strong> : "that address"} belongs to a member, a sign-in link
          is on its way. It works once and expires in 15 minutes.
        </p>
        <p className="hint">
          Nothing arrived? Check your spam folder, or <Link href="/sign-in">try again</Link>. If you&apos;re not a
          member yet, <Link href="/join">ask to join</Link>.
        </p>
      </div>
    </main>
  );
}
