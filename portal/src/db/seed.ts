/**
 * Local data: an admin (SEED_ADMIN_EMAIL), two members, and the tool library as
 * a coming-soon service. Safe to run more than once.
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { db, pool } from "./index";
import { service, user } from "./schema";

const PEOPLE = [
  { name: "Co-op Admin", email: process.env.SEED_ADMIN_EMAIL || "admin@example.com", role: "admin" },
  { name: "Maria Lopez", email: "maria@example.com", role: "member" },
  { name: "Dev Patel", email: "dev@example.com", role: "member" },
] as const;

export async function seed() {
  for (const p of PEOPLE) {
    const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, p.email));
    if (!existing) await db.insert(user).values({ id: crypto.randomUUID(), ...p, emailVerified: true });
  }
  const [tools] = await db.select({ id: service.id }).from(service).where(eq(service.slug, "tools"));
  if (!tools) {
    await db.insert(service).values({
      slug: "tools",
      name: "Tool Library",
      description: "Borrow tools and gear from neighbors instead of buying them.",
      url: process.env.SEED_TOOLS_URL || "http://tools.localhost:3001",
      icon: "tool-library.png",
      status: "coming_soon",
      audience: "members",
      sortOrder: 10,
    });
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  seed()
    .then(() => console.log("Seeded."))
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
