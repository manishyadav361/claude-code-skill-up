import { getMe } from "@tarry/api-client";
import { Notice } from "@tarry/ui";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutButton } from "@/features/auth";
import { getUserApi } from "@/lib/api";
import { SiteHeader } from "@/shared/components/SiteHeader";

export const metadata: Metadata = { title: "Your account" };

async function Profile() {
  const client = await getUserApi();
  if (!client) redirect("/sign-in");
  const { data } = await getMe({ client });
  if (!data) {
    return (
      <Notice tone="caution" icon="offline" title="We can't load your account right now">
        Try again in a few minutes.
      </Notice>
    );
  }
  return (
    <div className="space-y-4">
      <p>Signed in as {data.name}</p>
      <SignOutButton />
    </div>
  );
}

export default function AccountPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-7xl space-y-4 px-6 py-8">
        <h1 className="heading-lg">Your account</h1>
        <Suspense fallback={<p className="text-text-secondary">Loading your account…</p>}>
          <Profile />
        </Suspense>
      </main>
    </>
  );
}
