import Image from "next/image";
import { getCatechumenePhotoUrl } from "@/lib/storage";
import { CatechumeneLinkUserButton } from "@/components/catechumene/catechumene-link-user-button";
import { ArchiveTransitionButton } from "@/components/responsable/archive-transition-button";
import { NeophyteTransitionButton } from "@/components/responsable/neophyte-transition-button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { CatechumeneWithFrat } from "@/lib/catechumenes";

type Props = {
  catechumene: CatechumeneWithFrat;
  formatDate: (s: string | null) => string;
  isUserLinked: boolean;
  transition?: "to-neophyte" | "to-catechumene" | null;
  archiveAction?: "to-archive" | "restore" | null;
};

function Field({
  label,
  value,
  action,
  className = ""
}: {
  label: string;
  value: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  if (value == null || value === "") return null;
  return (
    <div className={className}>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 flex flex-wrap items-center gap-3 text-sm text-foreground">
        <span>{value}</span>
        {action}
      </dd>
    </div>
  );
}

export function CatechumeneDetail({
  catechumene,
  formatDate,
  isUserLinked,
  transition = null,
  archiveAction = null
}: Props) {
  const photoUrl = getCatechumenePhotoUrl(catechumene.photo_path, "large");
  const borderColor =
    catechumene.frat?.color_oklch?.trim() || "rgb(161 161 170)";

  return (
    <article
      className="overflow-hidden rounded-2xl border-2 bg-card shadow-sm"
      style={{ borderColor }}
    >
      <div className="border-b border-border/60 p-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <div className="mx-auto shrink-0 sm:mx-0">
            <div className="relative h-40 w-40 overflow-hidden rounded-2xl border border-border bg-muted">
              {photoUrl ? (
                <Image
                  src={photoUrl}
                  alt=""
                  fill
                  unoptimized
                  priority
                  className="object-cover"
                  sizes="160px"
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
          </div>
          <div className="min-w-0 flex-1">
            {catechumene.est_archive ? (
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Archivé
              </p>
            ) : null}
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              {catechumene.prenom} {catechumene.nom}
            </h1>
            {catechumene.frat ? (
              <p className="mt-1 flex items-center gap-2">
                <span
                  className="inline-block h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: catechumene.frat.color_oklch }}
                  aria-hidden
                />
                <span className="text-sm text-muted-foreground">
                  {catechumene.frat.name}
                </span>
              </p>
            ) : null}
          </div>
          <div className="mt-4 flex flex-col items-stretch gap-2 sm:mt-0 sm:items-end">
            <CatechumeneLinkUserButton
              catechumeneId={catechumene.id}
              email={catechumene.email ?? null}
              isLinked={isUserLinked}
            />
            {archiveAction ? (
              <ArchiveTransitionButton
                catechumeneId={catechumene.id}
                direction={archiveAction}
              />
            ) : null}
          </div>
        </div>
      </div>

      <dl className="grid gap-4 p-6 sm:grid-cols-2">
        <Field label="Email" value={catechumene.email ?? ""} />
        <Field label="Téléphone" value={catechumene.telephone ?? ""} />
        <Field label="Parcours Alpha" value={catechumene.parcours_alpha ?? ""} />
        <Field
          label="Date de naissance"
          value={formatDate(catechumene.date_naissance)}
        />
        <Field
          label="Date d'entrée en catéchuménat"
          value={formatDate(catechumene.date_entree_catechumenat)}
        />
        <Field
          label="Année de baptême prévisionnelle"
          value={catechumene.annee_bapteme_previsionnelle ?? ""}
        />
        <Field
          label="Date de baptême"
          value={formatDate(catechumene.date_bapteme)}
          action={
            transition ? (
              <NeophyteTransitionButton
                catechumeneId={catechumene.id}
                direction={transition}
              />
            ) : null
          }
        />
        <Field label="Aîné dans la foi" value={catechumene.aine_dans_la_foi ?? ""} />
        <Field
          label="Date rencontre individuelle"
          value={formatDate(catechumene.rencontre_individuelle_date)}
          className="sm:col-span-2"
        />
      </dl>

      {catechumene.rencontre_individuelle_texte?.trim() ? (
        <div className="border-t border-border/60 px-6 py-4">
          <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Rencontre individuelle (notes)
          </h2>
          <div className="mt-2">
            <MarkdownContent content={catechumene.rencontre_individuelle_texte} />
          </div>
        </div>
      ) : null}

      {catechumene.observations?.trim() ? (
        <div className="border-t border-border/60 px-6 py-4">
          <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Observations
          </h2>
          <div className="mt-2">
            <MarkdownContent content={catechumene.observations} />
          </div>
        </div>
      ) : null}
    </article>
  );
}
