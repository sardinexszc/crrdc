import { NextResponse } from "next/server";
import { ensureDocumentUploadFolder, ensureDriveFolders, uploadDriveFile } from "@/utils/google/drive";
import { requireModuleAccess } from "@/utils/auth/api-guard";

export const runtime = "nodejs";

const MAX_DOC_BYTES = 50 * 1024 * 1024;
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

const DOC_FIELDS = new Set(["pds", "cv", "study_leave", "workload", "document"]);
const AVATAR_FIELDS = new Set(["avatar"]);

const isPdf = (file: File) => file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
const isImage = (file: File) => file.type.startsWith("image/");

export async function POST(request: Request) {
  const guard = await requireModuleAccess("/document-management");
  if (!guard.ok) {
    return guard.response;
  }

  try {
    const formData = await request.formData();
    const field = String(formData.get("field") || "");
    const file = formData.get("file");
    const documentYear = String(formData.get("documentYear") || "").trim();
    const documentCategory = String(formData.get("documentCategory") || "").trim();

    if (!field || !(DOC_FIELDS.has(field) || AVATAR_FIELDS.has(field))) {
      return NextResponse.json({ ok: false, error: "Invalid upload field." }, { status: 400 });
    }

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ ok: false, error: "File is required." }, { status: 400 });
    }

    if (DOC_FIELDS.has(field)) {
      if (!isPdf(file)) {
        return NextResponse.json({ ok: false, error: "Only PDF files are allowed." }, { status: 400 });
      }
      if (file.size > MAX_DOC_BYTES) {
        return NextResponse.json({ ok: false, error: "File exceeds 50MB limit." }, { status: 400 });
      }
    }

    if (AVATAR_FIELDS.has(field)) {
      if (!isImage(file)) {
        return NextResponse.json({ ok: false, error: "Only image files are allowed for avatars." }, { status: 400 });
      }
      if (file.size > MAX_AVATAR_BYTES) {
        return NextResponse.json({ ok: false, error: "Avatar exceeds 5MB limit." }, { status: 400 });
      }
    }

    let folderId = "";
    let uploadTarget:
      | {
          rootName: string;
          year: string;
          category: string;
          folderId: string;
        }
      | undefined;

    if (field === "document") {
      const target = await ensureDocumentUploadFolder({
        documentDate: documentYear ? `${documentYear}-01-01` : undefined,
        documentCategory: documentCategory || undefined,
      });
      folderId = target.folderId;
      uploadTarget = {
        rootName: target.rootName,
        year: target.year,
        category: target.category,
        folderId: target.folderId,
      };
    } else {
      const folders = await ensureDriveFolders();
      folderId = field === "avatar"
        ? folders.avatars
        : field === "pds"
          ? folders.pds
          : field === "cv"
            ? folders.cv
            : field === "study_leave"
              ? folders.studyLeave
              : folders.workload;
    }

    const meta = await uploadDriveFile({
      folderId,
      file,
      namePrefix: field,
    });

    return NextResponse.json({ ok: true, meta, uploadTarget });
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, error: error?.message || "Upload failed." },
      { status: 500 }
    );
  }
}
