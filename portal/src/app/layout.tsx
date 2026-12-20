import type { Metadata } from "next";
import Link from "next/link";
import { config } from "@/lib/config";
import { currentUser } from "@/server/session";
import { isAdmin } from "@/server/access";
import { signOutAction } from "@/app/actions";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: { default: config.coopName, template: `%s · ${config.coopName}` },
    description: "Community-owned services, run by and for the neighborhood.",
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <header className="topbar">
          <div className="wrap">
            <Link href={user ? "/portal" : "/"} className="brand">
              {config.coopName}
            </Link>
            <nav aria-label="Main">
              {user ? (
                <>
                  <Link href="/portal">Services</Link>
                  {isAdmin(user.role) && <Link href="/admin">Admin</Link>}
                  <form action={signOutAction}>
                    <button type="submit" className="link-button">
                      Sign out
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/join">Join</Link>
                  <Link href="/sign-in">Sign in</Link>
                </>
              )}
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
