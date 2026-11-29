"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { responsableDisplayName, type ResponsableTileData } from "@/lib/responsables";
import { getResponsablePhotoUrl } from "@/lib/storage";

const DEFAULT_BORDER_COLOR = "rgb(161 161 170)";

function matchSearch(responsable: ResponsableTileData, query: string): boolean {
  if (!query.trim()) return true;

  const q = query.trim().toLowerCase();
  const fratNames = responsable.frats.map((frat) => frat.name.toLowerCase()).join(" ");

  return (
    (responsable.first_name ?? "").toLowerCase().includes(q) ||
    (responsable.last_name ?? "").toLowerCase().includes(q) ||
    responsable.email.toLowerCase().includes(q) ||
    (responsable.telephone ?? "").toLowerCase().includes(q) ||
    fratNames.includes(q)
  );
}

export function ResponsableTilesWithFilter({
  responsables
}: {
  responsables: ResponsableTileData[];
}) {
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = useMemo(
    () => responsables.filter((responsable) => matchSearch(responsable, searchQuery)),
    [responsables, searchQuery]
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <input
          type="search"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          placeholder="Rechercher par nom, prénom, téléphone ou frat…"
          className="h-10 w-full rounded-lg border border-border bg-card px-3 text-sm shadow-sm placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20 sm:max-w-sm"
          aria-label="Rechercher un responsable"
        />
      </div>

      <ResponsableTiles responsables={filtered} />
    </div>
  );
}

export function ResponsableTiles({
  responsables
}: {
  responsables: ResponsableTileData[];
}) {
  if (responsables.length === 0) {
    return (
      <p className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
        Aucun responsable.
      </p>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {responsables.map((responsable) => (
        <li key={responsable.id}>
          <Link
            href={`/responsable/equipe/${responsable.id}`}
            prefetch={false}
            className="block rounded-2xl focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
          >
            <ResponsableTile responsable={responsable} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ResponsableTile({
  responsable
}: {
  responsable: ResponsableTileData;
}) {
  const photoUrl = getResponsablePhotoUrl(responsable.photo_path, "small");
  const primaryFrat = responsable.frats[0] ?? null;
  const borderColor = primaryFrat?.color_oklch?.trim() || DEFAULT_BORDER_COLOR;
  const fratLabel =
    responsable.frats.length > 0
      ? responsable.frats.map((frat) => frat.name).join(", ")
      : null;

  return (
    <article
      className="flex cursor-pointer flex-col overflow-hidden rounded-2xl border-[3px] bg-card shadow-sm transition-shadow hover:shadow-md"
      style={{ borderColor }}
    >
      <div className="relative aspect-[3/4] w-full shrink-0 overflow-hidden bg-muted">
        {photoUrl ? (
          <Image
            src={photoUrl}
            alt=""
            fill
            unoptimized
            loading="lazy"
            className="object-cover"
            sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, 20vw"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center text-4xl text-muted-foreground"
            aria-hidden
          >
            —
          </div>
        )}
      </div>
      <div className="shrink-0 space-y-1 border-t border-border/60 px-3 py-2.5 text-center">
        <p className="truncate text-sm font-medium text-foreground">
          {responsableDisplayName(responsable)}
        </p>
        {responsable.telephone ? (
          <p className="truncate text-xs text-muted-foreground">
            {responsable.telephone}
          </p>
        ) : null}
        {fratLabel ? (
          <p className="truncate text-xs font-medium text-muted-foreground">
            {fratLabel}
          </p>
        ) : null}
      </div>
    </article>
  );
}
