import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Employee invitation flow has been removed." },
    { status: 410 }
  );
}
