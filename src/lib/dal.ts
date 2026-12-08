import "server-only";
import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser, type CurrentUser } from "@/lib/auth/session";
import type { Project, StaffRole } from "@/lib/db/types";

/**
 * Data Access Layer: every authorization decision lives here.
 * Pages and actions must go through these helpers, never query projects directly
 * on behalf of a user without a check.
 */

export async function requireUser(next = "/dashboard"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireStaff(roles?: StaffRole[]): Promise<CurrentUser> {
  const user = await requireUser("/admin");
  if (!user.isStaff) notFound(); // do not reveal that admin routes exist
  if (roles && !roles.includes(user.role as StaffRole)) redirect("/admin?denied=1");
  return user;
}

export const can = {
  manageTeam: (u: CurrentUser) => u.role === "admin",
  editSettings: (u: CurrentUser) => u.role === "admin",
  manageQuotes: (u: CurrentUser) => u.role === "admin" || u.role === "project_manager",
  assign: (u: CurrentUser) => u.role === "admin" || u.role === "project_manager",
  viewRevenue: (u: CurrentUser) => u.role === "admin" || u.role === "project_manager",
};

/** Staff visibility: admins and PMs see everything; team members see assigned projects. */
export async function staffCanAccessProject(user: CurrentUser, project: Project) {
  if (!user.isStaff) return false;
  if (user.role === "admin" || user.role === "project_manager") return true;
  if (project.assigned_to === user.id) return true;
  return Boolean(await db().findOne("project_assignments", { project_id: project.id, profile_id: user.id }));
}

export function customerOwnsProject(user: CurrentUser, project: Project) {
  return project.customer_email === user.email.toLowerCase();
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const isUuid = (s: string) => UUID.test(s);

export async function getProjectForStaff(id: string) {
  const user = await requireStaff();
  if (!isUuid(id)) notFound();
  const project = await db().findOne("projects", { id });
  if (!project || !(await staffCanAccessProject(user, project))) notFound();
  return { user, project };
}

/** Customer-safe projection: excludes staff assignment and internal fields. */
export type CustomerProject = Omit<Project, "assigned_to">;
export function toCustomerProject(p: Project): CustomerProject {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { assigned_to, ...rest } = p;
  return rest;
}

export async function getProjectForCustomer(id: string) {
  const user = await requireUser(`/dashboard/projects/${id}`);
  if (!isUuid(id)) notFound();
  const project = await db().findOne("projects", { id });
  // Same 404 for "missing" and "not yours": no existence oracle.
  if (!project || !customerOwnsProject(user, project)) notFound();
  return { user, project: toCustomerProject(project) };
}

export async function listProjectsForStaff(user: CurrentUser) {
  const all = await db().findMany("projects", {}, { orderBy: "created_at" });
  if (user.role === "admin" || user.role === "project_manager") return all;
  const assignments = await db().findMany("project_assignments", { profile_id: user.id });
  const ids = new Set(assignments.map((a) => a.project_id));
  return all.filter((p) => p.assigned_to === user.id || ids.has(p.id));
}
