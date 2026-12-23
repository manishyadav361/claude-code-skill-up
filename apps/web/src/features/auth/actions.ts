"use server";

import type { Route } from "next";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { demoPassword, demoPeople, isDemoEnabled } from "@/lib/demo";
import { readEnv } from "@/lib/env";
import { safePath } from "@/lib/safe-path";

export async function signInAsDemo(form: FormData): Promise<void> {
  const env = readEnv();
  const person = demoPeople.find(({ id }) => id === form.get("person"));
  if (!isDemoEnabled(env) || !person) throw new Error("Demo sign-ins are off.");
  const { email } = person;
  await getAuth().api.signInEmail({ body: { email, password: demoPassword(env, email) } });
  redirect(safePath(form.get("next"), "/trips") as Route);
}
