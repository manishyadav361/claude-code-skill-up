import type { Metadata } from "next";
import { connection } from "next/server";
import { type ReactElement, Suspense } from "react";
import { NewHomeForm } from "@/features/hosting";
import { requireSignIn } from "@/features/hosting/server";
import { getPlaces } from "@/features/search/server";

export const metadata: Metadata = { title: "Add a home" };

async function NewHome(): Promise<ReactElement> {
  await connection();
  await requireSignIn("/hosting/homes/new");
  return <NewHomeForm places={await getPlaces()} />;
}

export default function NewHomePage(): ReactElement {
  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="space-y-2">
        <h1 className="heading-lg">Add a home</h1>
        <p className="text-text-secondary">
          This starts a draft only you can see. Nobody can book until you list it.
        </p>
      </div>
      <Suspense fallback={<div className="h-64" />}>
        <NewHome />
      </Suspense>
    </div>
  );
}
