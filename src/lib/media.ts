import { api, ApiError } from "./api";

/**
 * File uploads. The backend never receives the file itself:
 *
 * 1. `POST /media/sign-upload` — the backend picks the folder and file name,
 *    signs them, and says how big and what type the file may be.
 * 2. The browser posts the file straight to Cloudinary with that signature
 *    (the one request that doesn't go through `api()`: it isn't our backend).
 * 3. The caller sends the returned {@link MediaAttachment} on the item's save,
 *    e.g. `coverAttachment` on a program.
 *
 * Every purpose's `context` names the item the file belongs to, so the item must
 * already exist. Private purposes ("authenticated" storage — lesson videos,
 * transcripts, resource files) are viewed through `POST /media/signed-delivery-url`.
 */

/** Values for `purpose`. Program ones verified on staging 2026-10-19. */
export type UploadPurpose =
  | "PROGRAM_COVER_IMAGE" // context: { programId }
  | "PROGRAM_LESSON_VIDEO" // context: { programId, moduleId, lessonId }
  | "PROGRAM_LESSON_TRANSCRIPT_FILE" // context: { programId, moduleId, lessonId }
  | "PROGRAM_MODULE_RESOURCE_FILE" // context: { programId, moduleId, resourceId }
  | "LAPTOP_IMAGE" // context: { laptopId } — verified on staging 2026-10-23
  | "COMMUNITY_ICON"
  | "USER_PROFILE_AVATAR"
  | "CHAT_ATTACHMENT"
  | "COMMUNITY_CHANNEL_MESSAGE_ATTACHMENT"
  | "MENTOR_REPORT_EVIDENCE";

type SignedUpload = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  publicId: string;
  overwrite: boolean;
  uploadType: "upload" | "authenticated";
  uploadUrl: string;
  maxBytes: number;
  allowedMimeTypes: string[];
};

/** What the backend expects on save to link an uploaded file. */
export type MediaAttachment = { publicId: string; url: string; mimeType: string; bytes: number };

const megabytes = (bytes: number) => `${Math.round(bytes / 1024 / 1024)} MB`;

/** Browsers leave `file.type` empty for some files (.srt, .mkv on Windows) — fall back to the extension. */
const typesByExtension: Record<string, string> = {
  vtt: "text/vtt",
  srt: "application/x-subrip",
  txt: "text/plain",
  mp4: "video/mp4",
  mkv: "video/x-matroska",
  avi: "video/x-msvideo",
  pdf: "application/pdf",
  zip: "application/zip",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

export function mimeTypeOf(file: File) {
  return file.type || typesByExtension[file.name.split(".").pop()?.toLowerCase() ?? ""] || "application/octet-stream";
}

export async function uploadMedia({
  purpose,
  context,
  file,
  signal,
}: {
  purpose: UploadPurpose;
  context: Record<string, string>;
  file: File;
  signal?: AbortSignal;
}): Promise<MediaAttachment> {
  const mimeType = mimeTypeOf(file);
  const signed = await api<SignedUpload>("/media/sign-upload", {
    method: "POST",
    body: { purpose, context, fileName: file.name, mimeType },
    signal,
  });

  // The backend's limits for this purpose — fail before sending a large file.
  // No size is hard-coded here: the limits come from the backend (and from
  // Cloudinary's plan, below), so an upgrade needs no change in the portal.
  // (400 so describeError shows these messages as they are.)
  if (!signed.allowedMimeTypes.includes(mimeType)) {
    throw new ApiError(400, "UPLOAD_TYPE", `This file type isn't allowed. Use ${signed.allowedMimeTypes.join(", ")}.`);
  }
  if (file.size > signed.maxBytes) {
    throw new ApiError(400, "UPLOAD_SIZE", `This file is too large. The limit is ${megabytes(signed.maxBytes)}.`);
  }

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signed.apiKey);
  form.append("timestamp", String(signed.timestamp));
  form.append("signature", signed.signature);
  form.append("folder", signed.folder);
  form.append("public_id", signed.publicId);
  form.append("overwrite", String(signed.overwrite));
  form.append("type", signed.uploadType);

  let res: Response;
  try {
    res = await fetch(signed.uploadUrl, { method: "POST", body: form, signal });
  } catch (err) {
    if (signal?.aborted) throw err;
    throw new ApiError(0, "UPLOAD_NETWORK", "The upload didn't go through. Check your connection and try again.");
  }
  const json = (await res.json().catch(() => null)) as {
    public_id?: string;
    secure_url?: string;
    bytes?: number;
    error?: { message?: string };
  } | null;
  if (!res.ok || !json?.public_id || !json.secure_url) {
    const reason = json?.error?.message ?? "";
    console.error("Upload failed", res.status, reason);
    // The Cloudinary plan's own cap can be lower than `maxBytes` (free plan: 10 MB,
    // 2026-10-19); its error names the real limit.
    const cap = reason.match(/Maximum is (\d+)/)?.[1];
    throw new ApiError(
      400,
      "UPLOAD_FAILED",
      cap
        ? `This file is too large for the file storage. The limit is ${megabytes(Number(cap))}.`
        : "The upload failed. Please try again.",
    );
  }
  return { publicId: json.public_id, url: json.secure_url, mimeType, bytes: json.bytes ?? file.size };
}

/**
 * A temporary link (15 minutes) to view a private file — lesson videos,
 * transcripts and resource files can't be opened by their stored URL.
 */
export async function mediaViewUrl(mediaAssetId: string) {
  return (await api<{ url: string }>("/media/signed-delivery-url", { method: "POST", body: { mediaAssetId } })).url;
}

/**
 * Open a private file in a new tab. The tab opens straight away (a tab opened
 * after an await is blocked as a popup) and is pointed at the link once it arrives.
 */
export async function openMedia(mediaAssetId: string) {
  const tab = window.open("", "_blank");
  try {
    const url = await mediaViewUrl(mediaAssetId);
    if (tab) {
      tab.opener = null;
      tab.location.href = url;
    } else {
      window.location.href = url;
    }
  } catch (err) {
    tab?.close();
    throw err;
  }
}
