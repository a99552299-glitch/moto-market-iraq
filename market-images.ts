import { getOwnerObjectPrefix, ObjectStorageService } from "./objectStorage";

const MAX_IMAGE_BYTES = 12 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const objectStorage = new ObjectStorageService();

export class ListingImageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ListingImageError";
  }
}

export async function publishListingImages(
  userId: string,
  imagePaths: string[],
): Promise<void> {
  if (imagePaths.length > 4) {
    throw new ListingImageError("A listing can have at most four photos.");
  }

  const uniquePaths = [...new Set(imagePaths)];
  const requiredPrefix = `/objects/uploads/${getOwnerObjectPrefix(userId)}/`;
  const validated: string[] = [];

  for (const objectPath of uniquePaths) {
    if (!objectPath.startsWith(requiredPrefix)) {
      throw new ListingImageError("Photo does not belong to this account.");
    }
    let file;
    try {
      file = await objectStorage.getObjectEntityFile(objectPath);
    } catch {
      throw new ListingImageError("Photo upload was not found.");
    }

    const [metadata] = await file.getMetadata();
    const size = Number(metadata.size ?? 0);
    const contentType = String(metadata.contentType ?? "");
    if (size < 1 || size > MAX_IMAGE_BYTES || !ALLOWED_IMAGE_TYPES.has(contentType)) {
      throw new ListingImageError("Photo must be JPG, PNG, or WebP and under 12 MB.");
    }
    validated.push(objectPath);
  }

  await Promise.all(
    validated.map((objectPath) =>
      objectStorage.trySetObjectEntityAclPolicy(objectPath, {
        owner: userId,
        visibility: "public",
      }),
    ),
  );
}

export async function setListingImagesVisibility(
  userId: string,
  imagePaths: string[],
  visibility: "public" | "private",
): Promise<void> {
  await Promise.all(
    [...new Set(imagePaths)].map((objectPath) =>
      objectStorage.trySetObjectEntityAclPolicy(objectPath, {
        owner: userId,
        visibility,
      }),
    ),
  );
}

export async function deleteListingImages(imagePaths: string[]): Promise<void> {
  await Promise.all(
    [...new Set(imagePaths)].map((objectPath) =>
      objectStorage.deleteObjectEntity(objectPath),
    ),
  );
}
