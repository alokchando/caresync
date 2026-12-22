/**
 * ImgBB avatar upload helper.
 *
 * The browser uploads the selected image directly to ImgBB using the public
 * `NEXT_PUBLIC_IMGBB_API_KEY` key, receives a hosted URL, and then the profile
 * form persists that URL through `PATCH /api/auth/profile`.
 */

export const IMGBB_UPLOAD_URL = "https://api.imgbb.com/1/upload";
export const MAX_AVATAR_FILE_BYTES = 5 * 1024 * 1024;
export const ACCEPTED_AVATAR_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;
export const ACCEPTED_AVATAR_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif"];

export type AvatarUploadErrorCode =
  | "NOT_CONFIGURED"
  | "INVALID_FILE"
  | "NETWORK"
  | "UPLOAD_FAILED";

export class AvatarUploadError extends Error {
  readonly code: AvatarUploadErrorCode;

  constructor(code: AvatarUploadErrorCode, message: string) {
    super(message);
    this.name = "AvatarUploadError";
    this.code = code;
  }
}

export type UploadedAvatar = {
  url: string;
  displayUrl: string;
  deleteUrl: string | null;
};

export function getImgbbApiKey(): string {
  if (typeof process === "undefined") return "";
  return (
    process.env.NEXT_PUBLIC_IMGBB_API_KEY ??
    process.env.NEXT_PUBLIC_IMGBB_KEY ??
    ""
  ).trim();
}

export function validateAvatarFile(file: File): string | null {
  if (!file) return "Choose an image file to upload.";
  if (file.size === 0) return "That image file is empty. Choose another photo.";
  if (file.size > MAX_AVATAR_FILE_BYTES) {
    return "Image must be 5 MB or smaller.";
  }

  const mime = file.type.toLowerCase();
  const extension = file.name.toLowerCase().split(".").pop() ?? "";
  const mimeAllowed = (ACCEPTED_AVATAR_TYPES as readonly string[]).includes(
    mime,
  );
  const extensionFallback =
    mime === "" && ACCEPTED_AVATAR_EXTENSIONS.includes(extension);

  if (!mimeAllowed && !extensionFallback) {
    return "Upload a JPG, PNG, WebP, or GIF image.";
  }

  return null;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(
          new AvatarUploadError(
            "INVALID_FILE",
            "Couldn't read that image. Please choose another photo.",
          ),
        );
        return;
      }
      const commaIndex = reader.result.indexOf(",");
      resolve(
        commaIndex >= 0 ? reader.result.slice(commaIndex + 1) : reader.result,
      );
    };

    reader.onerror = () => {
      reject(
        new AvatarUploadError(
          "INVALID_FILE",
          "Couldn't read that image. Please choose another photo.",
        ),
      );
    };

    reader.readAsDataURL(file);
  });
}

function readUploadError(payload: unknown): string | null {
  if (!payload || typeof payload !== "object") return null;
  const record = payload as Record<string, unknown>;
  const error = record.error;
  if (error && typeof error === "object") {
    const message = (error as Record<string, unknown>).message;
    if (typeof message === "string" && message.trim()) return message.trim();
  }
  if (typeof error === "string" && error.trim()) return error.trim();
  return null;
}

/**
 * Uploads an image file to ImgBB and returns the hosted URLs. Throws an
 * `AvatarUploadError` with a user-safe message on any failure.
 */
export async function uploadAvatarToImgbb(
  file: File,
  options: { signal?: AbortSignal } = {},
): Promise<UploadedAvatar> {
  const validationError = validateAvatarFile(file);
  if (validationError) {
    throw new AvatarUploadError("INVALID_FILE", validationError);
  }

  const apiKey = getImgbbApiKey();
  if (!apiKey) {
    throw new AvatarUploadError(
      "NOT_CONFIGURED",
      "Avatar uploads aren't configured yet. Add NEXT_PUBLIC_IMGBB_API_KEY to enable photo uploads.",
    );
  }

  const base64 = await fileToBase64(file);

  const formData = new FormData();
  formData.append("image", base64);
  if (file.name) formData.append("name", file.name);

  let response: Response;
  try {
    response = await fetch(
      `${IMGBB_UPLOAD_URL}?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body: formData,
        signal: options.signal,
      },
    );
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new AvatarUploadError(
      "NETWORK",
      "Couldn't reach the image upload service. Check your connection and try again.",
    );
  }

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  const payloadRecord =
    payload && typeof payload === "object"
      ? (payload as Record<string, unknown>)
      : null;
  const data =
    payloadRecord?.data && typeof payloadRecord.data === "object"
      ? (payloadRecord.data as Record<string, unknown>)
      : null;

  const url =
    typeof data?.url === "string"
      ? data.url.trim()
      : typeof data?.display_url === "string"
        ? data.display_url.trim()
        : "";

  if (!response.ok || payloadRecord?.success !== true || !url) {
    const detail = readUploadError(payload);
    throw new AvatarUploadError(
      "UPLOAD_FAILED",
      detail
        ? `ImgBB rejected the upload: ${detail}`
        : "ImgBB couldn't upload that image. Please try again with a different photo.",
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new AvatarUploadError(
      "UPLOAD_FAILED",
      "ImgBB returned an invalid image URL. Please try again.",
    );
  }

  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new AvatarUploadError(
      "UPLOAD_FAILED",
      "ImgBB returned an invalid image URL. Please try again.",
    );
  }

  return {
    url,
    displayUrl:
      typeof data?.display_url === "string" && data.display_url.trim()
        ? data.display_url.trim()
        : url,
    deleteUrl:
      typeof data?.delete_url === "string" && data.delete_url.trim()
        ? data.delete_url.trim()
        : null,
  };
}
