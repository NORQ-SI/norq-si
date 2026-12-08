"use client";

import { useTransition } from "react";
import { setMemberActiveAction } from "@/app/actions/admin";

export function MemberToggle({ profileId, active }: { profileId: string; active: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(async () => void (await setMemberActiveAction(profileId, !active)))}
      className="text-sm text-blue hover:underline disabled:opacity-50"
    >
      {active ? "Deactivate" : "Reactivate"}
    </button>
  );
}
