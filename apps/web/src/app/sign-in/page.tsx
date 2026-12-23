import type { Metadata } from "next";
import { type ReactElement, Suspense } from "react";
import { AuthForm } from "@/features/auth";
import { DemoSignIn } from "@/features/auth/server";
import { isDemoEnabled } from "@/lib/demo";
import { readEnv } from "@/lib/env";
import { safePath } from "@/lib/safe-path";
import { SiteHeader } from "@/shared/components/SiteHeader";

interface SignInPageProps {
  searchParams: Promise<{ next?: string | string[] }>;
}

export const metadata: Metadata = { title: "Sign in" };

async function SignIn({ searchParams }: SignInPageProps): Promise<ReactElement> {
  const next = safePath((await searchParams).next, "/account");
  return (
    <>
      <AuthForm next={next} />
      {isDemoEnabled(readEnv()) && <DemoSignIn next={next === "/account" ? "/trips" : next} />}
    </>
  );
}

export default function SignInPage(props: SignInPageProps): ReactElement {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 py-12">
        <Suspense fallback={<div className="h-80" />}>
          <SignIn {...props} />
        </Suspense>
      </main>
    </>
  );
}
