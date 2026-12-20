import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Request sent" };

export default function JoinThanksPage() {
  return (
    <main id="main" className="narrow">
      <div className="card">
        <h1>Thanks, we&apos;ve got your request</h1>
        <p>A member of the team will review it. When you&apos;re approved, we&apos;ll email you how to sign in.</p>
        <Link href="/">Back to the home page</Link>
      </div>
    </main>
  );
}
