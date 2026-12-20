import type { Metadata } from "next";
import { config } from "@/lib/config";
import { JoinForm } from "./join-form";

export const metadata: Metadata = { title: "Ask to join" };

export default function JoinPage() {
  return (
    <main id="main" className="narrow">
      <div className="card">
        <h1>Ask to join</h1>
        <p>
          {config.coopName} is run by its members. Tell us who you are and a member of the team will be in touch. Once
          you&apos;re approved, you&apos;ll get an email explaining how to sign in.
        </p>
        <JoinForm />
      </div>
    </main>
  );
}
