import { NextResponse } from "next/server";
import { ensureDriveFolders, uploadDriveFile } from "@/utils/google/drive";

export const runtime = "nodejs";

const MAX_DOC_BYTES = 50 * 1024 * 1024;
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;

const DOC_FIELDS = new Set(["pds", "cv", "study_leave", "workload", "document"]);
const AVATAR_FIELDS = new Set(["avatar"]);

const isPdf = (file: File) => file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
const isImage = (file: File) => file.type.startsWith("image/");

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const field = String(formData.get("field") || "");
    const file = formData.get("file");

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

    const folders = await ensureDriveFolders();
    const folderId = field === "avatar"
      ? folders.avatars
      : field === "pds"
        ? folders.pds
        : field === "cv"
          ? folders.cv
          : field === "study_leave"
            ? folders.studyLeave
            : field === "workload"
              ? folders.workload
              : folders.documents;

    const meta = await uploadDriveFile({
      folderId,
      file,
      namePrefix: field,
    });

    return NextResponse.json({ ok: true, meta });
  } catch (error: any) {
    return NextResponse.json(
      { ok: false, error: error?.message || "Upload failed." },
      { status: 500 }
    );
  }
}
