import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Topbar } from "@/components/layout/topbar";
import { ResponsableTilesWithFilter } from "@/components/responsable/responsable-tiles";
import { getCurrentUserProfile } from "@/lib/auth/current-profile";
import {
  RESPONSABLE_TILE_SELECT,
  type ResponsableTileData
} from "@/lib/responsables";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Equipe | KTA"
};

export default async function ResponsableEquipePage() {
  const { user, profile } = await getCurrentUserProfile();

  if (!user) redirect("/login");
  if (!profile || profile.role !== "responsable") redirect("/");

  const supabase = await createSupabaseServerClient();

  const { data: responsables, error } = await supabase
    .from("profiles")
    .select(RESPONSABLE_TILE_SELECT)
    .eq("role", "responsable")
    .is("disabled_at", null)
    .order("first_name")
    .order("last_name")
    .order("email");

  if (error) throw new Error(error.message);

  const { data: fratLinks, error: fratLinksError } = await supabase
    .from("frat_responsables")
    .select(
      `
      profile_id,
      frat:frats (
        id,
        name,
        color_oklch
      )
    `
    );

  if (fratLinksError) throw new Error(fratLinksError.message);

  const fratsByProfileId = new Map<
    string,
    ResponsableTileData["frats"]
  >();

  for (const link of fratLinks ?? []) {
    const profileId = link.profile_id as string;
    const frat = link.frat as
      | { id: string; name: string; color_oklch: string }
      | { id: string; name: string; color_oklch: string }[]
      | null;

    const fratRow = Array.isArray(frat) ? frat[0] : frat;
    if (!fratRow) continue;

    const current = fratsByProfileId.get(profileId) ?? [];
    if (!current.some((item) => item.id === fratRow.id)) {
      current.push({
        id: fratRow.id,
        name: fratRow.name,
        color_oklch: fratRow.color_oklch
      });
    }
    fratsByProfileId.set(profileId, current);
  }

  const list = ((responsables ?? []) as unknown as Omit<
    ResponsableTileData,
    "frats"
  >[]).map((responsable) => ({
    ...responsable,
    frats: fratsByProfileId.get(responsable.id) ?? []
  }));

  return (
    <main className="min-h-screen bg-muted">
      <Topbar />
      <div className="mx-auto max-w-5xl space-y-8 px-4 py-10">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight">Equipe</h1>
          <p className="text-sm text-muted-foreground">
            Les responsables de l&apos;équipe.
          </p>
        </header>

        <ResponsableTilesWithFilter responsables={list} />
      </div>
    </main>
  );
}
