// app/api/referral/add/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Helper function to get only MEMBER users
async function getMemberUsers(): Promise<Set<string>> {
  try {
    const { data: authUsers, error } = await supabaseAdmin.auth.admin.listUsers();
    if (error) throw error;
    
    const memberUserIds = new Set<string>();
    
    authUsers?.users.forEach(u => {
      // ONLY include users with role "member"
      if (u.user_metadata?.role === "member") {
        memberUserIds.add(u.id);
      }
    });
    
    return memberUserIds;
  } catch (err) {
    console.error("Error fetching member users:", err);
    return new Set();
  }
}

export async function POST(req: Request) {
  try {
    const { user_id, parent_id } = await req.json();
    
    if (!user_id) {
      return NextResponse.json(
        { error: "user_id is required" },
        { status: 400 }
      );
    }

    // Get all member user IDs
    const memberUserIds = await getMemberUsers();
    
    // Check if the user being added is a member
    if (!memberUserIds.has(user_id)) {
      return NextResponse.json(
        { error: "Only users with role 'member' can be added to the referral tree" },
        { status: 400 }
      );
    }

    // If no parent_id, this is a ROOT member
    if (!parent_id) {
      // Insert as root member (no parent, root_parent_id is itself)
      const { data: newRow, error: insertError } = await supabaseAdmin
        .from("user_tree")
        .insert({
          user_id,
          parent_id: null, // No parent
          root_parent_id: user_id, // Root parent is itself
          position: null, // No position needed for root
        })
        .select()
        .single();

      if (insertError) {
        return NextResponse.json({ error: insertError.message }, { status: 500 });
      }

      return NextResponse.json({ 
        success: true, 
        row: newRow,
        message: "Root member created successfully" 
      });
    }

    // If parent_id exists, continue with existing logic for child members
    // 1️⃣ Check parent exists in auth.users AND is a member
    const { data: parentUser, error: parentUserError } =
      await supabaseAdmin.auth.admin.getUserById(parent_id);
    if (parentUserError || !parentUser) {
      return NextResponse.json(
        { error: "Parent user not found" },
        { status: 404 }
      );
    }
    
    // Check if parent is a member
    if (parentUser.user.user_metadata?.role !== "member") {
      return NextResponse.json(
        { error: "Parent must be a member to have referrals" },
        { status: 400 }
      );
    }

    // 2️⃣ Check if parent already has this user as child (duplicate prevention)
    const { data: existingRelation } = await supabaseAdmin
      .from("user_tree")
      .select("id")
      .eq("user_id", user_id)
      .maybeSingle();

    if (existingRelation) {
      return NextResponse.json(
        { error: "User already exists in the tree" },
        { status: 400 }
      );
    }

    // 3️⃣ Fetch current children of parent - ONLY COUNT MEMBER USERS
    const { data: children, error: childrenError } = await supabaseAdmin
      .from("user_tree")
      .select("user_id, position")
      .eq("parent_id", parent_id);

    if (childrenError) {
      return NextResponse.json(
        { error: childrenError.message },
        { status: 500 }
      );
    }

    // Filter children to only count MEMBER users
    const memberChildren = (children || []).filter(child => 
      memberUserIds.has(child.user_id)
    );
    
    if (memberChildren.length >= 2) {
      return NextResponse.json(
        { error: "This sponsor already has 2 members." },
        { status: 400 }
      );
    }

    // 4️⃣ Determine position (left/right) based on member children only
    let position: "left" | "right" = "left";
    if (memberChildren.some(c => c.position === "left")) position = "right";

    // 5️⃣ Determine root_parent_id
    const { data: parentRow } = await supabaseAdmin
      .from("user_tree")
      .select("root_parent_id")
      .eq("user_id", parent_id)
      .maybeSingle();

    // If parent is also a root (no parent_row found), use parent_id as root
    const root_parent_id = parentRow?.root_parent_id || parent_id;

    // 6️⃣ Insert new user into user_tree
    const { data: newRow, error: insertError } = await supabaseAdmin
      .from("user_tree")
      .insert({
        user_id,
        parent_id,
        root_parent_id,
        position,
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }

    return NextResponse.json({ 
      success: true, 
      row: newRow,
      message: "Child member added successfully" 
    });
  } catch (err) {
    console.error("Insert referral error:", err);
    return NextResponse.json({ error: "server error" }, { status: 500 });
  }
}