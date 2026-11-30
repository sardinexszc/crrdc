import { redirect } from "next/navigation";

// The passcode gate was removed. Keep the route so old links and bookmarks
// still land on the sign-in page.
export default function AccessPage() {
  redirect("/loginaccesscrrdc2026");
}
