import { beforeEach, describe, expect, it } from "vitest";
import { freshDb, seedAcceptedQuote } from "./helpers";
import { customerOwnsProject, staffCanAccessProject, toCustomerProject } from "@/lib/dal";
import type { CurrentUser } from "@/lib/auth/session";

const u = (over: Partial<CurrentUser>): CurrentUser => ({ id: "x", email: "someone@norq.test", name: null, role: "customer", isStaff: false, ...over });

beforeEach(() => {
  freshDb();
});

describe("authorization", () => {
  it("customers can only access their own projects", async () => {
    const { project } = await seedAcceptedQuote();
    expect(customerOwnsProject(u({ email: "customer@norq.test" }), project)).toBe(true);
    expect(customerOwnsProject(u({ email: "other@norq.test" }), project)).toBe(false);
  });

  it("team members only see assigned projects; managers see all", async () => {
    const { project } = await seedAcceptedQuote();
    expect(await staffCanAccessProject(u({ id: "tm", role: "team_member", isStaff: true }), project)).toBe(false);
    expect(await staffCanAccessProject(u({ id: "tm", role: "team_member", isStaff: true }), { ...project, assigned_to: "tm" })).toBe(true);
    expect(await staffCanAccessProject(u({ role: "project_manager", isStaff: true }), project)).toBe(true);
    expect(await staffCanAccessProject(u({ role: "customer" }), project)).toBe(false);
  });

  it("customer projection excludes staff-only fields", async () => {
    const { project } = await seedAcceptedQuote();
    expect("assigned_to" in toCustomerProject(project)).toBe(false);
  });
});
