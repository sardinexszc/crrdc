import { redirect } from "next/navigation";

// Signup is no longer available: staff sign in from the login page.
export default function SignupPage() {
  redirect("/loginaccesscrrdc2026");
}
