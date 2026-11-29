"use client";

import Link from "next/link";
import Image from "next/image";
import { useMemo, useState, type ReactNode } from "react";
import { getCatechumenePhotoUrl } from "@/lib/storage";
import type { CatechumeneTileData } from "@/lib/catechumenes";
import { Switch } from "@/components/ui/switch";

const DEFAULT_BORDER_COLOR = "rgb(161 161 170)"; // zinc-400

/** Ratio portrait pour la photo (moins carré que 1:1, bandes latérales plus faibles avec object-contain). */
const TILE_PHOTO_BOX = "relative aspect-[3/4] w-full shrink-0 overflow-hidden bg-muted";

function matchSearch(c: CatechumeneTileData, query: string): boolean {
  if (!query.trim()) return true;
  const q = query.trim().toLowerCase();
  const nom = (c.nom ?? "").toLowerCase();
  const prenom = (c.prenom ?? "").toLowerCase();
  return nom.includes(q) || prenom.includes(q);
}

export function CatechumeneTilesWithFilter({
  catechumenes,
  responsableFratIds,
  detailBasePath = "/responsable/catechumenes",
  emptyLabel = "Aucun catéchumène.",
  showFratFilter = true
}: {
  catechumenes: CatechumeneTileData[];
  responsableFratIds: string[];
  detailBasePath?: string;
  emptyLabel?: string;
  showFratFilter?: boolean;
}) {
  const [showOnlyMyFrats, setShowOnlyMyFrats] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const hasFratResponsability = responsableFratIds.length > 0;

  const filtered = useMemo(() => {
    let list = catechumenes;
    if (showOnlyMyFrats && hasFratResponsability) {
      const set = new Set(responsableFratIds);
      list = list.filter((c) => c.frat_id != null && set.has(c.frat_id));
    }
    if (searchQuery.trim()) {
      list = list.filter((c) => matchSearch(c, searchQuery));
    }
    return list;
  }, [
    catechumenes,
    showOnlyMyFrats,
    hasFratResponsability,
    responsableFratIds,
    searchQuery
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:flex-wrap sm:items-center">
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Rechercher par nom ou prénom…"
          className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-card px-3 text-sm shadow-sm placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20 sm:max-w-xs"
          aria-label="Rechercher par nom ou prénom"
        />
        {showFratFilter ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-medium text-muted-foreground">
              Uniquement ma frat
            </span>
            <Switch
              checked={showOnlyMyFrats}
              aria-label="Uniquement ma frat"
              disabled={!hasFratResponsability}
              onCheckedChange={(checked) =>
                hasFratResponsability && setShowOnlyMyFrats(checked)
              }
            />
            {!hasFratResponsability && (
              <span className="text-xs text-muted-foreground">
                Vous n&apos;êtes responsable d&apos;aucune frat
              </span>
            )}
          </div>
        ) : null}
      </div>

      <CatechumeneTiles
        catechumenes={filtered}
        detailBasePath={detailBasePath}
        emptyLabel={emptyLabel}
      />
    </div>
  );
}

export function CatechumeneTiles({
  catechumenes,
  clickable = true,
  detailBasePath = "/responsable/catechumenes",
  emptyLabel = "Aucun catéchumène."
}: {
  catechumenes: CatechumeneTileData[];
  clickable?: boolean;
  detailBasePath?: string;
  emptyLabel?: string;
}) {
  if (catechumenes.length === 0) {
    return (
      <p className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
        {emptyLabel}
      </p>
    );
  }

  return (
    <ul className="grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {catechumenes.map((c) => (
        <li key={c.id}>
          {clickable ? (
            <Link
              href={`${detailBasePath}/${c.id}`}
              prefetch={false}
              className="block rounded-2xl focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
            >
              <CatechumeneTile catechumene={c} clickable />
            </Link>
          ) : (
            <CatechumeneTile catechumene={c} clickable={false} />
          )}
        </li>
      ))}
    </ul>
  );
}

export function CatechumeneTile({
  catechumene,
  clickable = true,
  footer
}: {
  catechumene: CatechumeneTileData;
  clickable?: boolean;
  footer?: ReactNode;
}) {
  const photoUrl = getCatechumenePhotoUrl(catechumene.photo_path, "small");
  const borderColor =
    catechumene.frat?.color_oklch?.trim() || DEFAULT_BORDER_COLOR;

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-2xl border-[3px] bg-card shadow-sm transition-shadow hover:shadow-md ${
        clickable ? "cursor-pointer" : ""
      }`}
      style={{ borderColor }}
    >
      <div className={TILE_PHOTO_BOX}>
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
          {catechumene.prenom} {catechumene.nom}
        </p>
        {catechumene.parcours_alpha?.trim() ? (
          <p className="truncate text-xs text-muted-foreground">
            Alpha : {catechumene.parcours_alpha.trim()}
          </p>
        ) : null}
      </div>
      {footer != null ? (
        <div className="shrink-0 border-t border-border/60 px-3 py-2">{footer}</div>
      ) : null}
    </article>
  );
}
