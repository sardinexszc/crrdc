import { NextResponse } from "next/server";
import { ensureDocumentUploadFolder, ensureDriveFolders, uploadDriveFile } from "@/utils/google/drive";
import { requireModuleAccess } from "@/utils/auth/api-guard";

export const runtime = "nodejs";

const MAX_DOC_BYTES = 50 * 1024 * 1024;
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
// Multipart overhead on top of the largest allowed file.
const MAX_REQUEST_BYTES = MAX_DOC_BYTES + 1024 * 1024;

const PROFILE_DOC_FIELDS = new Set(["pds", "cv", "study_leave", "workload"]);
const DOC_FIELDS = new Set([...PROFILE_DOC_FIELDS, "document"]);
const AVATAR_FIELDS = new Set(["avatar"]);

// Check the file's leading bytes, not the client-supplied name or MIME type.
const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) =>
  signature.every((value, index) => bytes[offset + index] === value);

const isPdfBytes = (bytes: Uint8Array) => startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
const imageMimeFromBytes = (bytes: Uint8Array): string | null => {
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith(bytes, [0x47, 0x49, 0x46, 0x38])) return "image/gif";
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  return null; // SVG and anything else is rejected
};

const badRequest = (error: string) => NextResponse.json({ ok: false, error }, { status: 400 });

export async function POST(request: Request) {
  // Reject oversized bodies before buffering them.
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return NextResponse.json({ ok: false, error: "File exceeds 50MB limit." }, { status: 413 });
  }

  // Both People Management and Document Management upload here; check access
  // against the page the upload belongs to.
  const url = new URL(request.url);
  const fieldHint = url.searchParams.get("field");
  const preGuard = await requireModuleAccess(fieldHint === "document" ? "/document-management" : "/faculties-staff");
  if (!preGuard.ok) {
    return preGuard.response;
  }

  try {
    const formData = await request.formData();
    const field = String(formData.get("field") || "");
    const file = formData.get("file");
    const documentYear = String(formData.get("documentYear") || "").trim();
    const documentCategory = String(formData.get("documentCategory") || "").trim();

    if (!field || !(DOC_FIELDS.has(field) || AVATAR_FIELDS.has(field))) {
      return badRequest("Invalid upload field.");
    }

    // Document attachments belong to Document Management.
    if (field === "document" && fieldHint !== "document") {
      const guard = await requireModuleAccess("/document-management");
      if (!guard.ok) return guard.response;
    }

    if (!file || !(file instanceof File)) {
      return badRequest("File is required.");
    }

    const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());

    if (DOC_FIELDS.has(field)) {
      if (!isPdfBytes(head)) {
        return badRequest("Only PDF files are allowed.");
      }
      if (file.size > MAX_DOC_BYTES) {
        return badRequest("File exceeds 50MB limit.");
      }
    }

    let avatarMime: string | null = null;
    if (AVATAR_FIELDS.has(field)) {
      avatarMime = imageMimeFromBytes(head);
      if (!avatarMime) {
        return badRequest("Only PNG, JPEG, GIF or WebP images are allowed for avatars.");
      }
      if (file.size > MAX_AVATAR_BYTES) {
        return badRequest("Avatar exceeds 5MB limit.");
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
      mimeType: avatarMime ?? "application/pdf",
      // Avatars are shown as images in the portal, so they stay viewable by
      // link. Documents (PDS, CV, study leave, workload, attachments) are only
      // viewable by signed-in @clsu.edu.ph Google accounts.
      sharing: AVATAR_FIELDS.has(field) ? "anyone" : "domain",
    });

    return NextResponse.json({ ok: true, meta, uploadTarget });
  } catch (error) {
    console.error("Drive upload failed", error);
    return NextResponse.json({ ok: false, error: "Upload failed. Please try again." }, { status: 500 });
  }
}
