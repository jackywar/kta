import type { SupabaseClient } from "@supabase/supabase-js";
import type { Event } from "@/lib/events";
import type { EventAttendance } from "@/lib/event-attendances";

const EVENT_SELECT = "id, date, libelle";
const ATTENDANCE_SELECT =
  "event_id, catechumene_id, absence_justifiee, justificatif";

/** Fenêtre pour le sélecteur « ajouter une présence » (évite de charger tout l'historique). */
const RECENT_EVENTS_MONTHS = 24;

export type CatechumeneAttendanceBundle = {
  isUserLinked: boolean;
  events: Pick<Event, "id" | "date" | "libelle">[];
  attendances: Pick<
    EventAttendance,
    "event_id" | "absence_justifiee" | "justificatif"
  >[];
};

function isoDateMonthsAgo(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Charge en parallèle profil lié + présences + events récents.
 * Complète les events référencés par une présence mais hors fenêtre (historique).
 */
export async function loadCatechumeneAttendanceBundle(
  supabase: SupabaseClient,
  catechumeneId: string
): Promise<CatechumeneAttendanceBundle> {
  const since = isoDateMonthsAgo(RECENT_EVENTS_MONTHS);

  const [linkedResult, eventsResult, attendanceResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("id")
      .eq("role", "catechumene")
      .eq("catechumene_id", catechumeneId)
      .maybeSingle(),
    supabase
      .from("events")
      .select(EVENT_SELECT)
      .gte("date", since)
      .order("date", { ascending: false }),
    supabase
      .from("event_attendances")
      .select(ATTENDANCE_SELECT)
      .eq("catechumene_id", catechumeneId)
  ]);

  if (linkedResult.error && linkedResult.error.code !== "PGRST116") {
    throw new Error(linkedResult.error.message);
  }
  if (eventsResult.error) throw new Error(eventsResult.error.message);
  if (attendanceResult.error) throw new Error(attendanceResult.error.message);

  const attendances = (attendanceResult.data ?? []) as unknown as Pick<
    EventAttendance,
    "event_id" | "absence_justifiee" | "justificatif"
  >[];

  const eventsById = new Map<string, Pick<Event, "id" | "date" | "libelle">>();
  for (const e of (eventsResult.data ?? []) as unknown as Pick<
    Event,
    "id" | "date" | "libelle"
  >[]) {
    eventsById.set(e.id, e);
  }

  const missingIds = [
    ...new Set(
      attendances
        .map((a) => a.event_id)
        .filter((id): id is string => Boolean(id) && !eventsById.has(id))
    )
  ];

  if (missingIds.length > 0) {
    const { data: extra, error: extraError } = await supabase
      .from("events")
      .select(EVENT_SELECT)
      .in("id", missingIds);
    if (extraError) throw new Error(extraError.message);
    for (const e of (extra ?? []) as unknown as Pick<
      Event,
      "id" | "date" | "libelle"
    >[]) {
      eventsById.set(e.id, e);
    }
  }

  const events = [...eventsById.values()].sort((a, b) =>
    (b.date ?? "").localeCompare(a.date ?? "")
  );

  return {
    isUserLinked: Boolean(linkedResult.data),
    events,
    attendances
  };
}
