import { db, inList } from "@/lib/db";
import { can, requireStaff } from "@/lib/dal";
import { formatDate } from "@/lib/utils";
import { addTeamMemberAction } from "@/app/actions/admin";
import { ActionForm } from "@/components/admin/action-form";
import { MemberToggle } from "@/components/admin/member-toggle";
import { Badge, Card, PageHeader } from "@/components/ui/misc";
import { Field, Input, Select } from "@/components/ui/field";

export const metadata = { title: "Team" };

const ROLE = { admin: "Administrator", project_manager: "Project manager", team_member: "Team member" } as const;

export default async function Team() {
  const user = await requireStaff();
  const members = await db().findMany("team_memberships", {}, { orderBy: "created_at", ascending: true });
  const profiles = members.length ? await db().findMany("profiles", { id: inList(members.map((m) => m.profile_id)) }) : [];
  const admin = can.manageTeam(user);
  return (
    <div className="space-y-6">
      <PageHeader title="Team" description="Administrators manage everything. Project managers handle quotes and assignments. Team members see only projects assigned to them." />
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="border-b border-silver bg-cloud text-xs text-slate-muted">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Member</th>
              <th scope="col" className="px-4 py-3 font-medium">Role</th>
              <th scope="col" className="px-4 py-3 font-medium">Since</th>
              {admin && <th scope="col" className="px-4 py-3 font-medium"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {members.map((m) => {
              const p = profiles.find((x) => x.id === m.profile_id);
              return (
                <tr key={m.id} className="border-b border-silver-soft last:border-0">
                  <td className="px-4 py-3">
                    <span className="block text-navy">{p?.full_name ?? p?.email}</span>
                    <span className="block text-xs text-slate-muted">{p?.email}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={m.active ? "blue" : "neutral"}>{ROLE[m.role]}{m.active ? "" : " · inactive"}</Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-muted">{formatDate(m.created_at)}</td>
                  {admin && <td className="px-4 py-3 text-right">{m.profile_id !== user.id && <MemberToggle profileId={m.profile_id} active={m.active} />}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      {admin && (
        <Card className="p-5">
          <h2 className="mb-4 font-semibold text-navy">Add or update a team member</h2>
          <ActionForm action={addTeamMemberAction} submitLabel="Save member" resetOnSuccess>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field id="t-email" label="Email">
                <Input id="t-email" name="email" type="email" required />
              </Field>
              <Field id="t-name" label="Name" optional>
                <Input id="t-name" name="name" />
              </Field>
              <Field id="t-role" label="Role">
                <Select id="t-role" name="role" defaultValue="team_member">
                  <option value="team_member">Team member</option>
                  <option value="project_manager">Project manager</option>
                  <option value="admin">Administrator</option>
                </Select>
              </Field>
            </div>
            <p className="text-xs text-slate-muted">They sign in with a magic link sent to this email.</p>
          </ActionForm>
        </Card>
      )}
    </div>
  );
}
