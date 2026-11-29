"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { ResponsablePhotoField } from "@/components/responsable/responsable-photo-field";
import { DateInput } from "@/components/ui/date-input";
import type { Responsable } from "@/lib/responsables";

type FormValues = {
  first_name: string;
  last_name: string;
  email: string;
  telephone: string;
  date_naissance: string;
};

function responsableToForm(responsable: Responsable): FormValues {
  return {
    first_name: responsable.first_name ?? "",
    last_name: responsable.last_name ?? "",
    email: responsable.email,
    telephone: responsable.telephone ?? "",
    date_naissance: responsable.date_naissance ?? ""
  };
}

export function ResponsableEditForm({
  responsable,
  backHref
}: {
  responsable: Responsable;
  backHref: string;
}) {
  const router = useRouter();
  const [values, setValues] = useState<FormValues>(() =>
    responsableToForm(responsable)
  );
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof FormValues, value: string) =>
    setValues((current) => ({ ...current, [key]: value }));

  const canSubmit = useMemo(
    () =>
      values.first_name.trim().length > 0 || values.last_name.trim().length > 0,
    [values.first_name, values.last_name]
  );

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      const response = await fetch("/api/responsable/equipe/update", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: responsable.id,
          first_name: values.first_name.trim() || undefined,
          last_name: values.last_name.trim() || undefined,
          telephone: values.telephone.trim() || undefined,
          date_naissance: values.date_naissance.trim() || undefined
        })
      });

      const data: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message =
          (typeof data === "object" &&
            data &&
            "error" in data &&
            typeof (data as { error: unknown }).error === "string" &&
            (data as { error: string }).error) ||
          "Erreur lors de l'enregistrement.";
        setError(message);
        return;
      }

      router.push(backHref);
      router.refresh();
    });
  }

  const inputClass =
    "h-11 w-full rounded-xl border border-border bg-card px-3 text-sm shadow-sm outline-none transition focus:border-ring focus:ring-4 focus:ring-ring/20";
  const labelClass = "text-sm font-medium text-foreground";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          href={backHref}
          className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          ← Retour
        </Link>
        <button
          type="submit"
          disabled={isPending || !canSubmit}
          className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? "Enregistrement…" : "Enregistrer"}
        </button>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-foreground">Photo</h2>
        <div className="mt-3">
          <ResponsablePhotoField
            responsableId={responsable.id}
            photoPath={responsable.photo_path}
            onPhotoChange={() => router.refresh()}
          />
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className={labelClass} htmlFor="e-first-name">
              Prénom
            </label>
            <input
              id="e-first-name"
              type="text"
              value={values.first_name}
              onChange={(event) => set("first_name", event.target.value)}
              className={inputClass}
            />
          </div>
          <div className="space-y-2">
            <label className={labelClass} htmlFor="e-last-name">
              Nom
            </label>
            <input
              id="e-last-name"
              type="text"
              value={values.last_name}
              onChange={(event) => set("last_name", event.target.value)}
              className={inputClass}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className={labelClass} htmlFor="e-email">
            Email
          </label>
          <input
            id="e-email"
            type="email"
            value={values.email}
            readOnly
            disabled
            className={`${inputClass} cursor-not-allowed opacity-70`}
          />
          <p className="text-xs text-muted-foreground">
            L&apos;adresse email correspond au compte et n&apos;est pas modifiable ici.
          </p>
        </div>

        <div className="space-y-2">
          <label className={labelClass} htmlFor="e-telephone">
            Téléphone
          </label>
          <input
            id="e-telephone"
            type="tel"
            value={values.telephone}
            onChange={(event) => set("telephone", event.target.value)}
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <label className={labelClass} htmlFor="e-date-naissance">
            Date de naissance
          </label>
          <DateInput
            id="e-date-naissance"
            value={values.date_naissance}
            onChange={(value) => set("date_naissance", value)}
            className={inputClass}
          />
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      ) : null}
    </form>
  );
}
