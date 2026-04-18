import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Magic link sign-in has been removed." },
    { status: 410 }
  );
}
