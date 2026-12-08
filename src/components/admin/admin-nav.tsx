"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CreditCard, FileText, FolderKanban, LayoutDashboard, Settings, Users, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban },
  { href: "/admin/customers", label: "Customers", icon: UsersRound },
  { href: "/admin/quotes", label: "Quotes", icon: FileText },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/team", label: "Team", icon: Users },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav aria-label="Administration" className="-mx-1 flex gap-1 overflow-x-auto px-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
      {items.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? path === href : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-2.5 rounded-md px-3 text-sm transition-colors",
              active ? "bg-white font-medium text-navy shadow-card ring-1 ring-silver" : "text-slate-deep hover:bg-silver-soft",
            )}
          >
            <Icon className={cn("size-4", active ? "text-blue" : "text-slate-muted")} aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
