import { NextResponse } from "next/server";
import { migrateDocumentsToYearCategoryFolders } from "@/utils/google/drive";
import { requireModuleAccess } from "@/utils/auth/api-guard";

export const runtime = "nodejs";

export async function POST() {
  const guard = await requireModuleAccess("/document-management");
  if (!guard.ok) {
    return guard.response;
  }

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
