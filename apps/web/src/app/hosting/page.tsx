import { redirect } from "next/navigation";

export default function HostingPage(): never {
  redirect("/hosting/reservations");
}
