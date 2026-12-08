import { LogOut } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";

export function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOutAction} className={className}>
      <button type="submit" className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm text-slate-deep hover:bg-silver-soft">
        <LogOut className="size-4" aria-hidden /> Sign out
      </button>
    </form>
  );
}
