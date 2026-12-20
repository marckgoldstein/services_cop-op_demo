import { createHash, randomBytes } from "node:crypto";
import { createServer, type Server } from "node:http";
import { expect, test, type Page } from "@playwright/test";
import { ADMIN, completeSignIn, MARIA, signIn } from "./helpers";

test.describe.configure({ mode: "serial" });

// A stand-in for a co-op service (like the tool library) on its own subdomain.
const SERVICE_URL = "http://garden.localhost:3299";
const CALLBACK = `${SERVICE_URL}/api/auth/callback/coop`;
let clientId = "";
let clientSecret = "";
let serviceName = "";

async function addService(page: Page, values: { name: string; slug: string; url: string; status: string; adminsOnly?: boolean }) {
  await page.goto("/admin/services/new");
  await page.getByLabel("Name", { exact: true }).fill(values.name);
  await page.getByLabel("Short name").fill(values.slug);
  await page.getByLabel("Web address").fill(values.url);
  await page.getByLabel("Short description").fill(`${values.name} for neighbors.`);
  await page.getByRole("radio", { name: new RegExp(`^${values.status}`) }).check();
  if (values.adminsOnly) await page.getByRole("radio", { name: /Admins only/ }).check();
  await page.getByRole("button", { name: "Add service" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Service added" })).toBeVisible();
}

async function turnOnSignIn(page: Page, callback: string) {
  await page.getByLabel("Callback address").fill(callback);
  await page.getByRole("button", { name: "Turn on portal sign-in" }).click();
  await expect(page.getByRole("heading", { name: "Portal sign-in is on" })).toBeVisible();
  const facts = page.locator("dl.facts");
  return {
    clientId: (await facts.locator("dt:has-text('Client ID') + dd").innerText()).trim(),
    clientSecret: (await facts.locator("dt:has-text('Client secret') + dd").innerText()).trim(),
  };
}

function pkce() {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  return { verifier, challenge };
}

function authorizeUrl(id: string, challenge: string, state: string) {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: id,
    redirect_uri: CALLBACK,
    scope: "openid profile email",
    state,
    nonce: "n-" + state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });
  return `/api/auth/oauth2/authorize?${params}`;
}

/**
 * The stand-in service: a tiny web server on port 3299 that records the
 * callback it receives. Chromium sends *.localhost to this machine.
 */
let lastCallback: URL | null = null;
let server: Server;
test.beforeAll(async () => {
  server = createServer((req, res) => {
    lastCallback = new URL(req.url ?? "/", `http://${req.headers.host}`);
    res.writeHead(200, { "Content-Type": "text/html" }).end("<h1>Back at the service</h1>");
  });
  await new Promise<void>((r) => server.listen(3299, "127.0.0.1", r));
});
test.afterAll(() => new Promise<void>((r) => server.close(() => r())));

async function callbackReceived(page: Page) {
  await expect(page.getByRole("heading", { name: "Back at the service" })).toBeVisible();
  return lastCallback!;
}

test("an admin adds a service, and members see it on their portal once it's live", async ({ page, browser }, info) => {
  await signIn(page, ADMIN.email);
  // Each browser project shares the database, so each adds its own service.
  serviceName = `Seed Library ${info.project.name}`;
  await addService(page, { name: serviceName, slug: `garden-${info.project.name}`, url: SERVICE_URL, status: "Live" });
  ({ clientId, clientSecret } = await turnOnSignIn(page, CALLBACK));
  expect(clientId).not.toBe("");
  expect(clientSecret.length).toBeGreaterThan(20);
  await expect(page.getByText(/won't be shown again/)).toBeVisible();

  const member = await browser.newPage();
  await signIn(member, MARIA.email);
  await expect(member.getByRole("link", { name: new RegExp(serviceName) })).toHaveAttribute("href", SERVICE_URL);
  await member.goto("/");
  await expect(member).toHaveURL(/\/portal$/); // signed-in members skip the splash page
});

test("a service signs a member in through the portal (OpenID Connect)", async ({ page, request }) => {
  const { verifier, challenge } = pkce();
  await page.goto(authorizeUrl(clientId, challenge, "s1"));
  // Not signed in yet: the portal asks for their email first, naming the service.
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByText(`${serviceName} uses your Neighborhood Services Co-Op membership`)).toBeVisible();
  await completeSignIn(page, MARIA.email);

  const back = await callbackReceived(page);
  expect(back.origin + back.pathname).toBe(CALLBACK);
  expect(back.searchParams.get("state")).toBe("s1");
  const code = back.searchParams.get("code")!;
  expect(code).toBeTruthy();

  const discovery = await (await request.get("/api/auth/.well-known/openid-configuration")).json();
  const tokenRes = await request.post(discovery.token_endpoint, {
    headers: { Authorization: "Basic " + Buffer.from(`${clientId}:${clientSecret}`).toString("base64") },
    form: { grant_type: "authorization_code", code, redirect_uri: CALLBACK, code_verifier: verifier },
  });
  expect(tokenRes.status(), await tokenRes.text()).toBe(200);
  const tokens = await tokenRes.json();
  const claims = JSON.parse(Buffer.from(tokens.id_token.split(".")[1], "base64url").toString());
  expect(claims).toMatchObject({ iss: discovery.issuer, aud: clientId, email: MARIA.email, name: MARIA.name, nonce: "n-s1", coop_role: "member" });

  const info = await request.get(discovery.userinfo_endpoint, { headers: { Authorization: `Bearer ${tokens.access_token}` } });
  expect(await info.json()).toMatchObject({ email: MARIA.email, coop_role: "member" });

  // Already signed in to the portal: the next sign-in goes straight back to the service.
  await page.goto(authorizeUrl(clientId, pkce().challenge, "s2"));
  expect((await callbackReceived(page)).searchParams.get("state")).toBe("s2");
});

test("members are sent back to the portal from a service they can't open", async ({ page, browser }, info) => {
  const slug = `books-${info.project.name}`;
  const admin = await browser.newPage();
  await signIn(admin, ADMIN.email);
  await addService(admin, { name: "Bookkeeping", slug, url: "http://books.localhost:3299", status: "Live", adminsOnly: true });
  const { clientId: booksId } = await turnOnSignIn(admin, "http://books.localhost:3299/callback");

  await signIn(page, MARIA.email);
  await expect(page.getByText("Bookkeeping")).toHaveCount(0); // admins-only services aren't listed for members
  const params = new URLSearchParams({
    response_type: "code",
    client_id: booksId,
    redirect_uri: "http://books.localhost:3299/callback",
    scope: "openid email",
    code_challenge: pkce().challenge,
    code_challenge_method: "S256",
  });
  await page.goto(`/api/auth/oauth2/authorize?${params}`);
  await expect(page).toHaveURL(new RegExp(`/portal\\?unavailable=${slug}`));
  await expect(page.getByRole("status")).toContainText("isn't open to members yet");
});

test("an unregistered callback address is refused", async ({ page }) => {
  await signIn(page, MARIA.email);
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: "https://evil.example/callback",
    scope: "openid",
    code_challenge: pkce().challenge,
    code_challenge_method: "S256",
  });
  const res = await page.request.get(`/api/auth/oauth2/authorize?${params}`, { maxRedirects: 0 });
  expect(res.headers()["location"] ?? "").not.toContain("evil.example");
});
