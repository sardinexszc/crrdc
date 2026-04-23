"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Signup is no longer available. All users authenticate via Google OAuth from the login page.
export default function SignupPageWrapper() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/loginaccesscrrdc2026");
  }, [router]);

  return null;
}
