import { google } from "googleapis";
import { Readable } from "stream";
import { supabaseAdmin } from "@/utils/supabase/admin";

const SETTINGS_KEY = "drive_storage";

export type DriveFileMeta = {
  id: string;
  name: string;
  mimeType: string;
  webViewLink?: string | null;
  webContentLink?: string | null;
  thumbnailLink?: string | null;
  createdTime?: string | null;
};

type DriveFolderIds = {
  root: string;
  avatars: string;
  pds: string;
  cv: string;
  studyLeave: string;
  workload: string;
  documents: string;
  rootName: string;
};

type DocumentFolderResult = {
  rootId: string;
  rootName: string;
  year: string;
  category: string;
  folderId: string;
};

type DriveToken = {
  email: string;
  refresh_token: string;
  access_token?: string;
  expires_at?: number;
};

export const readDriveToken = async () => {
  const { data, error } = await supabaseAdmin
    .from("app_settings")
    .select("drive_token_email, drive_refresh_token, drive_access_token, drive_token_expires_at")
    .eq("settings_key", SETTINGS_KEY)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data?.drive_refresh_token || !data?.drive_token_email) {
    throw new Error("Google Drive is not connected. Please connect Drive first.");
  }

  return {
    email: data.drive_token_email,
    refresh_token: data.drive_refresh_token,
    access_token: data.drive_access_token || undefined,
    expires_at: data.drive_token_expires_at ? Number(data.drive_token_expires_at) : undefined,
  } as DriveToken;
};

export const saveDriveToken = async (token: DriveToken) => {
  const { error } = await supabaseAdmin
    .from("app_settings")
    .upsert(
      {
        settings_key: SETTINGS_KEY,
        drive_token_email: token.email,
        drive_refresh_token: token.refresh_token,
        drive_access_token: token.access_token || null,
        drive_token_expires_at: token.expires_at || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "settings_key" }
    );

  if (error) {
    throw error;
  }
};

export const getDriveOwnerEmail = () => process.env.GOOGLE_DRIVE_OWNER_EMAIL || "";

// The account allowed to be the shared Drive: GOOGLE_DRIVE_OWNER_EMAIL, or else the
// account that is already connected. Empty only before Drive was ever connected.
export const getExpectedDriveOwnerEmail = async () => {
  const configured = getDriveOwnerEmail().trim().toLowerCase();
  if (configured) return configured;

  const { data } = await supabaseAdmin
    .from("app_settings")
    .select("drive_token_email")
    .eq("settings_key", SETTINGS_KEY)
    .maybeSingle();
  return String(data?.drive_token_email || "").trim().toLowerCase();
};

// Keep refreshed access tokens (and any rotated refresh token) in app_settings so
// every server instance reuses them instead of refreshing on each request.
const persistRefreshedTokens = async (
  current: DriveToken,
  tokens: { access_token?: string | null; refresh_token?: string | null; expiry_date?: number | null }
) => {
  try {
    await saveDriveToken({
      email: current.email,
      refresh_token: tokens.refresh_token || current.refresh_token,
      access_token: tokens.access_token || current.access_token,
      expires_at: tokens.expiry_date || current.expires_at,
    });
  } catch (error) {
    console.error("Unable to persist refreshed Drive token", error);
  }
};

const getDriveClient = async () => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set.");
  }

  const token = await readDriveToken();
  if (!token.refresh_token) {
    throw new Error("Google Drive refresh token is missing. Reconnect Drive.");
  }

  const auth = new google.auth.OAuth2(clientId, clientSecret);
  auth.setCredentials({
    refresh_token: token.refresh_token,
    access_token: token.access_token,
    expiry_date: token.expires_at,
  });
  auth.on("tokens", (tokens) => {
    void persistRefreshedTokens(token, tokens);
  });

  return google.drive({ version: "v3", auth });
};

const resolveAcademicYear = () => {
  const now = new Date();
  const month = now.getMonth();
  const calendarYear = now.getFullYear();
  const startYear = month < 6 ? calendarYear - 1 : calendarYear;
  const endYear = startYear + 1;
  const semester = month >= 7 ? "1st Sem" : "2nd Sem";

  return {
    startYear,
    endYear,
    semester,
  };
};

const buildRootFolderName = () => {
  const { startYear, endYear, semester } = resolveAcademicYear();
  return `Faculty & Staff web-app AY${startYear}-${endYear} ${semester}`;
};

const createFolder = async (drive: Awaited<ReturnType<typeof getDriveClient>>, name: string, parentId?: string) => {
  const response = await drive.files.create({
    requestBody: {
      name,
      mimeType: "application/vnd.google-apps.folder",
      parents: parentId ? [parentId] : undefined,
    },
    fields: "id,name",
  });

  if (!response.data.id) {
    throw new Error("Failed to create Drive folder.");
  }

  return response.data;
};

const escapeDriveQueryValue = (value: string) => value.replace(/'/g, "\\'");

const findFolderByName = async (
  drive: Awaited<ReturnType<typeof getDriveClient>>,
  name: string,
  parentId?: string
) => {
  const escaped = escapeDriveQueryValue(name);
  const q = parentId
    ? `'${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false and name='${escaped}'`
    : `mimeType='application/vnd.google-apps.folder' and trashed=false and name='${escaped}' and 'root' in parents`;

  const response = await drive.files.list({
    q,
    fields: "files(id,name)",
    pageSize: 1,
  });

  return response.data.files?.[0] || null;
};

const getOrCreateFolder = async (
  drive: Awaited<ReturnType<typeof getDriveClient>>,
  name: string,
  parentId?: string
) => {
  const existing = await findFolderByName(drive, name, parentId);
  if (existing?.id) {
    return existing;
  }
  return createFolder(drive, name, parentId);
};

const normalizeDocumentCategory = (value?: string | null) => {
  const raw = String(value || "").trim();
  if (!raw) return "Uncategorized";
  return raw.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
};

const resolveDocumentYear = (documentDate?: string | null) => {
  const fallbackYear = new Date().getFullYear();
  if (!documentDate) return String(fallbackYear);
  const parsed = new Date(documentDate);
  if (Number.isNaN(parsed.getTime())) return String(fallbackYear);
  return String(parsed.getFullYear());
};

const fetchDriveSettings = async () => {
  const { data, error } = await supabaseAdmin
    .from("app_settings")
    .select("*")
    .eq("settings_key", SETTINGS_KEY)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data || null;
};

const persistDriveSettings = async (folders: DriveFolderIds) => {
  const { error } = await supabaseAdmin
    .from("app_settings")
    .upsert(
      {
        settings_key: SETTINGS_KEY,
        drive_root_folder_id: folders.root,
        drive_root_folder_name: folders.rootName,
        drive_avatars_folder_id: folders.avatars,
        drive_pds_folder_id: folders.pds,
        drive_cv_folder_id: folders.cv,
        drive_study_leave_folder_id: folders.studyLeave,
        drive_workload_folder_id: folders.workload,
        drive_documents_folder_id: folders.documents,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "settings_key" }
    );

  if (error) {
    throw error;
  }
};

export const ensureDriveFolders = async () => {
  const existing = await fetchDriveSettings();
  const drive = await getDriveClient();
  const hasFolders = Boolean(
    existing?.drive_root_folder_id &&
    existing?.drive_avatars_folder_id &&
    existing?.drive_pds_folder_id &&
    existing?.drive_cv_folder_id &&
    existing?.drive_study_leave_folder_id &&
    existing?.drive_workload_folder_id &&
    existing?.drive_documents_folder_id
  );

  if (hasFolders) {
    try {
      await drive.files.get({
        fileId: existing!.drive_root_folder_id,
        fields: "id",
      });

      return {
        root: existing!.drive_root_folder_id,
        rootName: existing!.drive_root_folder_name || "",
        avatars: existing!.drive_avatars_folder_id,
        pds: existing!.drive_pds_folder_id,
        cv: existing!.drive_cv_folder_id,
        studyLeave: existing!.drive_study_leave_folder_id,
        workload: existing!.drive_workload_folder_id,
        documents: existing!.drive_documents_folder_id,
      } satisfies DriveFolderIds;
    } catch {
      // Folder IDs belong to a different Drive or were deleted, recreate below.
    }
  }
  const rootName = buildRootFolderName();
  const rootFolder = await createFolder(drive, rootName);
  const avatarsFolder = await createFolder(drive, "avatars", rootFolder.id!);
  const pdsFolder = await createFolder(drive, "pds", rootFolder.id!);
  const cvFolder = await createFolder(drive, "cv", rootFolder.id!);
  const studyLeaveFolder = await createFolder(drive, "study-leave", rootFolder.id!);
  const workloadFolder = await createFolder(drive, "workload", rootFolder.id!);
  const documentsFolder = await createFolder(drive, "documents", rootFolder.id!);

  const folders: DriveFolderIds = {
    root: rootFolder.id!,
    rootName,
    avatars: avatarsFolder.id!,
    pds: pdsFolder.id!,
    cv: cvFolder.id!,
    studyLeave: studyLeaveFolder.id!,
    workload: workloadFolder.id!,
    documents: documentsFolder.id!,
  };

  await persistDriveSettings(folders);
  return folders;
};

const DOCUMENTS_ROOT_NAME = "Documents Web App - Year";

export const ensureDocumentsRootFolder = async () => {
  const existing = await fetchDriveSettings();
  const drive = await getDriveClient();

  if (existing?.drive_documents_root_folder_id) {
    try {
      await drive.files.get({
        fileId: existing.drive_documents_root_folder_id,
        fields: "id,name",
      });

      return {
        id: existing.drive_documents_root_folder_id,
        name: existing.drive_documents_root_folder_name || DOCUMENTS_ROOT_NAME,
      };
    } catch {
      // Recreate below when missing/deleted.
    }
  }

  const rootFolder = await getOrCreateFolder(drive, DOCUMENTS_ROOT_NAME);

  const { error } = await supabaseAdmin
    .from("app_settings")
    .upsert(
      {
        settings_key: SETTINGS_KEY,
        drive_documents_root_folder_id: rootFolder.id,
        drive_documents_root_folder_name: rootFolder.name || DOCUMENTS_ROOT_NAME,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "settings_key" }
    );

  if (error) {
    const message = String(error?.message || "");
    const details = String(error?.details || "");
    const missingColumn =
      message.includes("drive_documents_root_folder_id") ||
      details.includes("drive_documents_root_folder_id");

    if (!missingColumn) {
      throw error;
    }
  }

  return {
    id: rootFolder.id!,
    name: rootFolder.name || DOCUMENTS_ROOT_NAME,
  };
};

export const ensureDocumentUploadFolder = async (options: {
  documentDate?: string | null;
  documentCategory?: string | null;
}): Promise<DocumentFolderResult> => {
  const drive = await getDriveClient();
  const documentsRoot = await ensureDocumentsRootFolder();
  const year = resolveDocumentYear(options.documentDate);
  const category = normalizeDocumentCategory(options.documentCategory);

  const yearFolder = await getOrCreateFolder(drive, year, documentsRoot.id);
  const categoryFolder = await getOrCreateFolder(drive, category, yearFolder.id!);

  return {
    rootId: documentsRoot.id,
    rootName: documentsRoot.name,
    year,
    category,
    folderId: categoryFolder.id!,
  };
};

export const moveDriveFileToFolder = async (fileId: string, targetFolderId: string) => {
  const drive = await getDriveClient();
  const file = await drive.files.get({
    fileId,
    fields: "id,parents",
  });

  const currentParents = file.data.parents || [];
  const shouldMove = !currentParents.includes(targetFolderId);

  if (!shouldMove) {
    return { moved: false };
  }

  const parentsToRemove = currentParents.filter((parent) => parent !== targetFolderId).join(",");

  await drive.files.update({
    fileId,
    addParents: targetFolderId,
    removeParents: parentsToRemove || undefined,
    fields: "id,parents",
  });

  return { moved: true };
};

export const migrateDocumentsToYearCategoryFolders = async () => {
  const { data: documents, error } = await supabaseAdmin
    .from("documents")
    .select("id, document_date, document_category, drive_files_meta")
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  let scanned = 0;
  let moved = 0;
  let skipped = 0;
  const failures: Array<{ documentId: string; fileId?: string; reason: string }> = [];

  for (const doc of documents || []) {
    scanned += 1;
    const driveMeta = Array.isArray(doc.drive_files_meta) ? doc.drive_files_meta : [];
    const fileIds = driveMeta
      .map((item: any) => String(item?.id || "").trim())
      .filter(Boolean);

    if (fileIds.length === 0) {
      skipped += 1;
      continue;
    }

    try {
      const target = await ensureDocumentUploadFolder({
        documentDate: doc.document_date,
        documentCategory: doc.document_category,
      });

      for (const fileId of fileIds) {
        try {
          const result = await moveDriveFileToFolder(fileId, target.folderId);
          if (result.moved) {
            moved += 1;
          }
        } catch (error: any) {
          failures.push({
            documentId: doc.id,
            fileId,
            reason: error?.message || "Unable to move file.",
          });
        }
      }
    } catch (error: any) {
      failures.push({
        documentId: doc.id,
        reason: error?.message || "Unable to resolve target folder.",
      });
    }
  }

  return {
    scanned,
    moved,
    skipped,
    failures,
  };
};

// Google Workspace domain whose signed-in accounts may view shared documents.
export const DRIVE_SHARE_DOMAIN = "clsu.edu.ph";

export const uploadDriveFile = async (options: {
  folderId: string;
  file: File;
  namePrefix: string;
  /** Content type checked by the caller from the file's bytes. */
  mimeType?: string;
  /** "anyone": anyone with the link; "domain": only signed-in clsu.edu.ph accounts. */
  sharing?: "anyone" | "domain";
}) => {
  const drive = await getDriveClient();
  const buffer = Buffer.from(await options.file.arrayBuffer());
  const safeName = options.file.name.replace(/[^a-zA-Z0-9._-]+/g, "_");
  const fileName = `${options.namePrefix}-${Date.now()}-${safeName}`;

  const createResponse = await drive.files.create({
    requestBody: {
      name: fileName,
      parents: [options.folderId],
    },
    media: {
      mimeType: options.mimeType || options.file.type || "application/octet-stream",
      body: Readable.from(buffer),
    },
    fields: "id,name,mimeType,webViewLink,webContentLink,createdTime,thumbnailLink",
  });

  if (!createResponse.data.id) {
    throw new Error("Drive upload failed.");
  }

  const sharing = options.sharing ?? "domain";
  await drive.permissions.create({
    fileId: createResponse.data.id,
    requestBody:
      sharing === "anyone"
        ? { role: "reader", type: "anyone" }
        : { role: "reader", type: "domain", domain: DRIVE_SHARE_DOMAIN },
  });

  const finalResponse = await drive.files.get({
    fileId: createResponse.data.id,
    fields: "id,name,mimeType,webViewLink,webContentLink,createdTime,thumbnailLink",
  });

  return finalResponse.data as DriveFileMeta;
};

// Checks that the saved token still works (not just that one is stored).
export const checkDriveConnection = async (): Promise<
  { connected: true; email: string } | { connected: false; email?: string; reason: string }
> => {
  let token: DriveToken;
  try {
    token = await readDriveToken();
  } catch {
    return { connected: false, reason: "Google Drive is not connected." };
  }

  try {
    const drive = await getDriveClient();
    await drive.about.get({ fields: "user(emailAddress)" });
    return { connected: true, email: token.email };
  } catch (error: any) {
    const code = String(error?.response?.data?.error || error?.message || "");
    if (code.includes("invalid_grant")) {
      return {
        connected: false,
        email: token.email,
        reason: "Google Drive access was revoked or expired. Reconnect Drive.",
      };
    }
    console.error("Drive connection check failed", error);
    return { connected: false, email: token.email, reason: "Unable to reach Google Drive right now." };
  }
};
