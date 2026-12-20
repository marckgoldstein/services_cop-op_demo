import resetDatabase from "../support/global-setup";

/** Fresh, seeded test database before the browser tests run. */
export default async function globalSetup() {
  await resetDatabase();
  const { seed } = await import("../../src/db/seed");
  const { pool } = await import("../../src/db");
  await seed();
  await pool.end();
}
