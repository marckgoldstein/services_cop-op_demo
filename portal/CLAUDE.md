# Working on the co-op portal

Read README.md first. This app is the co-op's identity provider: be conservative with anything in `src/auth.ts`, `src/server/oauth-return.ts` and `src/server/access.ts`.

- Next.js 16: read `node_modules/next/dist/docs/` before using an API you aren't sure of (`proxy.ts` replaced middleware; `params`/`searchParams`/`cookies()` are async; run `npx next typegen` for `PageProps`).
- Better Auth 1.7 + `@better-auth/oauth-provider`. Check option names in the installed `.d.mts` files, not from memory.
- After changing Better Auth plugins, regenerate `src/db/auth-schema.ts` (command in its header), then `npm run db:generate`.
- Who can open a service is decided only by `canOpenService`/`canSeeService` in `src/server/access.ts`.
- Never put secrets, member data or real addresses in the repo: it is public.
- Forms: real `<form>`, labels, server actions; errors name the fix. Copy: plain, specific, kind.
- Tests: Vitest for rules against the real test DB; Playwright for every user-facing flow (desktop and phone).
