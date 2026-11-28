import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CatechumeneAttendanceAdd } from "@/components/catechumene/catechumene-attendance-add";
import { CatechumeneAttendanceRead } from "@/components/catechumene/catechumene-attendance-read";
import { Topbar } from "@/components/layout/topbar";
import { CatechumeneDetail } from "@/components/responsable/catechumene-detail";
import { getCurrentUserProfile } from "@/lib/auth/current-profile";
import {
  getCatechumeneCategory,
  type CatechumeneWithFrat
} from "@/lib/catechumenes";
import { loadCatechumeneAttendanceBundle } from "@/lib/catechumene-attendance-bundle";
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

export default async function ResponsableNeophyteDetailPage({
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
    .from("catechumenes")
    .select(
      `
      *,
      frat:frats (
        id,
        name,
        color_oklch
      )
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!row) notFound();

  const neophyte = row as unknown as CatechumeneWithFrat;
  const category = getCatechumeneCategory(neophyte);
  if (category === "archive") redirect(`/responsable/archives/${id}`);
  if (category === "candidat") redirect(`/responsable/candidats/${id}`);
  if (category === "catechumene") {
    redirect(`/responsable/catechumenes/${id}`);
  }

  const { isUserLinked, events, attendances } =
    await loadCatechumeneAttendanceBundle(supabase, id);

  return (
    <main className="min-h-screen bg-muted">
      <Topbar />
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/responsable/neophytes"
            className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            ← Néophytes
          </Link>
          <Link
            href={`/responsable/neophytes/${id}/edit`}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-card px-4 text-sm font-medium text-muted-foreground shadow-sm transition hover:bg-muted"
          >
            Édition
          </Link>
        </div>

        <CatechumeneDetail
          catechumene={neophyte}
          formatDate={formatDate}
          isUserLinked={isUserLinked}
          transition="to-catechumene"
          archiveAction="to-archive"
        />

        <CatechumeneAttendanceRead
          catechumeneId={id}
          events={events}
          attendances={attendances}
        />

        <div className="flex justify-end">
          <CatechumeneAttendanceAdd
            catechumeneId={id}
            events={events}
            attendances={attendances}
          />
        </div>
      </div>
    </main>
  );
}
