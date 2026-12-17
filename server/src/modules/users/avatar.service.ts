import { env } from "../../config/env.js";

export const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024;

export const AVATAR_CONTENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export type AvatarContentType = (typeof AVATAR_CONTENT_TYPES)[number];

const AVATAR_EXTENSIONS: Record<AvatarContentType, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export class AvatarUploadError extends Error {
  constructor(message: string, readonly statusCode = 400) {
    super(message);
    this.name = "AvatarUploadError";
  }
}

function matchesImageSignature(buffer: Buffer, contentType: AvatarContentType) {
  if (contentType === "image/jpeg") {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (contentType === "image/png") {
    return buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }

  return (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  );
}

export async function uploadAvatarToImageBB(
  image: Buffer,
  contentType: string,
): Promise<string> {
  if (!AVATAR_CONTENT_TYPES.includes(contentType as AvatarContentType)) {
    throw new AvatarUploadError("Choose a JPG, PNG, or WEBP image.");
  }

  const validContentType = contentType as AvatarContentType;

  if (image.length === 0 || image.length > MAX_AVATAR_SIZE_BYTES) {
    throw new AvatarUploadError("Avatar image must be between 1 byte and 2 MB.");
  }

  if (!matchesImageSignature(image, validContentType)) {
    throw new AvatarUploadError("The uploaded file does not match its image type.");
  }

  const formData = new FormData();
  formData.append("image", image.toString("base64"));
  formData.append("name", `avatar${AVATAR_EXTENSIONS[validContentType]}`);

  const uploadUrl = new URL("https://api.imgbb.com/1/upload");
  uploadUrl.searchParams.set("key", env.imagebbApiKey);

  let response: Response;

  try {
    response = await fetch(uploadUrl, {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new AvatarUploadError("Avatar upload service is unavailable.", 502);
  }

  const result: unknown = await response.json().catch(() => null);

  if (
    !response.ok ||
    typeof result !== "object" ||
    result === null ||
    !("success" in result) ||
    result.success !== true ||
    !("data" in result) ||
    typeof result.data !== "object" ||
    result.data === null ||
    !("url" in result.data) ||
    typeof result.data.url !== "string"
  ) {
    throw new AvatarUploadError("Avatar upload failed. Please try again.", 502);
  }

  let imageUrl: URL;

  try {
    imageUrl = new URL(result.data.url);
  } catch {
    throw new AvatarUploadError(
      "Avatar upload returned an invalid image URL.",
      502,
    );
  }

  if (imageUrl.protocol !== "https:") {
    throw new AvatarUploadError(
      "Avatar upload returned an insecure image URL.",
      502,
    );
  }

  return imageUrl.toString();
}
