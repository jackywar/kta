import { notFound, redirect } from "next/navigation";
import { Topbar } from "@/components/layout/topbar";
import { ResponsableEditForm } from "@/components/responsable/responsable-edit-form";
import { getCurrentUserProfile } from "@/lib/auth/current-profile";
import {
  RESPONSABLE_SELECT,
  responsableDisplayName,
  type Responsable
} from "@/lib/responsables";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function ResponsableEquipeEditPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, profile } = await getCurrentUserProfile();

  if (!user) redirect("/login");
  if (!profile || profile.role !== "responsable") redirect("/");

  const supabase = await createSupabaseServerClient();

  const { data: row, error } = await supabase
    .from("profiles")
    .select(RESPONSABLE_SELECT)
    .eq("id", id)
    .eq("role", "responsable")
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!row) notFound();

  const responsable = row as unknown as Responsable;

  return (
    <main className="min-h-screen bg-muted">
      <Topbar />
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Modifier {responsableDisplayName(responsable)}
          </h1>
          <p className="text-sm text-muted-foreground">
            Édition des informations du responsable.
          </p>
        </header>

        <ResponsableEditForm
          responsable={responsable}
          backHref={`/responsable/equipe/${id}`}
        />
      </div>
    </main>
  );
}
