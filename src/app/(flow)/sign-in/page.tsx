import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/workspace/sign-in-form";
import { getCurrentUser } from "@/lib/auth/session";
import { safeRedirect } from "@/lib/auth/magic-link";
import { features } from "@/lib/env";
import { BrandMark } from "@/components/brand/logo";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: true } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(safeRedirect(next, user.isStaff ? "/admin" : "/dashboard"));
  return (
    <div className="mx-auto w-full max-w-md px-5 py-16 sm:py-24">
      <div className="rounded-2xl border border-silver bg-white p-6 shadow-card sm:p-8">
        <div className="mb-7 flex flex-col items-center text-center">
          <BrandMark size={44} />
          <h1 className="mt-5 text-2xl font-semibold text-navy">Sign in to NORQ</h1>
          <p className="mt-2 text-[15px] text-slate-muted">Access your projects, proposals and deliverables.</p>
        </div>
        <SignInForm next={safeRedirect(next, "")} devOutbox={!features.email && features.devAdapters} />
      </div>
    </div>
  );
}
