"use client";

import Image from "next/image";
import imageCompression from "browser-image-compression";
import { useRef, useState } from "react";
import { getResponsablePhotoUrl } from "@/lib/storage";

const MAX_SIZE_MB = 0.5;

type Props = {
  responsableId: string;
  photoPath: string | null;
  onPhotoChange: () => void;
};

export function ResponsablePhotoField({
  responsableId,
  photoPath,
  onPhotoChange
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const photoUrl = getResponsablePhotoUrl(photoPath, "small");

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    event.target.value = "";
    setPhotoError(null);
    setUploading(true);

    try {
      const compressed = await imageCompression(file, {
        maxSizeMB: MAX_SIZE_MB,
        maxWidthOrHeight: 1200,
        useWebWorker: true
      });

      const formData = new FormData();
      formData.set("responsable_id", responsableId);
      formData.set("file", compressed);

      const response = await fetch("/api/responsable/equipe/photo", {
        method: "POST",
        body: formData
      });
      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          (typeof data === "object" &&
            data &&
            "error" in data &&
            typeof (data as { error: unknown }).error === "string" &&
            (data as { error: string }).error) ||
          "Erreur lors de l'upload.";
        setPhotoError(message);
        return;
      }

      onPhotoChange();
    } catch (error) {
      setPhotoError(
        error instanceof Error ? error.message : "Erreur de compression ou d'upload."
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove() {
    setPhotoError(null);
    setUploading(true);

    try {
      const response = await fetch("/api/responsable/equipe/photo/remove", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ responsable_id: responsableId })
      });

      if (!response.ok) {
        const data: unknown = await response.json().catch(() => null);
        const message =
          (typeof data === "object" &&
            data &&
            "error" in data &&
            typeof (data as { error: unknown }).error === "string" &&
            (data as { error: string }).error) ||
          "Erreur lors de la suppression.";
        setPhotoError(message);
        return;
      }

      onPhotoChange();
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-2">
      <span className="text-sm font-medium text-foreground">Photo</span>
      <div className="flex flex-wrap items-start gap-4">
        <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
          {photoUrl ? (
            <Image
              src={photoUrl}
              alt="Photo du responsable"
              fill
              unoptimized
              className="object-cover"
              sizes="96px"
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center text-muted-foreground"
              aria-hidden
            >
              —
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-card px-3 text-xs font-medium text-muted-foreground shadow-sm transition hover:bg-muted disabled:opacity-50"
          >
            {uploading ? "Envoi…" : photoUrl ? "Remplacer" : "Ajouter une photo"}
          </button>
          {photoUrl ? (
            <button
              type="button"
              onClick={handleRemove}
              disabled={uploading}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-destructive/30 bg-card px-3 text-xs font-medium text-destructive shadow-sm transition hover:bg-destructive/10 disabled:opacity-50"
            >
              Supprimer la photo
            </button>
          ) : null}
        </div>
      </div>
      {photoError ? (
        <p className="text-sm text-destructive">{photoError}</p>
      ) : null}
      <p className="text-xs text-muted-foreground">
        Image compressée automatiquement (max. 500 Ko). JPEG, PNG ou WebP.
      </p>
    </div>
  );
}
