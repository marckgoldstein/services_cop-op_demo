import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Sign-in link didn't work" };

export default function SignInErrorPage() {
  return (
    <main id="main" className="narrow">
      <div className="card">
        <h1>That sign-in link didn&apos;t work</h1>
        <p>Links work once and expire after 15 minutes. Ask for a new one and use the newest email.</p>
        <Link className="button" href="/sign-in">
          Get a new link
        </Link>
      </div>
    </main>
  );
}
