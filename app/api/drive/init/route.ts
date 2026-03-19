import { NextResponse } from "next/server";
import { ensureDriveFolders } from "@/utils/google/drive";
import { requireModuleAccess } from "@/utils/auth/api-guard";

export const runtime = "nodejs";

export async function POST() {
  const guard = await requireModuleAccess("/document-management");
  if (!guard.ok) {
    return guard.response;
  }

  try {
    const folders = await ensureDriveFolders();
    return NextResponse.json({
      ok: true,
      rootFolderId: folders.root,
      rootFolderName: folders.rootName,
    });
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, error: error?.message || "Failed to initialize Drive folders." },
      { status: 500 }
    );
  }
}
