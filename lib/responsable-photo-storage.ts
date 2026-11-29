import type { SupabaseClient } from "@supabase/supabase-js";
import {
  RESPONSABLE_PHOTOS_BUCKET,
  CATECHUMENE_PHOTO_CACHE_CONTROL,
  responsablePhotoObjectPaths,
  responsablePhotoPathsToRemove,
  responsablePhotoVersionPrefix
} from "@/lib/storage";
import {
  generateCatechumenePhotoVariants,
  type GeneratedCatechumenePhotos
} from "@/lib/catechumene-photo";

export type UploadResponsablePhotosResult = {
  photo_path: string;
  generated: GeneratedCatechumenePhotos;
};

async function ensurePhotosBucket(admin: SupabaseClient): Promise<void> {
  const { data: buckets, error: listError } = await admin.storage.listBuckets();
  if (listError) {
    throw new Error(listError.message ?? "Impossible de lister les buckets.");
  }
  if (buckets?.some((bucket) => bucket.name === RESPONSABLE_PHOTOS_BUCKET)) {
    return;
  }
  const { error: createError } = await admin.storage.createBucket(
    RESPONSABLE_PHOTOS_BUCKET,
    { public: true }
  );
  if (createError && !/already exists/i.test(createError.message ?? "")) {
    throw new Error(
      createError.message ??
        "Bucket storage manquant. Créez le bucket « responsable-photos » (public) dans Supabase."
    );
  }
}

export async function uploadResponsablePhotoVariants(
  admin: SupabaseClient,
  responsableId: string,
  previousPhotoPath: string | null,
  input: Buffer
): Promise<UploadResponsablePhotosResult> {
  const generated = await generateCatechumenePhotoVariants(input);
  const versionId = crypto.randomUUID();
  const versionPrefix = responsablePhotoVersionPrefix(responsableId, versionId);
  const paths = responsablePhotoObjectPaths(versionPrefix);

  await ensurePhotosBucket(admin);

  const uploadOptions = {
    contentType: "image/webp" as const,
    upsert: false,
    cacheControl: CATECHUMENE_PHOTO_CACHE_CONTROL
  };

  const uploaded: string[] = [];
  try {
    const smallUpload = await admin.storage
      .from(RESPONSABLE_PHOTOS_BUCKET)
      .upload(paths.small, generated.small.buffer, uploadOptions);
    if (smallUpload.error) {
      throw new Error(smallUpload.error.message ?? "Upload small.webp failed");
    }
    uploaded.push(paths.small);

    const largeUpload = await admin.storage
      .from(RESPONSABLE_PHOTOS_BUCKET)
      .upload(paths.large, generated.large.buffer, uploadOptions);
    if (largeUpload.error) {
      throw new Error(largeUpload.error.message ?? "Upload large.webp failed");
    }
    uploaded.push(paths.large);
  } catch (error) {
    if (uploaded.length > 0) {
      await admin.storage.from(RESPONSABLE_PHOTOS_BUCKET).remove(uploaded);
    }
    throw error;
  }

  const { error: updateError } = await admin
    .from("profiles")
    .update({ photo_path: versionPrefix })
    .eq("id", responsableId)
    .eq("role", "responsable");

  if (updateError) {
    await admin.storage.from(RESPONSABLE_PHOTOS_BUCKET).remove(uploaded);
    throw new Error(updateError.message ?? "Failed to update responsable");
  }

  if (previousPhotoPath && previousPhotoPath !== versionPrefix) {
    const toRemove = responsablePhotoPathsToRemove(previousPhotoPath);
    await admin.storage.from(RESPONSABLE_PHOTOS_BUCKET).remove(toRemove);
  }

  return { photo_path: versionPrefix, generated };
}

export async function removeResponsablePhotoFiles(
  admin: SupabaseClient,
  photoPath: string | null
): Promise<void> {
  if (!photoPath) return;
  const toRemove = responsablePhotoPathsToRemove(photoPath);
  await admin.storage.from(RESPONSABLE_PHOTOS_BUCKET).remove(toRemove);
}
