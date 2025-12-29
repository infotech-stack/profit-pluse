import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parent_id = body?.parent_id;
    const is_admin = body?.is_admin || false;

    // If admin, return total count of all users
    if (is_admin) {
      const { data, error, count } = await supabaseAdmin
        .from("user_tree")
        .select("id", { count: "exact" });

      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      return NextResponse.json({ 
        count: count ?? (Array.isArray(data) ? data.length : 0),
        is_admin: true 
      });
    }

    // Original functionality for non-admin users
    if (!parent_id) return NextResponse.json({ error: "parent_id required" }, { status: 400 });

    const { data, error, count } = await supabaseAdmin
      .from("user_tree")
      .select("id", { count: "exact" })
      .eq("parent_id", parent_id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json({ 
      count: count ?? (Array.isArray(data) ? data.length : 0),
      is_admin: false 
    });
  } catch (e) {
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}