import { NextResponse } from "next/server";
import { z } from "zod";
import { removeResponsablePhotoFiles } from "@/lib/responsable-photo-storage";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const bodySchema = z.object({
  responsable_id: z.string().uuid()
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
  const { data: row, error: rowError } = await admin
    .from("profiles")
    .select("id, role, photo_path")
    .eq("id", parsed.data.responsable_id)
    .maybeSingle();

  if (rowError || !row || row.role !== "responsable") {
    return NextResponse.json(
      { error: rowError?.message ?? "Responsable introuvable" },
      { status: rowError ? 500 : 404 }
    );
  }

  const previousPath = row.photo_path as string | null;

  const { error: updateError } = await admin
    .from("profiles")
    .update({ photo_path: null })
    .eq("id", parsed.data.responsable_id)
    .eq("role", "responsable");

  if (updateError) {
    return NextResponse.json(
      { error: updateError.message ?? "Failed to remove photo" },
      { status: 500 }
    );
  }

  await removeResponsablePhotoFiles(admin, previousPath);

  return NextResponse.json({ ok: true }, { status: 200 });
}
