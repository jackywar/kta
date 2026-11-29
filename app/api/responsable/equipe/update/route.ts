import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const bodySchema = z.object({
  id: z.string().uuid(),
  first_name: z.string().trim().optional().nullable(),
  last_name: z.string().trim().optional().nullable(),
  telephone: z.string().trim().optional().nullable(),
  date_naissance: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .nullable()
});

export async function POST(req: Request) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { session }
  } = await supabase.auth.getSession();

  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: me, error: meError } = await supabase
    .from("profiles")
    .select("id, role")
    .eq("id", session.user.id)
    .maybeSingle();

  if (meError || !me || me.role !== "responsable") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const json = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid body", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const admin = createSupabaseAdminClient();
  const { data: target, error: targetError } = await admin
    .from("profiles")
    .select("id, role")
    .eq("id", parsed.data.id)
    .maybeSingle();

  if (targetError || !target) {
    return NextResponse.json(
      { error: targetError?.message ?? "Responsable introuvable" },
      { status: targetError ? 500 : 404 }
    );
  }

  if (target.role !== "responsable") {
    return NextResponse.json(
      { error: "Seuls les profils responsables peuvent être modifiés ici." },
      { status: 403 }
    );
  }

  const updatePayload: {
    first_name?: string | null;
    last_name?: string | null;
    telephone?: string | null;
    date_naissance?: string | null;
  } = {};

  if ("first_name" in parsed.data) {
    updatePayload.first_name =
      parsed.data.first_name && parsed.data.first_name.length > 0
        ? parsed.data.first_name
        : null;
  }

  if ("last_name" in parsed.data) {
    updatePayload.last_name =
      parsed.data.last_name && parsed.data.last_name.length > 0
        ? parsed.data.last_name
        : null;
  }

  if ("telephone" in parsed.data) {
    updatePayload.telephone =
      parsed.data.telephone && parsed.data.telephone.length > 0
        ? parsed.data.telephone
        : null;
  }

  if ("date_naissance" in parsed.data) {
    updatePayload.date_naissance =
      parsed.data.date_naissance && parsed.data.date_naissance.length > 0
        ? parsed.data.date_naissance
        : null;
  }

  const { error: updateError } = await admin
    .from("profiles")
    .update(updatePayload)
    .eq("id", parsed.data.id)
    .eq("role", "responsable");

  if (updateError) {
    return NextResponse.json(
      { error: updateError.message ?? "Failed to update responsable" },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
