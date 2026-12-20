import { expect, test } from "@playwright/test";
import { ADMIN, DEV, latestLink, MARIA, signIn } from "./helpers";

test.describe.configure({ mode: "serial" });

test("splash page introduces the co-op and lists coming-soon services", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Neighborhood Services Co-Op" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Member sign in" })).toBeVisible();
  const tools = page.getByRole("listitem").filter({ hasText: "Tool Library" });
  await expect(tools.getByText("Coming soon")).toBeVisible();
});

test("a member signs in with an emailed link and sees their services", async ({ page }) => {
  await signIn(page, MARIA.email);
  await expect(page.getByRole("heading", { name: "Hi, Maria" })).toBeVisible();
  await expect(page.getByText("Tool Library")).toBeVisible();
  // Members can't open a coming-soon service, and don't see Admin.
  await expect(page.getByRole("link", { name: /Tool Library/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Admin" })).toHaveCount(0);
  await page.goto("/admin/services");
  await expect(page).toHaveURL(/\/portal$/);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("someone who isn't a member sees the same page and gets no email", async ({ page }) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email address").fill("stranger@example.com");
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  const mailbox = await (await page.request.get("/dev/mailbox?to=stranger@example.com")).text();
  expect(mailbox).not.toContain('data-testid="mail"');
});

test("a request to join is approved by an admin and the new member can sign in", async ({ page, browser }, info) => {
  // Each browser project runs against the same database, so each asks with its own address.
  const sam = { name: `Sam Rivera ${info.project.name}`, email: `sam-${info.project.name}@example.com` };
  await page.goto("/join");
  await page.getByLabel("Your name").fill(sam.name);
  await page.getByLabel("Email address").fill(sam.email);
  await page.getByLabel(/Anything you'd like us to know/).fill("I live on 29th St.");
  await page.getByRole("button", { name: "Send my request" }).click();
  await expect(page.getByRole("heading", { name: /we've got your request/ })).toBeVisible();

  const admin = await browser.newPage();
  await signIn(admin, ADMIN.email);
  await admin.goto("/admin/members");
  await admin.getByRole("button", { name: `Approve ${sam.name}` }).click();
  await expect(admin.getByText(sam.email)).toBeVisible();
  await expect(admin.getByRole("button", { name: `Approve ${sam.name}` })).toHaveCount(0);

  expect(await latestLink(page, sam.email, "member.invited")).toContain("/sign-in");
  await signIn(page, sam.email);
  await expect(page.getByRole("heading", { name: "Hi, Sam" })).toBeVisible();
});

test("a suspended member can't sign in", async ({ page, browser }) => {
  const admin = await browser.newPage();
  await signIn(admin, ADMIN.email);
  await admin.goto("/admin/members");
  await admin.getByRole("button", { name: `Suspend ${DEV.name}` }).click();
  await expect(admin.getByRole("button", { name: `Restore ${DEV.name}` })).toBeVisible();

  await page.goto("/sign-in");
  await page.getByLabel("Email address").fill(DEV.email);
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
  const mailbox = await (await page.request.get(`/dev/mailbox?to=${DEV.email}`)).text();
  expect(mailbox).not.toContain("auth.magic_link");

  await admin.getByRole("button", { name: `Restore ${DEV.name}` }).click();
  await expect(admin.getByRole("button", { name: `Suspend ${DEV.name}` })).toBeVisible();
});

test("the sign-in page refuses to send people to another site", async ({ page }) => {
  await page.goto("/sign-in?next=https://evil.example/");
  await expect(page.locator('input[name="callback"]')).toHaveValue("/portal");
  await page.goto("/sign-in?next=//evil.example/");
  await expect(page.locator('input[name="callback"]')).toHaveValue("/portal");
});

