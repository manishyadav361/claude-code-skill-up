"use client";

import { Button } from "@tarry/ui";
import { type ReactElement, useActionState } from "react";
import { reserve } from "../actions.ts";

interface ReserveFormProps {
  homeId: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  booksInstantly: boolean;
}

export function ReserveForm({
  homeId,
  checkIn,
  checkOut,
  guests,
  booksInstantly,
}: ReserveFormProps): ReactElement {
  const [state, submit, isPending] = useActionState(reserve, {});
  return (
    <form action={submit} className="space-y-3">
      <input type="hidden" name="home_id" value={homeId} />
      <input type="hidden" name="check_in" value={checkIn} />
      <input type="hidden" name="check_out" value={checkOut} />
      <input type="hidden" name="guests" value={guests} />
      <Button wide type="submit" disabled={isPending}>
        {booksInstantly ? "Reserve" : "Request to book"}
      </Button>
      {state.problem ? (
        <p className="label text-danger-text" role="alert">
          {state.problem}
        </p>
      ) : (
        <p className="caption text-center text-text-secondary">You won't be charged yet</p>
      )}
    </form>
  );
}
