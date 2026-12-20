/**
 * Sending email.
 * - "dev" (default): nothing leaves the machine; the message is stored and shown at /dev/mailbox.
 * - "resend": sent through Resend's HTTP API.
 * Never put addresses or other members' contact details in the body beyond the recipient's own.
 */
import { and, count, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { emailLog } from "@/db/schema";

export type EmailTemplate = "auth.magic_link" | "member.invited" | "member.join_request_received";

type Message = { to: string; template: EmailTemplate; subject: string; text: string };

export function emailTransport(): "dev" | "resend" {
  return process.env.EMAIL_TRANSPORT === "resend" ? "resend" : "dev";
}

export async function sendEmail(message: Message) {
  const transport = emailTransport();
  if (transport === "resend") {
    const key = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM;
    if (!key || !from) throw new Error("EMAIL_TRANSPORT=resend needs RESEND_API_KEY and EMAIL_FROM");
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [message.to], subject: message.subject, text: message.text }),
    });
    if (!response.ok) throw new Error(`Resend refused the email (${response.status})`);
  }
  await db.insert(emailLog).values({
    toEmail: message.to,
    template: message.template,
    subject: message.subject,
    body: transport === "dev" ? message.text : null,
    transport,
  });
}

/** How many emails of one kind went to an address recently, for rate limits. */
export async function recentEmailCount(to: string, template: EmailTemplate, withinSeconds: number) {
  const since = new Date(Date.now() - withinSeconds * 1000);
  const [row] = await db
    .select({ n: count() })
    .from(emailLog)
    .where(and(eq(emailLog.toEmail, to), eq(emailLog.template, template), gt(emailLog.createdAt, since)));
  return row?.n ?? 0;
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}
