import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Topbar } from "@/components/layout/topbar";
import { CatechumeneDetail } from "@/components/responsable/catechumene-detail";
import { CatechumeneAttendanceRead } from "@/components/catechumene/catechumene-attendance-read";
import { CatechumeneAttendanceAdd } from "@/components/catechumene/catechumene-attendance-add";
import { getCurrentUserProfile } from "@/lib/auth/current-profile";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  getCatechumeneCategory,
  type CatechumeneWithFrat
} from "@/lib/catechumenes";
import { loadCatechumeneAttendanceBundle } from "@/lib/catechumene-attendance-bundle";
import type { EventAttendance } from "@/lib/event-attendances";

function formatDate(s: string | null): string {
  if (!s) return "—";
  try {
    return new Date(s).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    });
  } catch {
    return s;
  }
}

export default async function ResponsableCatechumeneDetailPage({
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

  const catechumene = row as unknown as CatechumeneWithFrat;
  const category = getCatechumeneCategory(catechumene);
  if (category === "archive") {
    redirect(`/responsable/archives/${id}`);
  }
  if (category === "candidat") {
    redirect(`/responsable/candidats/${id}`);
  }
  if (category === "neophyte") {
    redirect(`/responsable/neophytes/${id}`);
  }

  const { isUserLinked, events, attendances } =
    await loadCatechumeneAttendanceBundle(supabase, id);

  return (
    <main className="min-h-screen bg-muted">
      <Topbar />
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/responsable/catechumenes"
            className="text-sm font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            ← Catéchumènes
          </Link>
          <Link
            href={`/responsable/catechumenes/${id}/edit`}
            className="inline-flex h-10 items-center justify-center rounded-xl border border-border bg-card px-4 text-sm font-medium text-muted-foreground shadow-sm transition hover:bg-muted"
          >
            Édition
          </Link>
        </div>

        <CatechumeneDetail
          catechumene={catechumene}
          formatDate={formatDate}
          isUserLinked={isUserLinked}
          transition={catechumene.date_bapteme ? "to-neophyte" : null}
          archiveAction={catechumene.frat_id ? null : "to-archive"}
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
            attendances={attendances as Pick<EventAttendance, "event_id">[]}
          />
        </div>
      </div>
    </main>
  );
}
