# Co-op portal

The co-op's primary site: a public splash page, member sign-in, and the
member portal that lists every co-op service. It is also the co-op's
**identity provider**: each service (the tool library first) runs as its own
app on a subdomain and signs members in through the portal with OpenID Connect.

```
example.coop            this portal: splash, sign-in, member portal, admin
tools.example.coop      tool library (its own repo), signs in via the portal
<next>.example.coop     each new service, added from Admin › Services
```

## What's here

- **Splash page** (`/`): what the co-op is, the services that are live or coming soon, sign in and ask to join.
- **Sign-in** (`/sign-in`): emailed one-time links, no passwords. Only members get a link; everyone sees the same "check your email" page.
- **Ask to join** (`/join`): requests go to Admin › Members to approve or decline. Approved people are emailed how to sign in.
- **Member portal** (`/portal`): a tile per service the member can see. Live services open; coming-soon and paused ones are shown but closed.
- **Admin › Services**: add a service (name, subdomain address, icon, status, who can open it), then turn on portal sign-in to get its client ID and secret.
- **Admin › Members**: add members, approve requests, make or remove admins, suspend or restore. Suspending ends the member's portal sessions and blocks sign-in to every service.

### Service status

| Status | Members see it | Members can open it | Admins can open it |
| --- | --- | --- | --- |
| Draft | No | No | Yes |
| Coming soon | Yes, marked | No | Yes (to test) |
| Live | Yes | Yes | Yes |
| Paused | Yes, marked | No | Yes |

"Admins only" services are never shown to members. The rule lives in
`src/server/access.ts` and is enforced in two places: the portal tiles and the
sign-in endpoint (a member sent to a service they can't open lands back on the
portal with a notice).

## Connecting a service

1. Admin › Services › Add a service. Use the subdomain address, e.g. `https://tools.example.coop`.
2. On the service's page, enter its callback address and choose **Turn on portal sign-in**. Copy the client secret: it is shown once.
3. Configure the service as an OpenID Connect client:
   - Issuer: `<PORTAL_URL>/api/auth` (discovery at `<PORTAL_URL>/api/auth/.well-known/openid-configuration`)
   - Client ID and secret from step 2, `client_secret_basic`, authorization code flow with PKCE
   - Scopes: `openid profile email` (add `offline_access` for refresh tokens)
   - The ID token carries `email`, `email_verified`, `name` and `coop_role` (`member` or `admin`).
4. Set the status to Live when it's ready for members.

Services are registered as first-party, so members aren't asked to approve
access each time.

## Stack

Next.js 16 (App Router), [Better Auth](https://www.better-auth.com) with the
magic-link, admin, JWT and OAuth provider plugins, Drizzle ORM on PostgreSQL.
Same stack as the tool library.

## Local development

```bash
cd portal
cp .env.example .env            # then set BETTER_AUTH_SECRET (openssl rand -base64 32)
createdb coop_dev               # Postgres 16; .env.example uses user coop/coop
npm install
npm run db:migrate && npm run db:seed
npm run dev                     # http://localhost:3000
```

Sign in as `admin@example.com` (or `SEED_ADMIN_EMAIL`); the link appears at
http://localhost:3000/dev/mailbox. Services on this machine can use
`http://<name>.localhost:<port>` addresses while the portal itself runs on
`http://localhost`; anything else must be https.

### Tests

```bash
npm test            # Vitest against coop_test
npm run test:e2e    # Playwright: builds, starts on :3200, desktop + phone
```

The browser tests include a full OpenID Connect round trip: a stand-in service
on `garden.localhost:3299` sends a member to sign in, gets a code back, and
exchanges it for tokens.

## Settings

See `.env.example`. In production: `PORTAL_URL` (the primary domain, https),
`BETTER_AUTH_SECRET`, `DATABASE_URL`, `COOP_NAME`, `EMAIL_TRANSPORT=resend`
with `RESEND_API_KEY` and `EMAIL_FROM`. This repository is public: secrets go
in the host's environment settings only.

## Database

`src/db/auth-schema.ts` is generated from `src/auth.ts` by the Better Auth CLI
(command in the file header); `src/db/app-schema.ts` holds the portal's own
tables. After changing either, run `npm run db:generate` and commit the new
SQL in `drizzle/`.
