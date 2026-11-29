import Image from "next/image";
import { responsableDisplayName, type Responsable } from "@/lib/responsables";
import { getResponsablePhotoUrl } from "@/lib/storage";

type Props = {
  responsable: Responsable;
  formatDate: (value: string | null) => string;
};

function Field({
  label,
  value
}: {
  label: string;
  value: React.ReactNode;
}) {
  if (value == null || value === "") return null;

  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-foreground">{value}</dd>
    </div>
  );
}

export function ResponsableDetail({ responsable, formatDate }: Props) {
  const photoUrl = getResponsablePhotoUrl(responsable.photo_path, "large");

  return (
    <article className="overflow-hidden rounded-2xl border-2 border-border bg-card shadow-sm">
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
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              {responsableDisplayName(responsable)}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">Responsable</p>
          </div>
        </div>
      </div>

      <dl className="grid gap-4 p-6 sm:grid-cols-2">
        <Field label="Email" value={responsable.email} />
        <Field label="Téléphone" value={responsable.telephone ?? ""} />
        <Field
          label="Date de naissance"
          value={formatDate(responsable.date_naissance)}
        />
      </dl>
    </article>
  );
}
