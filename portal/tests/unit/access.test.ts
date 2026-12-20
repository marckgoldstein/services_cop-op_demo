import { describe, expect, it } from "vitest";
import { canOpenService, canSeeService } from "@/server/access";
import { safeNextPath } from "@/server/oauth-return";

describe("who can open a service", () => {
  const live = { status: "live", audience: "members" } as const;
  it("opens live member services to members", () => expect(canOpenService(live, "member")).toBe(true));
  it("keeps members out of services that aren't live", () => {
    for (const status of ["draft", "coming_soon", "paused"] as const) expect(canOpenService({ ...live, status }, "member")).toBe(false);
  });
  it("keeps members out of admin-only services", () => expect(canOpenService({ ...live, audience: "admins" }, "member")).toBe(false));
  it("lets admins open anything, so they can test before launch", () => {
    expect(canOpenService({ status: "draft", audience: "admins" }, "admin")).toBe(true);
  });
  it("hides drafts and admin-only services from members' tiles but shows coming soon", () => {
    expect(canSeeService({ status: "draft", audience: "members" }, "member")).toBe(false);
    expect(canSeeService({ status: "live", audience: "admins" }, "member")).toBe(false);
    expect(canSeeService({ status: "coming_soon", audience: "members" }, "member")).toBe(true);
  });
});

describe("where sign-in returns to", () => {
  it("keeps same-site paths", () => expect(safeNextPath("/admin/services?x=1")).toBe("/admin/services?x=1"));
  it.each(["https://evil.example/", "//evil.example/", "/\\evil.example", "javascript:alert(1)", 42, undefined])(
    "refuses %s",
    (next) => expect(safeNextPath(next)).toBe("/portal"),
  );
});
