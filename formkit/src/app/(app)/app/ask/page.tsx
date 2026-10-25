import { redirect } from "next/navigation";

/** Formkit AI floats over every screen now; the old page opens it, wide, on the dashboard. */
export default function AskPage() {
  redirect("/app?ai=open");
}
