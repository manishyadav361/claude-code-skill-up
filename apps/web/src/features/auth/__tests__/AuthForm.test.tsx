import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { beforeEach, expect, test, vi } from "vitest";
import { server } from "@/test/server";
import { AuthForm } from "../index.ts";

const push = vi.fn();
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));

beforeEach(() => {
  push.mockClear();
  refresh.mockClear();
});

async function submitSignIn(): Promise<void> {
  render(<AuthForm />);
  await userEvent.type(screen.getByLabelText("Email"), "asha@example.com");
  await userEvent.type(screen.getByLabelText("Password"), "a-long-password");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

test("opens the account after a successful sign-in", async () => {
  server.use(http.post("*/api/auth/sign-in/email", () => HttpResponse.json({ user: { id: "1" } })));
  await submitSignIn();
  await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/account"));
});

test("drops pages saved while signed out before moving on", async () => {
  server.use(http.post("*/api/auth/sign-in/email", () => HttpResponse.json({ user: { id: "1" } })));
  await submitSignIn();
  await vi.waitFor(() => expect(push).toHaveBeenCalled());
  expect(refresh).toHaveBeenCalledBefore(push);
});

test("explains a rejected sign-in", async () => {
  server.use(
    http.post("*/api/auth/sign-in/email", () =>
      HttpResponse.json({ message: "Invalid email or password" }, { status: 401 }),
    ),
  );
  await submitSignIn();
  expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  expect(push).not.toHaveBeenCalled();
});

test("asks for a name only when creating an account", async () => {
  render(<AuthForm />);
  expect(screen.queryByLabelText("Name")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Create an account" }));
  expect(screen.getByLabelText("Name")).toBeRequired();
});
