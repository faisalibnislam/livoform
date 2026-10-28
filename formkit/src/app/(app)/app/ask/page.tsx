import { redirect } from "next/navigation";

/** Livoform AI floats over every screen now; the old page opens it, wide, on the dashboard. */
export default function AskPage() {
  redirect("/app?ai=open");
}
