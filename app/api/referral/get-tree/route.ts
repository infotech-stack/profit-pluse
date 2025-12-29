// app/api/admin/get-tree-enhanced/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// --- SUPABASE CLIENT ---
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// --- TYPE DEFINITIONS ---
type TreeRow = {
  id: string;
  user_id: string;
  parent_id: string | null;
  root_parent_id: string | null;
  position: string | null;
  created_at: string | null;
};

type UserInfo = {
  name: string;
  email: string;
  role?: string;
  phone?: string;
};

type MemberStats = {
  user_id: string;
  personal_bv: number;           // BV from member's own sales
  personal_cv: number;           // CV from member's own sales
  team_bv: number;               // ✅ FIXED: Downline BV ONLY (not including personal)
  left_team_bv: number;          // Current BV in left leg
  right_team_bv: number;         // Current BV in right leg
  left_carry_bv: number;         // Carry forward from left leg
  right_carry_bv: number;        // Carry forward from right leg
  total_left_bv: number;         // Current + carry forward left
  total_right_bv: number;        // Current + carry forward right
  matched_bv: number;            // Simulated Matched BV for current period
  direct_referrals: number;
  team_size: number;
  medal_level: string;
  medal_color: string;
  
  // ✅ FIXED: Clear income separation
  binary_income_paid: number;    // Last paid binary income
  binary_income_potential: number; // Current period potential binary income
  direct_commissions_paid: number; // Paid direct commissions
  leg_bonus_earned: number;      // Earned leg bonuses (may be unpaid)
  leg_bonus_paid: number;        // Paid leg bonuses
  
  // ✅ FIXED: Clear earnings breakdown
  earnings_paid: number;         // Total paid earnings
  earnings_pending: number;      // Total pending/earned but unpaid
  earnings_total: number;        // Total (paid + pending)
  
  binary_details: {
    current_left_bv: number;
    current_right_bv: number;
    carry_left: number;
    carry_right: number;
    total_left: number;
    total_right: number;
    matched: number;
    carry_forward_left: number;
    carry_forward_right: number;
  };
};

// --- CONFIGURATION ---
const MEDAL_LEVELS = [
  { name: 'Bronze', color: '#CD7F32', requiredTeamBV: 25, reward: 100 },
  { name: 'Silver', color: '#C0C0C0', requiredTeamBV: 50, reward: 500 },
  { name: 'Gold', color: '#FFD700', requiredTeamBV: 100, reward: 2000 },
  { name: 'Platinum', color: '#E5E4E2', requiredTeamBV: 250, reward: 5000 }
];

const BINARY_MATCHING_RATE = 0.10;

const LEG_BONUS_CONFIG = {
  firstLegWithBV: {
    minBV: 100,
    bonus: 100
  },
  bothLegsWithBV: {
    minBV: 100,
    bonus: 300
  }
};

// --- CACHE SYSTEM ---
class BVStore {
  private static instance: BVStore;
  private cache = new Map<string, { bv: number; timestamp: number }>();
  private readonly TTL = 5 * 60 * 1000; // 5 minutes

  static getInstance(): BVStore {
    if (!BVStore.instance) {
      BVStore.instance = new BVStore();
    }
    return BVStore.instance;
  }

  get(userId: string): number | null {
    const cached = this.cache.get(userId);
    if (cached && Date.now() - cached.timestamp < this.TTL) {
      return cached.bv;
    }
    return null;
  }

  set(userId: string, bv: number): void {
    this.cache.set(userId, { bv, timestamp: Date.now() });
  }

  clear(): void {
    this.cache.clear();
  }
}

// --- TREE FUNCTIONS ---

/**
 * ✅ FIXED: Get all downline members recursively
 */
function getAllDownlineMembers(userId: string, rows: TreeRow[]): string[] {
  const downline: string[] = [];
  const queue = [userId];
  
  while (queue.length > 0) {
    const currentId = queue.shift()!;
    const children = rows.filter(r => r.parent_id === currentId);
    children.forEach(child => {
      if (child.user_id !== userId) {
        downline.push(child.user_id);
        queue.push(child.user_id);
      }
    });
  }
  
  return downline;
}

/**
 * Get members in a specific leg (direct child + all their downline)
 */
function getMembersInLeg(rootId: string, legType: 'left' | 'right', rows: TreeRow[]): string[] {
  const legMembers: string[] = [];
  const directChildren = rows.filter(r => r.parent_id === rootId && r.position === legType);
  
  for (const child of directChildren) {
    legMembers.push(child.user_id);
    const childDownline = getAllDownlineMembers(child.user_id, rows);
    legMembers.push(...childDownline);
  }
  
  return Array.from(new Set(legMembers));
}

// --- BV/CV/COMMISSION FUNCTIONS ---

/**
 * ✅ FIXED: Batch-fetch Personal BV for multiple members
 */
async function getMultipleMembersPersonalBVBatch(userIds: string[]): Promise<Map<string, number>> {
  if (userIds.length === 0) return new Map();

  try {
    const { data: orderItems, error } = await supabaseAdmin
      .from("orders")
      .select(`
        member_id,
        order_items (
          business_value
        )
      `)
      .in("member_id", userIds)
      .in("status", ["confirmed", "processing", "shipped", "delivered"]);
    
    if (error) throw error;
    
    const bvMap = new Map<string, number>();
    userIds.forEach(id => bvMap.set(id, 0)); // Initialize all requested IDs

    orderItems?.forEach(order => {
      const memberId = order.member_id;
      let orderBV = 0;
      if (Array.isArray(order.order_items)) {
        order.order_items.forEach(item => {
          orderBV += Number(item.business_value) || 0;
        });
      }
      bvMap.set(memberId, (bvMap.get(memberId) || 0) + orderBV);
    });

    // Round the final values and cache them
    const finalMap = new Map<string, number>();
    const store = BVStore.getInstance();
    bvMap.forEach((bv, id) => {
      const roundedBV = Math.round(bv * 100) / 100;
      finalMap.set(id, roundedBV);
      store.set(id, roundedBV);
    });
    
    return finalMap;
  } catch (err) {
    console.error(`Error getting batched BV:`, err);
    return new Map();
  }
}

async function getMemberPersonalBV(userId: string): Promise<number> {
  const store = BVStore.getInstance();
  const cached = store.get(userId);
  if (cached !== null) return cached;
  
  const map = await getMultipleMembersPersonalBVBatch([userId]);
  return map.get(userId) || 0;
}

async function getMemberPersonalCV(userId: string): Promise<number> {
  try {
    const { data: orders, error } = await supabaseAdmin
      .from("orders")
      .select(`
        order_items (
          commission_value
        )
      `)
      .eq("member_id", userId)
      .in("status", ["confirmed", "processing", "shipped", "delivered"]);
    
    if (error) throw error;
    
    let totalCV = 0;
    orders?.forEach(order => {
      if (Array.isArray(order.order_items)) {
        order.order_items.forEach(item => {
          totalCV += Number(item.commission_value) || 0;
        });
      }
    });
    
    return Math.round(totalCV * 100) / 100;
  } catch (err) {
    console.error(`Error getting CV for ${userId}:`, err);
    return 0;
  }
}

// --- BINARY SYSTEM FUNCTIONS ---

async function getLatestBinaryIncomeAndCarry(userId: string): Promise<{
  left_carry_bv: number;
  right_carry_bv: number;
  last_paid_binary_income: number;
}> {
  const carry = { left_carry_bv: 0, right_carry_bv: 0 };
  let last_paid_binary_income = 0;
  
  try {
    // Get existing carry forward
    const { data: carryForward, error: carryError } = await supabaseAdmin
      .from("binary_carry_forward")
      .select("left_carry_bv, right_carry_bv")
      .eq("member_id", userId)
      .maybeSingle();
    
    if (!carryError && carryForward) {
      carry.left_carry_bv = Number(carryForward.left_carry_bv) || 0;
      carry.right_carry_bv = Number(carryForward.right_carry_bv) || 0;
    }
    
    // Get last paid binary income
    const { data: lastIncome, error: incomeError } = await supabaseAdmin
      .from("binary_income_history")
      .select("income_amount")
      .eq("member_id", userId)
      .eq("status", "calculated") // Assuming "calculated" means paid in this context
      .order("period_end", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!incomeError && lastIncome) {
      last_paid_binary_income = Number(lastIncome.income_amount) || 0;
    }

    return { ...carry, last_paid_binary_income };
  } catch (err) {
    console.error(`Error getting binary info for ${userId}:`, err);
    return { left_carry_bv: 0, right_carry_bv: 0, last_paid_binary_income: 0 };
  }
}

function getSimulatedBinaryMatchDetails(
  currentLeftBV: number,
  currentRightBV: number,
  leftCarry: number,
  rightCarry: number
): {
  matchedBV: number;
  newLeftCarry: number;
  newRightCarry: number;
  potentialBinaryIncome: number;
  details: MemberStats['binary_details'];
} {
  // Calculate totals (current + carry forward)
  const totalLeft = currentLeftBV + leftCarry;
  const totalRight = currentRightBV + rightCarry;
  
  // Calculate matched BV (minimum of both totals)
  const matchedBV = Math.min(totalLeft, totalRight);
  
  // Calculate potential binary income (10% of matched BV)
  const potentialBinaryIncome = Math.round(matchedBV * BINARY_MATCHING_RATE * 100) / 100;
  
  // Calculate new carry forward
  let newLeftCarry = 0;
  let newRightCarry = 0;
  
  if (totalLeft > totalRight) {
    newLeftCarry = Math.round((totalLeft - matchedBV) * 100) / 100;
    newRightCarry = 0;
  } else if (totalRight > totalLeft) {
    newLeftCarry = 0;
    newRightCarry = Math.round((totalRight - matchedBV) * 100) / 100;
  } else {
    newLeftCarry = 0;
    newRightCarry = 0;
  }
  
  return {
    matchedBV: Math.round(matchedBV * 100) / 100,
    newLeftCarry,
    newRightCarry,
    potentialBinaryIncome,
    details: {
      current_left_bv: currentLeftBV,
      current_right_bv: currentRightBV,
      carry_left: leftCarry,
      carry_right: rightCarry,
      total_left: totalLeft,
      total_right: totalRight,
      matched: matchedBV,
      carry_forward_left: newLeftCarry,
      carry_forward_right: newRightCarry
    }
  };
}

// --- LEG BONUS SYSTEM FUNCTIONS ---

async function getLegBonusSummary(userId: string): Promise<{
  earned: number;
  paid: number;
}> {
  try {
    const { data: bonusRecords, error } = await supabaseAdmin
      .from("leg_completion_bonuses")
      .select("bonus_amount, paid")
      .eq("member_id", userId);
    
    if (error) throw error;
    
    let earned = 0;
    let paid = 0;
    
    bonusRecords?.forEach(record => {
      const amount = Number(record.bonus_amount) || 0;
      if (record.paid) {
        paid += amount;
      }
      earned += amount; // Total earned (including unpaid)
    });
    
    return {
      earned: Math.round(earned * 100) / 100,
      paid: Math.round(paid * 100) / 100
    };
  } catch (err) {
    console.error(`Error getting leg bonus summary for ${userId}:`, err);
    return { earned: 0, paid: 0 };
  }
}

async function checkAndRecordLegBonus(
  userId: string, 
  leftTeamBV: number, 
  rightTeamBV: number
): Promise<{
  newBonusEarned: boolean;
  newBonusAmount: number;
}> {
  try {
    // Check if user already has earned bonuses
    const { data: existingBonuses, error } = await supabaseAdmin
      .from("leg_completion_bonuses")
      .select("leg_type")
      .eq("member_id", userId);
    
    if (error) throw error;
    
    const hasFirstLegBonus = existingBonuses?.some(record => record.leg_type === 'first') || false;
    const hasBothLegsBonus = existingBonuses?.some(record => record.leg_type === 'both') || false;
    
    // Check BV qualification
    const leftLegQualified = leftTeamBV >= LEG_BONUS_CONFIG.firstLegWithBV.minBV;
    const rightLegQualified = rightTeamBV >= LEG_BONUS_CONFIG.firstLegWithBV.minBV;
    
    let newBonusEarned = false;
    let newBonusAmount = 0;
    
    // 1. First Leg Bonus (One-time check)
    if (!hasFirstLegBonus && (leftLegQualified || rightLegQualified)) {
      try {
        await supabaseAdmin
          .from("leg_completion_bonuses")
          .insert({
            member_id: userId,
            leg_type: 'first',
            bonus_amount: LEG_BONUS_CONFIG.firstLegWithBV.bonus,
            paid: false,
            created_at: new Date().toISOString()
          });
        newBonusEarned = true;
        newBonusAmount += LEG_BONUS_CONFIG.firstLegWithBV.bonus;
      } catch (insertErr) {
        // Bonus might already exist (unique constraint)
        console.warn(`First leg bonus may already exist for ${userId}`);
      }
    }
    
    // 2. Both Legs Bonus (One-time check)
    if (!hasBothLegsBonus && leftLegQualified && rightLegQualified) {
      try {
        await supabaseAdmin
          .from("leg_completion_bonuses")
          .insert({
            member_id: userId,
            leg_type: 'both',
            bonus_amount: LEG_BONUS_CONFIG.bothLegsWithBV.bonus,
            paid: false,
            created_at: new Date().toISOString()
          });
        newBonusEarned = true;
        newBonusAmount += LEG_BONUS_CONFIG.bothLegsWithBV.bonus;
      } catch (insertErr) {
        // Bonus might already exist (unique constraint)
        console.warn(`Both legs bonus may already exist for ${userId}`);
      }
    }
    
    return {
      newBonusEarned,
      newBonusAmount: Math.round(newBonusAmount * 100) / 100
    };
  } catch (err) {
    console.error(`Error checking/recording leg bonus for ${userId}:`, err);
    return { newBonusEarned: false, newBonusAmount: 0 };
  }
}

// --- COMMISSION FUNCTIONS ---

async function getDirectCommissionsPaid(userId: string): Promise<number> {
  try {
    const { data: commissions, error } = await supabaseAdmin
      .from("order_commissions")
      .select("commission_amount")
      .eq("member_id", userId)
      .eq("status", "paid"); 
    
    if (error) throw error;
    
    let total = 0;
    commissions?.forEach(commission => {
      total += Number(commission.commission_amount) || 0;
    });
    
    return Math.round(total * 100) / 100;
  } catch (err) {
    console.error(`Error calculating commissions for ${userId}:`, err);
    return 0;
  }
}

// --- LEVEL CALCULATION FIX ---

/**
 * ✅ FIXED: Safe level calculation with parent validation
 */
function calculateMemberLevel(userId: string, rootUserId: string, rows: TreeRow[]): number {
  let level = 0;
  let currentId = userId;
  const visited = new Set<string>(); // Prevent infinite loops
  
  while (currentId !== rootUserId && level < 50) { // Reduced from 100 for safety
    if (visited.has(currentId)) {
      // Detected a loop
      console.warn(`Circular reference detected for user ${currentId}`);
      break;
    }
    visited.add(currentId);
    
    const currentRow = rows.find(r => r.user_id === currentId);
    if (!currentRow || !currentRow.parent_id) {
      // No parent found, cannot determine level
      break;
    }
    
    currentId = currentRow.parent_id;
    level++;
  }
  
  return level;
}

// --- MAIN STATS CALCULATION ---

async function calculateMemberStats(userId: string, rows: TreeRow[]): Promise<MemberStats> {
  
  // 1. Identify all users whose BV is needed
  const downlineMembers = getAllDownlineMembers(userId, rows);
  const leftLegMembers = getMembersInLeg(userId, 'left', rows);
  const rightLegMembers = getMembersInLeg(userId, 'right', rows);
  
  const allNeededIds = Array.from(new Set([
    userId, 
    ...downlineMembers, 
    ...leftLegMembers, 
    ...rightLegMembers
  ]));

  // 2. Batch fetch BV
  const bvMap = await getMultipleMembersPersonalBVBatch(allNeededIds);
  const getBV = (id: string) => bvMap.get(id) || 0;
  
  // 3. Calculate core BVs
  const personalBV = getBV(userId);
  const personalCV = await getMemberPersonalCV(userId);
  const directReferrals = rows.filter(r => r.parent_id === userId).length;
  const teamSize = downlineMembers.length;
  
  // ✅ FIXED: Team BV should NOT include personal BV
  const teamBV = downlineMembers.reduce((sum, id) => sum + getBV(id), 0);
  
  // Leg BV calculations (for binary matching)
  const currentLeftTeamBV = leftLegMembers.reduce((sum, id) => sum + getBV(id), 0);
  const currentRightTeamBV = rightLegMembers.reduce((sum, id) => sum + getBV(id), 0);

  // 4. Read latest carry forward and paid income
  const { 
    left_carry_bv: existingLeftCarry, 
    right_carry_bv: existingRightCarry,
    last_paid_binary_income
  } = await getLatestBinaryIncomeAndCarry(userId);
  
  // 5. Simulate Binary Match for Display
  const binaryResult = getSimulatedBinaryMatchDetails(
    currentLeftTeamBV,
    currentRightTeamBV,
    existingLeftCarry,
    existingRightCarry
  );
  
  // ✅ FIXED: Clear binary income separation
  const binary_income_paid = last_paid_binary_income;
  const binary_income_potential = binaryResult.potentialBinaryIncome;
  
  // 6. Calculate Medal (based on team BV only)
  let medalLevel = 'No Medal';
  let medalColor = '#CCCCCC';
  for (const medal of MEDAL_LEVELS) {
    if (teamBV >= medal.requiredTeamBV) {
      medalLevel = medal.name;
      medalColor = medal.color;
    } else {
      break;
    }
  }
  
  // 7. Check and record leg bonuses
  await checkAndRecordLegBonus(userId, currentLeftTeamBV, currentRightTeamBV);
  
  // 8. Get leg bonus summary
  const legBonusSummary = await getLegBonusSummary(userId);
  const leg_bonus_earned = legBonusSummary.earned;
  const leg_bonus_paid = legBonusSummary.paid;
  
  // 9. Get direct commissions
  const direct_commissions_paid = await getDirectCommissionsPaid(userId);
  
  // ✅ FIXED: Clear earnings breakdown
  const earnings_paid = binary_income_paid + direct_commissions_paid + leg_bonus_paid;
  const earnings_pending = binary_income_potential + (leg_bonus_earned - leg_bonus_paid);
  const earnings_total = earnings_paid + earnings_pending;
  
  // 10. Return MemberStats
  return {
    user_id: userId,
    personal_bv: personalBV,
    personal_cv: personalCV,
    team_bv: teamBV,
    left_team_bv: currentLeftTeamBV,
    right_team_bv: currentRightTeamBV,
    left_carry_bv: existingLeftCarry,
    right_carry_bv: existingRightCarry,
    total_left_bv: currentLeftTeamBV + existingLeftCarry,
    total_right_bv: currentRightTeamBV + existingRightCarry,
    matched_bv: binaryResult.matchedBV,
    direct_referrals: directReferrals,
    team_size: teamSize,
    medal_level: medalLevel,
    medal_color: medalColor,
    
    // Income breakdown
    binary_income_paid,
    binary_income_potential,
    direct_commissions_paid,
    leg_bonus_earned,
    leg_bonus_paid,
    
    // Earnings summary
    earnings_paid,
    earnings_pending,
    earnings_total,
    
    binary_details: binaryResult.details
  };
}

// --- USER MANAGEMENT ---

async function getMemberUsers(): Promise<Map<string, UserInfo>> {
  try {
    const { data: authUsers, error } = await supabaseAdmin.auth.admin.listUsers();
    if (error) throw error;
    
    const userInfoMap = new Map<string, UserInfo>();
    
    authUsers?.users.forEach(u => {
      if (u.user_metadata?.role === "member") {
        userInfoMap.set(u.id, {
          name: u.user_metadata?.full_name || "Unknown",
          email: u.email || "",
          role: u.user_metadata?.role || "member",
          phone: u.user_metadata?.phone || ""
        });
      }
    });
    
    return userInfoMap;
  } catch (err) {
    console.error("Error fetching member users:", err);
    return new Map();
  }
}

// --- API ROUTE HANDLER ---

export async function POST(req: Request) {
  try {
    const { user_id, is_admin = false, include_stats = true } = await req.json();
    
    if (!user_id && !is_admin) {
      return NextResponse.json({ error: "user_id required" }, { status: 400 });
    }

    const memberUsers = await getMemberUsers();

    if (is_admin) {
      // Admin view - all networks
      const { data: allRows, error: treeError } = await supabaseAdmin
        .from("user_tree")
        .select("*");

      if (treeError) return NextResponse.json({ error: treeError.message }, { status: 500 });
      
      const rows = allRows || [];
      const rootUsers = new Set<string>();
      
      // Identify root users
      rows.forEach(row => {
        if (!row.parent_id && memberUsers.has(row.user_id)) {
          rootUsers.add(row.user_id);
        }
      });
      
      rows.forEach(row => {
        if (row.root_parent_id && memberUsers.has(row.root_parent_id)) {
          rootUsers.add(row.root_parent_id);
        }
      });
      
      for (const [userId] of memberUsers) {
        if (!rows.find(r => r.user_id === userId)) {
          rootUsers.add(userId);
        }
      }

      // Build networks
      const networkPromises = Array.from(rootUsers).map(async (rootUserId) => {
        const rootUserInfo = memberUsers.get(rootUserId);
        if (!rootUserInfo) return null;
        
        const allNetworkMembers: TreeRow[] = [];
        
        rows.forEach(row => {
          if (row.root_parent_id === rootUserId || 
              (row.root_parent_id === null && row.user_id === rootUserId)) {
            if (memberUsers.has(row.user_id)) {
              allNetworkMembers.push(row);
            }
          }
        });
        
        if (allNetworkMembers.length === 0 && memberUsers.has(rootUserId)) {
          allNetworkMembers.push({
            id: `root-${rootUserId}`,
            user_id: rootUserId,
            parent_id: null,
            root_parent_id: null,
            position: null,
            created_at: null
          });
        }
        
        if (allNetworkMembers.length === 0) return null;
        
        const rootStats = include_stats ? await calculateMemberStats(rootUserId, rows) : null;
        
        // ✅ FIXED: Use safe level calculation
        const rootUserData = {
          id: `root-${rootUserId}`,
          user_id: rootUserId,
          parent_id: null,
          parent_name: null,
          position: null,
          created_at: null,
          name: rootUserInfo.name,
          email: rootUserInfo.email,
          phone: rootUserInfo.phone || "",
          role: rootUserInfo.role || "member",
          level: 0,
          isRootUser: true,
          stats: rootStats
        };

        // Build downline with safe level calculation
        const downlinePromises = allNetworkMembers
          .filter(row => row.user_id !== rootUserId)
          .map(async (row) => {
            const userInfo = memberUsers.get(row.user_id);
            if (!userInfo) return null;
            
            let parentName = null;
            if (row.parent_id) {
              parentName = memberUsers.get(row.parent_id)?.name || "Unknown";
            }
            
            // ✅ FIXED: Use safe level calculation
            const level = calculateMemberLevel(row.user_id, rootUserId, rows);
            
            const stats = include_stats ? await calculateMemberStats(row.user_id, rows) : null;

            return {
              id: row.id,
              user_id: row.user_id,
              parent_id: row.parent_id,
              parent_name: parentName,
              position: row.position,
              created_at: row.created_at,
              name: userInfo.name,
              email: userInfo.email,
              phone: userInfo.phone || "",
              role: userInfo.role || "member",
              level: level,
              isRootUser: false,
              stats: stats
            };
          });

        const downlineResults = await Promise.all(downlinePromises);
        const downline = downlineResults.filter(item => item !== null);

        return {
          root_parent_id: rootUserId,
          root_parent_name: rootUserInfo.name,
          root_parent_email: rootUserInfo.email,
          members: [rootUserData, ...downline],
          summary: include_stats ? {
            total_members: downline.length + 1,
            total_team_bv: rootStats?.team_bv || 0,
            earnings_paid: rootStats?.earnings_paid || 0,
            earnings_pending: rootStats?.earnings_pending || 0,
            earnings_total: rootStats?.earnings_total || 0,
            binary_income_paid: rootStats?.binary_income_paid || 0,
            binary_income_potential: rootStats?.binary_income_potential || 0,
            direct_commissions_paid: rootStats?.direct_commissions_paid || 0,
            leg_bonus_earned: rootStats?.leg_bonus_earned || 0,
            leg_bonus_paid: rootStats?.leg_bonus_paid || 0
          } : null
        };
      });

      const networks = (await Promise.all(networkPromises)).filter(network => network !== null);

      return NextResponse.json({ 
        success: true,
        networks,
        total_networks: networks.length,
        is_admin: true 
      });
    }

    // Member view
    const { data: meRow, error: meError } = await supabaseAdmin
      .from("user_tree")
      .select("*")
      .eq("user_id", user_id)
      .maybeSingle();

    if (meError) return NextResponse.json({ error: meError.message }, { status: 500 });

    const root_parent_id = meRow?.root_parent_id || user_id;
    const isRootUser = root_parent_id === user_id;

    const { data: allRows, error: treeError } = await supabaseAdmin
      .from("user_tree")
      .select("*")
      .eq("root_parent_id", root_parent_id);

    if (treeError) return NextResponse.json({ error: treeError.message }, { status: 500 });

    const rows = allRows || [];
    const memberRows = rows.filter(row => memberUsers.has(row.user_id));

    // Build downline with safe level calculation
    const getDownline = async (parentId: string, currentLevel = 1): Promise<any[]> => {
      const children = memberRows.filter(r => r.parent_id === parentId);
      
      const downlinePromises = children.map(async (child) => {
        const userInfo = memberUsers.get(child.user_id);
        if (!userInfo) return [];
        
        // ✅ FIXED: Use safe level calculation
        const actualLevel = calculateMemberLevel(child.user_id, root_parent_id, rows);
        
        const stats = include_stats ? await calculateMemberStats(child.user_id, rows) : null;
        
        const memberData = {
          user_id: child.user_id,
          name: userInfo.name,
          email: userInfo.email,
          phone: userInfo.phone || "",
          role: userInfo.role || "member",
          position: child.position,
          level: actualLevel,
          isDirect: actualLevel === 1,
          stats: stats
        };
        
        const deeperDownline = await getDownline(child.user_id, actualLevel + 1);
        return [memberData, ...deeperDownline];
      });
      
      const downlineArrays = await Promise.all(downlinePromises);
      return downlineArrays.flat();
    };

    const downline = await getDownline(user_id);
    const currentUserInfo = memberUsers.get(user_id);
    const currentUserStats = include_stats ? await calculateMemberStats(user_id, rows) : null;

    return NextResponse.json({ 
      success: true,
      network_info: {
        root_parent_id,
        root_parent_name: memberUsers.get(root_parent_id)?.name || "Unknown",
        root_parent_email: memberUsers.get(root_parent_id)?.email || "",
        total_members: downline.length + 1
      },
      downline,
      current_user: {
        user_id,
        name: currentUserInfo?.name || "Unknown",
        email: currentUserInfo?.email || "",
        phone: currentUserInfo?.phone || "",
        role: currentUserInfo?.role || "member",
        isRootUser,
        stats: currentUserStats
      }
    });
    
  } catch (err) {
    console.error("Enhanced tree API error:", err);
    return NextResponse.json({ 
      success: false, 
      error: "Server error" 
    }, { status: 500 });
  }
}