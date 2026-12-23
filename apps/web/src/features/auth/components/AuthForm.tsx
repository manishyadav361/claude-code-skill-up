"use client";

import { Button, Field } from "@tarry/ui";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { type FormEvent, type ReactElement, useState } from "react";
import { authClient } from "@/lib/auth-client";

type Mode = "sign-in" | "sign-up";

const copy = {
  "sign-in": { title: "Welcome back", submit: "Sign in", other: "Create an account" },
  "sign-up": { title: "Create your account", submit: "Create account", other: "I have an account" },
} as const;

interface AuthFormProps {
  /** Where to go afterwards. */
  next?: string;
}

export function AuthForm({ next = "/account" }: AuthFormProps): ReactElement {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("sign-in");
  const [error, setError] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const isSignUp = mode === "sign-up";

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email"));
    const password = String(form.get("password"));
    setError(null);
    setIsPending(true);
    try {
      const result = isSignUp
        ? await authClient.signUp.email({ name: String(form.get("name")), email, password })
        : await authClient.signIn.email({ email, password });
      if (result.error) {
        setError(result.error.message ?? "Check your details and try again.");
        return;
      }
      // Links preload pages. Any saved while signed out would send this person back to sign-in.
      router.refresh();
      router.push(next as Route);
    } catch {
      setError("We couldn't reach the server. Try again.");
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      <h1 className="heading-lg">{copy[mode].title}</h1>
      {isSignUp && <Field label="Name" name="name" autoComplete="name" required />}
      <Field label="Email" name="email" type="email" autoComplete="email" required />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={isSignUp ? "new-password" : "current-password"}
        hint={isSignUp ? "At least 10 characters" : undefined}
        minLength={isSignUp ? 10 : undefined}
        required
      />
      {error && (
        <p className="label text-danger-text" role="alert">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isPending}>
          {copy[mode].submit}
        </Button>
        <Button variant="quiet" onClick={() => setMode(isSignUp ? "sign-in" : "sign-up")}>
          {copy[mode].other}
        </Button>
      </div>
    </form>
  );
}
