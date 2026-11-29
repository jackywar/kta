"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import type { Catechumene } from "@/lib/catechumenes";
import {
  CANDIDAT_SUIVI_STATUT_OPTIONS,
  formatProfilDisplayName,
  type ResponsableOption
} from "@/lib/catechumenes";
import { CatechumenePhotoField } from "@/components/admin/catechumene-photo-field";
import { DateInput } from "@/components/ui/date-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type FormValues = {
  nom: string;
  prenom: string;
  responsable_profile_id: string;
  candidat_suivi_statut: string;
  email: string;
  telephone: string;
  date_naissance: string;
  parcours_alpha: string;
  rencontre_individuelle_date: string;
  rencontre_individuelle_texte: string;
};

function toForm(c: Catechumene): FormValues {
  return {
    nom: c.nom ?? "",
    prenom: c.prenom ?? "",
    responsable_profile_id: c.responsable_profile_id ?? "",
    candidat_suivi_statut: c.candidat_suivi_statut ?? "",
    email: c.email ?? "",
    telephone: c.telephone ?? "",
    date_naissance: c.date_naissance ?? "",
    parcours_alpha: c.parcours_alpha ?? "",
    rencontre_individuelle_date: c.rencontre_individuelle_date ?? "",
    rencontre_individuelle_texte: c.rencontre_individuelle_texte ?? ""
  };
}

export function CandidatEditForm({
  candidat,
  responsables
}: {
  candidat: Catechumene;
  responsables: ResponsableOption[];
}) {
  const router = useRouter();
  const [values, setValues] = useState<FormValues>(() => toForm(candidat));
  const [isPending, startTransition] = useTransition();
  const [promotePending, setPromotePending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (key: keyof FormValues, value: string) =>
    setValues((v) => ({ ...v, [key]: value }));

  const canSubmit = useMemo(
    () => values.nom.trim().length > 0 && values.prenom.trim().length > 0,
    [values.nom, values.prenom]
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await fetch("/api/responsable/candidats/update", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: candidat.id,
          nom: values.nom.trim(),
          prenom: values.prenom.trim(),
          responsable_profile_id: values.responsable_profile_id.trim()
            ? values.responsable_profile_id.trim()
            : null,
          candidat_suivi_statut: values.candidat_suivi_statut.trim()
            ? values.candidat_suivi_statut.trim()
            : null,
          email: values.email.trim() || undefined,
          telephone: values.telephone.trim() || undefined,
          date_naissance: values.date_naissance.trim() || undefined,
          parcours_alpha: values.parcours_alpha.trim() || undefined,
          rencontre_individuelle_date:
            values.rencontre_individuelle_date.trim() || undefined,
          rencontre_individuelle_texte:
            values.rencontre_individuelle_texte.trim() || undefined
        })
      });

      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          (typeof data === "object" &&
            data &&
            "error" in data &&
            typeof (data as { error: unknown }).error === "string" &&
            (data as { error: string }).error) ||
          "Erreur lors de l'enregistrement.";
        setError(msg);
        return;
      }
      router.push(`/responsable/candidats/${candidat.id}`);
      router.refresh();
    });
  }

  async function handlePromote() {
    if (
      !confirm(
        "Basculer cette fiche en catéchumène ? Elle apparaîtra dans la liste des catéchumènes (plus dans les candidats)."
      )
    ) {
      return;
    }
    setError(null);
    setPromotePending(true);
    try {
      const res = await fetch("/api/responsable/candidats/promote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: candidat.id })
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          (typeof data === "object" &&
            data &&
            "error" in data &&
            typeof (data as { error: unknown }).error === "string" &&
            (data as { error: string }).error) ||
          "Échec du basculement.";
        setError(msg);
        return;
      }
      router.push(`/responsable/catechumenes/${candidat.id}`);
      router.refresh();
    } finally {
      setPromotePending(false);
    }
  }

  const inputClass =
    "h-11 w-full rounded-xl border border-border bg-card px-3 text-sm shadow-sm outline-none transition focus:border-ring focus:ring-4 focus:ring-ring/20";
  const labelClass = "text-sm font-medium text-foreground";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href={`/responsable/candidats/${candidat.id}`}
          className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          ← Retour
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={promotePending}
            onClick={handlePromote}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-muted px-4 text-sm font-medium text-foreground shadow-sm transition hover:bg-muted/80 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {promotePending ? "Basculement…" : "Basculer en catéchumène"}
          </button>
          <button
            type="submit"
            disabled={isPending || !canSubmit}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isPending ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-foreground">Photo</h2>
        <div className="mt-3">
          <CatechumenePhotoField
            catechumeneId={candidat.id}
            photoPath={candidat.photo_path}
            onPhotoChange={() => router.refresh()}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className={labelClass} htmlFor="e-nom">
              Nom
            </label>
            <input
              id="e-nom"
              type="text"
              value={values.nom}
              onChange={(e) => set("nom", e.target.value)}
              className={inputClass}
              required
            />
          </div>
          <div className="space-y-2">
            <label className={labelClass} htmlFor="e-prenom">
              Prénom
            </label>
            <input
              id="e-prenom"
              type="text"
              value={values.prenom}
              onChange={(e) => set("prenom", e.target.value)}
              className={inputClass}
              required
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className={labelClass} htmlFor="e-responsable">
            Responsable référent
          </label>
          <Select
            value={values.responsable_profile_id}
            onValueChange={(v) => set("responsable_profile_id", v)}
          >
            <SelectTrigger id="e-responsable">
              <SelectValue placeholder="Non assigné" />
            </SelectTrigger>
            <SelectContent>
              {responsables.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {formatProfilDisplayName(p)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className={labelClass} htmlFor="e-statut">
            Statut de suivi
          </label>
          <Select
            value={values.candidat_suivi_statut}
            onValueChange={(v) => set("candidat_suivi_statut", v)}
          >
            <SelectTrigger id="e-statut">
              <SelectValue placeholder="Aucun statut" />
            </SelectTrigger>
            <SelectContent>
              {CANDIDAT_SUIVI_STATUT_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.emoji} {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <label className={labelClass} htmlFor="e-email">
            Email
          </label>
          <input
            id="e-email"
            type="email"
            value={values.email}
            onChange={(e) => set("email", e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <label className={labelClass} htmlFor="e-telephone">
            Téléphone
          </label>
          <input
            id="e-telephone"
            type="tel"
            value={values.telephone}
            onChange={(e) => set("telephone", e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <label className={labelClass} htmlFor="e-parcours-alpha">
            Parcours Alpha
          </label>
          <input
            id="e-parcours-alpha"
            type="text"
            value={values.parcours_alpha}
            onChange={(e) => set("parcours_alpha", e.target.value)}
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

        <div className="space-y-2">
          <label className={labelClass} htmlFor="e-rencontre-date">
            Date rencontre individuelle
          </label>
          <DateInput
            id="e-rencontre-date"
            value={values.rencontre_individuelle_date}
            onChange={(value) => set("rencontre_individuelle_date", value)}
            className={inputClass}
          />
        </div>

        <div className="space-y-2">
          <label className={labelClass} htmlFor="e-rencontre-texte">
            Rencontre individuelle (notes)
          </label>
          <Textarea
            id="e-rencontre-texte"
            value={values.rencontre_individuelle_texte}
            onChange={(e) =>
              set("rencontre_individuelle_texte", e.target.value)
            }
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
