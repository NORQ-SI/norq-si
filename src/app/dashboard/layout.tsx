import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/dal";
import { Wordmark } from "@/components/brand/logo";
import { SignOutButton } from "@/components/admin/account-menu";

export const metadata: Metadata = { title: { default: "Your projects", template: "%s · NORQ" }, robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-silver bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/dashboard" aria-label="Your NORQ projects">
            <Wordmark className="text-[17px]" />
          </Link>
          <nav aria-label="Account" className="flex items-center gap-1">
            {user.isStaff && (
              <Link href="/admin" className="inline-flex h-10 items-center rounded-md px-3 text-sm text-slate-deep hover:bg-silver-soft">
                Admin
              </Link>
            )}
            <Link href="/#start" className="hidden h-10 items-center rounded-md px-3 text-sm text-slate-deep hover:bg-silver-soft sm:inline-flex">
              New request
            </Link>
            <span className="hidden max-w-[200px] truncate px-2 text-sm text-slate-muted md:inline">{user.email}</span>
            <SignOutButton />
          </nav>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {children}
      </main>
    </div>
  );
}
