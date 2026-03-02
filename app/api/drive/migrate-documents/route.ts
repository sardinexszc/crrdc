import { NextResponse } from "next/server";
import { migrateDocumentsToYearCategoryFolders } from "@/utils/google/drive";

export const runtime = "nodejs";

export async function POST() {
  try {
    const result = await migrateDocumentsToYearCategoryFolders();
    return NextResponse.json({ ok: true, result });
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, error: error?.message || "Document migration failed." },
      { status: 500 }
    );
  }
}
