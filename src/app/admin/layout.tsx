import type { Metadata } from "next";
import Link from "next/link";
import { requireStaff } from "@/lib/dal";
import { features } from "@/lib/env";
import { Wordmark } from "@/components/brand/logo";
import { AdminNav } from "@/components/admin/admin-nav";
import { SignOutButton } from "@/components/admin/account-menu";
import { Badge, DevLabel } from "@/components/ui/misc";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · NORQ Admin" }, robots: { index: false, follow: false } };

const ROLE: Record<string, string> = { admin: "Administrator", project_manager: "Project manager", team_member: "Team member" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-silver bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/admin" aria-label="NORQ admin home">
              <Wordmark className="text-[17px]" />
            </Link>
            <Badge tone="navy">Admin</Badge>
            {features.devAdapters && <DevLabel>Development mode</DevLabel>}
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-right text-sm sm:block">
              <span className="block font-medium text-navy">{user.name ?? user.email}</span>
              <span className="block text-xs text-slate-muted">{ROLE[user.role]}</span>
            </span>
            <SignOutButton />
          </div>
        </div>
      </header>
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:py-8">
        <aside className="lg:w-52 lg:shrink-0">
          <AdminNav />
        </aside>
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
