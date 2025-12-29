// app/api/admin/users/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Types
interface User {
  id: string;
  email?: string;
  phone?: string;
  user_metadata?: {
    role: string;
    full_name?: string;
    is_suspended?:boolean;
    suspended_at?:string;
  };
  created_at: string;
  last_sign_in_at?: string;
}

interface EnrichedUser {
  id: string;
  name: string;
  email: string;
  phone_number: string;
  role: string;
  created_at: string;
  user_status: "active" | "inactive";
  status?: string;
  statistics: {
    total_orders: number;
    delivered_count: number;
  };
  is_suspended?: boolean;
  suspended_at?: string;
}

interface Driver {
  id: string;
  name: string;
  phone: string;
  created_at: string;
}

/* ----------------------------------
Constants & Configuration
----------------------------------- */
const DEFAULT_LIMIT = 10;
const INACTIVITY_DAYS = 30;

/* ----------------------------------
Supabase Client
----------------------------------- */
const getSupabase = () => {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
};

/* ----------------------------------
Auth Middleware
----------------------------------- */
async function verifyAdminAccess(request: NextRequest) {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader) return { error: "Unauthorized", status: 401 };

  const token = authHeader.replace("Bearer ", "");
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return { error: "Invalid token", status: 401 };
  }

  if (data.user.user_metadata?.role !== "admin") {
    return { error: "Admin access required", status: 403 };
  }

  return { supabase };
}

/* ----------------------------------
Helper Functions
----------------------------------- */
async function getOrderStats(supabase: any, userId: string, role: string) {
  if (role === "admin") return { total_orders: 0, delivered_count: 0 };

  const table = role === "driver" ? "driver_assignments" : "orders";
  const column = role === "customer" ? "user_id" : 
                 role === "member" ? "member_id" : "driver_id";

  const [{ count: total }, { count: delivered }] = await Promise.all([
    supabase.from(table).select("id", { count: "exact", head: true }).eq(column, userId),
    supabase.from(table).select("id", { count: "exact", head: true })
      .eq(column, userId)
      .eq("status", "delivered")
  ]);

  return { 
    total_orders: total || 0, 
    delivered_count: delivered || 0 
  };
}

async function getUserStatus(supabase: any, userId: string): Promise<"active" | "inactive"> {
  const { data } = await supabase.auth.admin.getUserById(userId);
  if (!data.user) return "inactive";

  const lastSignIn = new Date(data.user.last_sign_in_at || 0);
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - INACTIVITY_DAYS);

  return lastSignIn >= cutoffDate ? "active" : "inactive";
}

async function getCurrentDriverStatus(supabase: any, driverId: string) {
  const { data } = await supabase
    .from("driver_assignments")
    .select("status")
    .eq("driver_id", driverId)
    .order("updated_at", { ascending: false })
    .limit(1);

  return data?.[0]?.status || "idle";
}

/* ----------------------------------
User Enrichment
----------------------------------- */
async function enrichAuthUser(supabase: any, user: User): Promise<EnrichedUser> {
  const role = user.user_metadata?.role || "customer";
  const [userStatus, orderStats] = await Promise.all([
    getUserStatus(supabase, user.id),
    getOrderStats(supabase, user.id, role)
  ]);

  const baseData: EnrichedUser = {
    id: user.id,
    name: user.user_metadata?.full_name || "",
    email: user.email || "",
    phone_number: user.phone || "",
    role,
    created_at: user.created_at,
    user_status: userStatus,
    statistics: orderStats
  };

  // Driver-specific enrichment
  if (role === "driver") {
    const { data: driverData } = await supabase
      .from("drivers")
      .select("name, phone, is_suspended, suspended_at")
      .eq("id", user.id)
      .single();

    if (driverData) {
      const currentStatus = await getCurrentDriverStatus(supabase, user.id);
      return {
        ...baseData,
        phone_number: driverData.phone || user.phone || "",
        name: driverData.name || user.user_metadata?.full_name || "",
        status: currentStatus,
        is_suspended: driverData.is_suspended || false,
        suspended_at: driverData.suspended_at || null
      };
    }
  }

  // For non-drivers, check suspension status in user_metadata
  const isSuspended = user.user_metadata?.is_suspended || false;
  const suspendedAt = user.user_metadata?.suspended_at;

  return {
    ...baseData,
    is_suspended: isSuspended,
    suspended_at: suspendedAt
  };
}

async function enrichDriver(supabase: any, driver: Driver): Promise<EnrichedUser> {
  const [userStatus, orderStats, currentStatus] = await Promise.all([
    getUserStatus(supabase, driver.id),
    getOrderStats(supabase, driver.id, "driver"),
    getCurrentDriverStatus(supabase, driver.id)
  ]);

  // Get suspension status
  const { data: driverData } = await supabase
    .from("drivers")
    .select("is_suspended, suspended_at")
    .eq("id", driver.id)
    .single();

  return {
    id: driver.id,
    name: driver.name,
    email: "",
    phone_number: driver.phone,
    role: "driver",
    created_at: driver.created_at,
    user_status: userStatus,
    status: currentStatus,
    statistics: orderStats,
    is_suspended: driverData?.is_suspended || false,
    suspended_at: driverData?.suspended_at || null
  };
}

/* ----------------------------------
Fetch Functions
----------------------------------- */
async function fetchAuthUsers(supabase: any, role: string, search: string): Promise<User[]> {
  const { data: authData } = await supabase.auth.admin.listUsers();
  if (!authData.users) return [];

  let users = authData.users;

  // Role filter
  if (role !== "all") {
    users = users.filter((user: { user_metadata: { role: string; }; }) => {
      const userRole = user.user_metadata?.role || "customer";
      if (role === "customer") {
        return userRole === "customer" || !user.user_metadata?.role;
      }
      return userRole === role;
    });
  }

  // Search filter
  if (search) {
    const searchLower = search.toLowerCase();
    users = users.filter((user: { email: string; phone: string | string[]; user_metadata: { full_name: string; }; }) =>
      user.email?.toLowerCase().includes(searchLower) ||
      user.phone?.includes(search) ||
      user.user_metadata?.full_name?.toLowerCase().includes(searchLower)
    );
  }

  return users;
}

async function fetchDrivers(supabase: any, search: string): Promise<Driver[]> {
  let query = supabase.from("drivers").select("*");
  
  if (search) {
    query = query.or(`name.ilike.%${search}%,phone.ilike.%${search}%`);
  }

  const { data } = await query;
  return data || [];
}

/* ----------------------------------
Stats Calculation
----------------------------------- */
function calculateStats(authUsers: User[], drivers: Driver[]) {
  const authStats = {
    total_admins: authUsers.filter(u => u.user_metadata?.role === "admin").length,
    total_customers: authUsers.filter(u => 
      u.user_metadata?.role === "customer" || !u.user_metadata?.role
    ).length,
    total_members: authUsers.filter(u => u.user_metadata?.role === "member").length,
    total_auth_drivers: authUsers.filter(u => u.user_metadata?.role === "driver").length
  };

  return {
    total_users: authUsers.length + drivers.length,
    ...authStats,
    total_drivers: authStats.total_auth_drivers + drivers.length
  };
}

/* ----------------------------------
Main GET Handler
----------------------------------- */
export async function GET(request: NextRequest) {
  try {
    const auth = await verifyAdminAccess(request);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { supabase } = auth;
    const { searchParams } = new URL(request.url);
    
    const page = Number(searchParams.get("page") || 1);
    const limit = Number(searchParams.get("limit") || DEFAULT_LIMIT);
    const role = searchParams.get("role") || "all";
    const search = (searchParams.get("search") || "").toLowerCase();

    // Fetch data based on role
    let users: EnrichedUser[] = [];
    let total = 0;
    let stats = {};

    if (role === "driver") {
      // Fetch only drivers from public.drivers table
      const drivers = await fetchDrivers(supabase, search);
      total = drivers.length;
      
      const startIdx = (page - 1) * limit;
      const endIdx = startIdx + limit;
      const paginatedDrivers = drivers.slice(startIdx, endIdx);
      
      users = await Promise.all(
        paginatedDrivers.map(driver => enrichDriver(supabase, driver))
      );
      
      stats = { total_drivers: total };
      
    } else if (role === "all") {
      // Fetch both auth users and drivers
      const [authUsers, drivers] = await Promise.all([
        fetchAuthUsers(supabase, "all", search),
        fetchDrivers(supabase, search)
      ]);

      // Combine and sort by created_at
      const enrichedAuthUsers = await Promise.all(
        authUsers.map(user => enrichAuthUser(supabase, user))
      );
      
      const enrichedDrivers = await Promise.all(
        drivers.map(driver => enrichDriver(supabase, driver))
      );
      
      const allUsers = [...enrichedAuthUsers, ...enrichedDrivers].sort((a, b) => 
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      total = allUsers.length;
      const startIdx = (page - 1) * limit;
      const endIdx = startIdx + limit;
      users = allUsers.slice(startIdx, endIdx);
      
      stats = calculateStats(authUsers, drivers);
      
    } else {
      // Fetch only auth users for specific role
      const authUsers = await fetchAuthUsers(supabase, role, search);
      total = authUsers.length;
      
      const startIdx = (page - 1) * limit;
      const endIdx = startIdx + limit;
      const paginatedUsers = authUsers.slice(startIdx, endIdx);
      
      users = await Promise.all(
        paginatedUsers.map(user => enrichAuthUser(supabase, user))
      );
      
      stats = { [`total_${role}`]: total };
    }

    return NextResponse.json({
      success: true,
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      },
      filters: { role, search },
      stats
    });

  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* ----------------------------------
SUSPEND User Handler (POST)
----------------------------------- */
export async function POST(request: NextRequest) {
  try {
    const auth = await verifyAdminAccess(request);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { supabase } = auth;
    const body = await request.json();
    const { userId, role, suspend } = body;

    if (!userId || typeof suspend !== "boolean") {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const currentTime = new Date().toISOString();

    if (role === "driver") {
      // Update driver in public.drivers table
      const { error } = await supabase
        .from("drivers")
        .update({
          is_suspended: suspend,
          suspended_at: suspend ? currentTime : null,
          updated_at: currentTime
        })
        .eq("id", userId);

      if (error) {
        console.error(error);
        return NextResponse.json(
          { error: "Failed to update driver status" },
          { status: 400 }
        );
      }

      // Also update user metadata for consistency
      const { data: user } = await supabase.auth.admin.getUserById(userId);
      if (user?.user) {
        const metadata = user.user.user_metadata || {};
        await supabase.auth.admin.updateUserById(userId, {
          user_metadata: {
            ...metadata,
            is_suspended: suspend,
            suspended_at: suspend ? currentTime : null
          }
        });
      }

    } else {
      // For customer/member/admin, update user metadata
      const { data: user } = await supabase.auth.admin.getUserById(userId);
      if (!user?.user) {
        return NextResponse.json(
          { error: "User not found" },
          { status: 404 }
        );
      }

      const metadata = user.user.user_metadata || {};
      const { error } = await supabase.auth.admin.updateUserById(userId, {
        user_metadata: {
          ...metadata,
          is_suspended: suspend,
          suspended_at: suspend ? currentTime : null
        }
      });

      if (error) {
        console.error(error);
        return NextResponse.json(
          { error: "Failed to update user status" },
          { status: 400 }
        );
      }
    }

    // If suspending, also log the action
    if (suspend) {
      await supabase
        .from("admin_actions")
        .insert({
          admin_id: (await supabase.auth.getUser()).data.user?.id,
          action: "SUSPEND_USER",
          target_id: userId,
          target_role: role,
          details: { suspended_at: currentTime },
          created_at: currentTime
        });
    }

    return NextResponse.json({
      success: true,
      message: `User ${suspend ? "suspended" : "activated"} successfully`,
      data: {
        user_id: userId,
        is_suspended: suspend,
        suspended_at: suspend ? currentTime : null
      }
    });

  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}