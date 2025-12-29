import { createSupabaseAdminClient } from "@/src/lib/supabase-server";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: userId } = await context.params;  // <-- must await

  const supabase = createSupabaseAdminClient();

  // Validate UUID
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(userId)) {
    console.error("Invalid UUID:", userId);
    return Response.json({ inviterName: null });
  }

  const { data, error } = await supabase.auth.admin.getUserById(userId);

  if (error || !data?.user) {
    return Response.json({ inviterName: null });
  }

  return Response.json({
    inviterName:
      data.user.user_metadata?.full_name ??
      data.user.user_metadata?.name ??
      null,
  });
}
