import { beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { emailLog, joinRequest, service, user } from "@/db/schema";
import { addMember, decideRequest, MemberError, requestToJoin } from "@/server/members";
import { createService, ServiceError, servicesFor, splashServices, updateService } from "@/server/services";

beforeEach(async () => {
  await db.delete(joinRequest);
  await db.delete(service);
  await db.delete(emailLog);
  await db.delete(user);
});

describe("membership", () => {
  it("adds a member with a normalized email and emails them how to sign in", async () => {
    const m = await addMember({ name: "Ana", email: "  Ana@Example.com " });
    expect(m.email).toBe("ana@example.com");
    expect(m.role).toBe("member");
    const mail = await db.select().from(emailLog).where(eq(emailLog.toEmail, "ana@example.com"));
    expect(mail[0]?.template).toBe("member.invited");
  });

  it("refuses a second member with the same email", async () => {
    await addMember({ name: "Ana", email: "ana@example.com" });
    await expect(addMember({ name: "Ana 2", email: "ANA@example.com" })).rejects.toThrow(MemberError);
  });

  it("records one pending request per address and ignores requests from members", async () => {
    await requestToJoin({ name: "Bo", email: "bo@example.com" });
    await requestToJoin({ name: "Bo", email: "bo@example.com" });
    await addMember({ name: "Cy", email: "cy@example.com" });
    await requestToJoin({ name: "Cy", email: "cy@example.com" });
    const rows = await db.select().from(joinRequest);
    expect(rows.map((r) => r.email)).toEqual(["bo@example.com"]);
  });

  it("approving a request makes them a member; a request can't be decided twice", async () => {
    const admin = await addMember({ name: "Admin", email: "admin@example.com" }, "admin");
    await requestToJoin({ name: "Bo", email: "bo@example.com" });
    const [req] = await db.select().from(joinRequest);
    await decideRequest(req!.id, "approved", admin.id);
    const [bo] = await db.select().from(user).where(eq(user.email, "bo@example.com"));
    expect(bo?.name).toBe("Bo");
    await expect(decideRequest(req!.id, "declined", admin.id)).rejects.toThrow(MemberError);
  });

  it("declining doesn't add a member", async () => {
    const admin = await addMember({ name: "Admin", email: "admin@example.com" }, "admin");
    await requestToJoin({ name: "Bo", email: "bo@example.com" });
    const [req] = await db.select().from(joinRequest);
    await decideRequest(req!.id, "declined", admin.id);
    expect(await db.select().from(user).where(eq(user.email, "bo@example.com"))).toHaveLength(0);
  });
});

describe("service directory", () => {
  const base = { name: "Tool Library", slug: "tools", url: "http://tools.localhost:3001", status: "live", audience: "members" } as const;

  it("requires a unique short name", async () => {
    await createService(base);
    await expect(createService({ ...base, name: "Other" })).rejects.toThrow(ServiceError);
  });

  it("only accepts https addresses, except on this machine while the portal runs locally", async () => {
    await expect(createService({ ...base, url: "http://tools.example.coop" })).rejects.toThrow();
    await expect(createService({ ...base, slug: "ok", url: "https://tools.example.coop" })).resolves.toBeTruthy();
  });

  it("lists services by audience and status", async () => {
    await createService(base);
    await createService({ ...base, slug: "mail", name: "Mail", status: "coming_soon" });
    await createService({ ...base, slug: "books", name: "Books", audience: "admins" });
    const draft = await createService({ ...base, slug: "draft", name: "Draft", status: "draft" });
    expect((await servicesFor("member")).map((s) => s.slug).sort()).toEqual(["mail", "tools"]);
    expect((await servicesFor("admin")).map((s) => s.slug).sort()).toEqual(["books", "draft", "mail", "tools"]);
    expect((await splashServices()).map((s) => s.slug).sort()).toEqual(["mail", "tools"]);
    await updateService(draft.id, { ...base, slug: "draft", name: "Draft", status: "live", showOnSplash: false });
    expect((await splashServices()).map((s) => s.slug)).not.toContain("draft");
  });
});
