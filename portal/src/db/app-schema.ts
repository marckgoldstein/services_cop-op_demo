/**
 * The portal's own tables. The sign-in tables (user, session, OAuth clients,
 * keys) are in auth-schema.ts, generated from the Better Auth config.
 */
import { index, integer, pgEnum, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

const id = () =>
  text()
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID());
const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow();

/**
 * Where a service is in its life:
 * - draft: only admins see it, nowhere public.
 * - coming_soon: members see a "coming soon" tile; only admins can open it (to test).
 * - live: open to its audience.
 * - paused: shown as paused; only admins can open it.
 */
export const serviceStatusEnum = pgEnum("service_status", ["draft", "coming_soon", "live", "paused"]);
/** Who can open a live service. */
export const serviceAudienceEnum = pgEnum("service_audience", ["members", "admins"]);

/** A co-op service, usually its own app on a subdomain (tools.example.coop). */
export const service = pgTable(
  "service",
  {
    id: id(),
    slug: text().notNull(), // short name, usually the subdomain: "tools"
    name: text().notNull(),
    description: text().notNull().default(""),
    url: text().notNull(), // where members go: https://tools.example.coop
    icon: text(), // a file in public/icons, e.g. "tool-library.png"
    status: serviceStatusEnum().notNull().default("draft"),
    audience: serviceAudienceEnum().notNull().default("members"),
    showOnSplash: integer().notNull().default(1), // 1: listed on the public splash page once live or coming soon
    sortOrder: integer().notNull().default(100),
    /** The service's sign-in client, when it signs members in through the portal. */
    oauthClientId: text(),
    createdAt: createdAt(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [uniqueIndex().on(t.slug), uniqueIndex().on(t.oauthClientId)],
);

export const joinRequestStatusEnum = pgEnum("join_request_status", ["pending", "approved", "declined"]);

/** Someone asking to become a member from the splash page. Admins approve or decline. */
export const joinRequest = pgTable(
  "join_request",
  {
    id: id(),
    name: text().notNull(),
    email: text().notNull(),
    note: text().notNull().default(""),
    status: joinRequestStatusEnum().notNull().default("pending"),
    decidedBy: text().references(() => user.id, { onDelete: "set null" }),
    decidedAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.status, t.createdAt), index().on(t.email)],
);

/** Every email the portal sends. In development this is also the mailbox (/dev/mailbox). */
export const emailLog = pgTable(
  "email_log",
  {
    id: id(),
    toEmail: text().notNull(),
    template: text().notNull(),
    subject: text().notNull(),
    // Only kept with the dev transport, so sign-in links never sit in a production database.
    body: text(),
    transport: text().notNull(),
    createdAt: createdAt(),
  },
  (t) => [index().on(t.toEmail, t.template, t.createdAt)],
);
