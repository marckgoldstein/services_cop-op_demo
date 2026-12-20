import { expect, type Page } from "@playwright/test";

export const ADMIN = { name: "Co-op Admin", email: "admin@example.com" };
export const MARIA = { name: "Maria Lopez", email: "maria@example.com" };
export const DEV = { name: "Dev Patel", email: "dev@example.com" };

/** The newest link in the newest email to this address (dev mailbox). */
export async function latestLink(page: Page, email: string, template?: string) {
  const res = await page.request.get(`/dev/mailbox?to=${encodeURIComponent(email)}`);
  const html = await res.text();
  const mails = [...html.matchAll(/<article[^>]*data-testid="mail"[^>]*>([\s\S]*?)<\/article>/g)].map((m) => m[1]!);
  const mail = template ? mails.find((m) => m.includes(template)) : mails[0];
  expect(mail, `an email to ${email}`).toBeTruthy();
  const link = mail!.match(/https?:\/\/[^\s<"]+/)?.[0];
  expect(link).toBeTruthy();
  return link!.replace(/&amp;/g, "&");
}

/** Asks for a sign-in link on the sign-in page currently shown, then follows it. */
export async function completeSignIn(page: Page, email: string) {
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  await page.goto(await latestLink(page, email, "auth.magic_link"));
}

export async function signIn(page: Page, email: string) {
  await page.goto("/sign-in");
  await completeSignIn(page, email);
  await expect(page).toHaveURL(/\/portal/);
}
