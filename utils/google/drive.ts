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

const fetchDriveSettings = async () => {
  const { data, error } = await supabaseAdmin
    .from("app_settings")
    .select("settings_key, drive_root_folder_id, drive_root_folder_name, drive_avatars_folder_id, drive_pds_folder_id, drive_cv_folder_id, drive_study_leave_folder_id, drive_workload_folder_id, drive_documents_folder_id, drive_token_email, drive_refresh_token")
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

export const uploadDriveFile = async (options: {
  folderId: string;
  file: File;
  namePrefix: string;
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
      mimeType: options.file.type || "application/octet-stream",
      body: Readable.from(buffer),
    },
    fields: "id,name,mimeType,webViewLink,webContentLink,createdTime,thumbnailLink",
  });

  if (!createResponse.data.id) {
    throw new Error("Drive upload failed.");
  }

  await drive.permissions.create({
    fileId: createResponse.data.id,
    requestBody: {
      role: "reader",
      type: "anyone",
    },
  });

  const finalResponse = await drive.files.get({
    fileId: createResponse.data.id,
    fields: "id,name,mimeType,webViewLink,webContentLink,createdTime,thumbnailLink",
  });

  return finalResponse.data as DriveFileMeta;
};
