import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Topbar } from "@/components/layout/topbar";
import { ResponsableDetail } from "@/components/responsable/responsable-detail";
import { getCurrentUserProfile } from "@/lib/auth/current-profile";
import { RESPONSABLE_SELECT, type Responsable } from "@/lib/responsables";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function formatDate(value: string | null): string {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    });
  } catch {
    return value;
  }
}

export default async function ResponsableEquipeDetailPage({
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
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/responsable/equipe"
            className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            ← Equipe
          </Link>
          <Link
            href={`/responsable/equipe/${id}/edit`}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-card px-4 text-sm font-medium text-muted-foreground shadow-sm transition hover:bg-muted"
          >
            Édition
          </Link>
        </div>

        <ResponsableDetail
          responsable={responsable}
          formatDate={formatDate}
        />
      </div>
    </main>
  );
}
