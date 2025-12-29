//app/api/admin/commissions/calculate/route.ts

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const COMMISSION_RATES = {
  1: 0.10,
  2: 0.05,
  3: 0.03,
  4: 0.02,
  5: 0.01
};

export async function POST(req: Request) {
  try {
    const { order_id } = await req.json();
    
    if (!order_id) {
      return NextResponse.json({ error: "order_id required" }, { status: 400 });
    }

    const { data: order, error: orderError } = await supabaseAdmin
      .from("orders")
      .select(`
        *,
        order_items (
          *,
          products (
            commission_value,
            business_value
          )
        )
      `)
      .eq("id", order_id)
      .single();

    if (orderError) {
      return NextResponse.json({ 
        success: false, 
        error: "Order not found"
      }, { status: 404 });
    }

    if (!["confirmed", "delivered"].includes(order.status)) {
      return NextResponse.json({ 
        success: false, 
        message: `Order status is "${order.status}". Only "confirmed" or "delivered" orders can process commissions.`
      });
    }

    const member_id = order.member_id;
    if (!member_id) {
      return NextResponse.json({ 
        success: false, 
        message: "No member associated with this order" 
      });
    }

    let totalCommission = 0;
    let totalBusinessValue = 0;

    if (Array.isArray(order.order_items)) {
      order.order_items.forEach((item: any) => {
        const commissionValue = Number(item.products?.commission_value || 0);
        const businessValue = Number(item.products?.business_value || 0);
        const quantity = Number(item.quantity || 0);
        
        totalCommission += commissionValue * quantity;
        totalBusinessValue += businessValue * quantity;
      });
    }

    const upline = await getUpline(member_id, 5);
    const commissionPromises = upline.map(async (uplineMember, index) => {
      const level = index + 1;
      const commissionRate = COMMISSION_RATES[level as keyof typeof COMMISSION_RATES] || 0;
      const commissionAmount = Math.round(totalCommission * commissionRate * 100) / 100;

      if (commissionAmount > 0) {
        const exists = await checkExistingCommission(order_id, uplineMember.user_id, level);
        if (exists) {
          return {
            member_id: uplineMember.user_id,
            level: level,
            commission_amount: commissionAmount,
            success: false,
            message: "Commission already exists"
          };
        }

        await recordCommissionToWallet(uplineMember.user_id, commissionAmount, order_id);
        
        return {
          member_id: uplineMember.user_id,
          level: level,
          commission_amount: commissionAmount,
          success: true
        };
      }
      
      return null;
    });

    const commissionResults = (await Promise.all(commissionPromises))
      .filter(result => result !== null);

    await updateUplineBV(member_id, totalBusinessValue);

    for (const uplineMember of upline) {
      await checkMedalAchievements(uplineMember.user_id);
      await checkLegCompletionBonuses(uplineMember.user_id);
    }

    return NextResponse.json({
      success: true,
      order_id: order_id,
      member_id: member_id,
      total_commission: totalCommission,
      total_bv: totalBusinessValue,
      commissions_created: commissionResults,
      upline_count: upline.length,
      message: "Commissions and BV distributed successfully"
    });

  } catch (err) {
    console.error("Commission calculation error:", err);
    return NextResponse.json({ 
      success: false, 
      error: "Failed to calculate commissions"
    }, { status: 500 });
  }
}

async function recordCommissionToWallet(memberId: string, amount: number, orderId: string) {
  try {
    await supabaseAdmin
      .from("payment_transactions")
      .insert({
        member_id: memberId,
        transaction_type: 'direct_commission',
        amount: amount,
        status: 'pending',
        notes: `Commission from order ${orderId}`
      });

    const { data: wallet } = await supabaseAdmin
      .from("member_wallets")
      .select("*")
      .eq("member_id", memberId)
      .single();

    if (wallet) {
      await supabaseAdmin
        .from("member_wallets")
        .update({
          locked_balance: (wallet.locked_balance || 0) + amount,
          total_earned: (wallet.total_earned || 0) + amount,
          updated_at: new Date().toISOString()
        })
        .eq("member_id", memberId);
    } else {
      await supabaseAdmin
        .from("member_wallets")
        .insert({
          member_id: memberId,
          locked_balance: amount,
          total_earned: amount,
          available_balance: 0
        });
    }

    await supabaseAdmin
      .from("income_ledger")
      .insert({
        member_id: memberId,
        income_type: 'direct_commission',
        amount: amount,
        reference_id: orderId,
        reference_table: 'orders'
      });

  } catch (error) {
    console.error(`Error recording commission to wallet for ${memberId}:`, error);
  }
}

async function checkExistingCommission(orderId: string, memberId: string, level: number): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("order_commissions")
    .select("id")
    .eq("order_id", orderId)
    .eq("member_id", memberId)
    .eq("level", level)
    .single();
  
  return !!data;
}

async function getUpline(memberId: string, maxLevels: number): Promise<Array<{user_id: string, level: number}>> {
  const upline = [];
  let currentId = memberId;
  let level = 0;

  while (level < maxLevels) {
    const { data: parentRow } = await supabaseAdmin
      .from("user_tree")
      .select("parent_id")
      .eq("user_id", currentId)
      .single();

    if (!parentRow?.parent_id) {
      break;
    }
    
    upline.push({
      user_id: parentRow.parent_id,
      level: level + 1
    });

    currentId = parentRow.parent_id;
    level++;
  }

  return upline;
}

async function updateUplineBV(saleMakerId: string, additionalBV: number): Promise<void> {
  try {
    const upline = await getUpline(saleMakerId, 10);
    
    await updateMemberPersonalBV(saleMakerId, additionalBV);
    
    for (const uplineMember of upline) {
      const { data: currentUser } = await supabaseAdmin.auth.admin.getUserById(uplineMember.user_id);
      const currentTeamBV = currentUser.user?.user_metadata?.team_bv || 0;
      const newTeamBV = currentTeamBV + additionalBV;
      
      await supabaseAdmin.auth.admin.updateUserById(uplineMember.user_id, {
        user_metadata: {
          ...currentUser.user?.user_metadata,
          team_bv: newTeamBV,
          last_bv_update: new Date().toISOString()
        }
      });
    }
  } catch (err) {
    console.error(`Failed to update upline BV for sale ${saleMakerId}:`, err);
  }
}

async function updateMemberPersonalBV(memberId: string, additionalBV: number): Promise<void> {
  try {
    const { data: currentUser } = await supabaseAdmin.auth.admin.getUserById(memberId);
    
    const currentPersonalBV = currentUser.user?.user_metadata?.personal_bv || 0;
    const newPersonalBV = currentPersonalBV + additionalBV;

    await supabaseAdmin.auth.admin.updateUserById(memberId, {
      user_metadata: {
        ...currentUser.user?.user_metadata,
        personal_bv: newPersonalBV,
        personal_bv_updated: new Date().toISOString()
      }
    });
  } catch (err) {
    console.error(`Failed to update personal BV for member ${memberId}:`, err);
  }
}

async function checkMedalAchievements(memberId: string): Promise<void> {
  try {
    const { data: user } = await supabaseAdmin.auth.admin.getUserById(memberId);
    const teamBV = user.user?.user_metadata?.team_bv || 0;

    const { data: medalLevels } = await supabaseAdmin
      .from("medal_levels")
      .select("*")
      .order("required_bv", { ascending: true });

    const achievedMedals = medalLevels?.filter(medal => teamBV >= medal.required_bv) || [];

    for (const medal of achievedMedals) {
      const { data: existingMedal } = await supabaseAdmin
        .from("member_medals")
        .select("id")
        .eq("member_id", memberId)
        .eq("medal_id", medal.id)
        .single();

      if (!existingMedal) {
        await supabaseAdmin
          .from("member_medals")
          .insert({
            member_id: memberId,
            medal_id: medal.id,
            achieved_at: new Date().toISOString()
          });

        if (medal.reward_amount > 0) {
          await recordCommissionToWallet(
            memberId,
            medal.reward_amount,
            `medal-${medal.id}`
          );
        }
      }
    }
  } catch (err) {
    console.error(`Failed to check medals for member ${memberId}:`, err);
  }
}

async function checkLegCompletionBonuses(memberId: string): Promise<void> {
  try {
    const { data: treeRows } = await supabaseAdmin
      .from("user_tree")
      .select("*")
      .or(`parent_id.eq.${memberId},root_parent_id.eq.${memberId}`);

    let leftLegCount = 0;
    let rightLegCount = 0;

    treeRows?.forEach(row => {
      if (row.parent_id === memberId) {
        if (row.position === 'left') leftLegCount++;
        if (row.position === 'right') rightLegCount++;
      }
    });

    const { data: existingBonuses } = await supabaseAdmin
      .from("leg_completion_bonuses")
      .select("leg_type")
      .eq("member_id", memberId);

    const existingBonusTypes = existingBonuses?.map(b => b.leg_type) || [];

    if ((leftLegCount >= 2 || rightLegCount >= 2) && !existingBonusTypes.includes('first')) {
      await recordLegBonusToWallet(memberId, 'first', 100);
    }

    if (leftLegCount >= 2 && rightLegCount >= 2 && !existingBonusTypes.includes('both')) {
      await recordLegBonusToWallet(memberId, 'both', 300);
    }
  } catch (err) {
    console.error(`Failed to check leg bonuses for member ${memberId}:`, err);
  }
}

async function recordLegBonusToWallet(memberId: string, bonusType: string, amount: number) {
  try {
    const { data: bonus } = await supabaseAdmin
      .from("leg_completion_bonuses")
      .insert({
        member_id: memberId,
        leg_type: bonusType,
        bonus_amount: amount,
        status: 'earned'
      })
      .select('id')
      .single();

    await supabaseAdmin
      .from("payment_transactions")
      .insert({
        member_id: memberId,
        transaction_type: 'leg_bonus',
        amount: amount,
        status: 'pending',
        reference_id: bonus?.id,
        notes: `${bonusType} leg completion bonus`
      });

    const { data: wallet } = await supabaseAdmin
      .from("member_wallets")
      .select("*")
      .eq("member_id", memberId)
      .single();

    if (wallet) {
      await supabaseAdmin
        .from("member_wallets")
        .update({
          locked_balance: (wallet.locked_balance || 0) + amount,
          total_earned: (wallet.total_earned || 0) + amount,
          updated_at: new Date().toISOString()
        })
        .eq("member_id", memberId);
    } else {
      await supabaseAdmin
        .from("member_wallets")
        .insert({
          member_id: memberId,
          locked_balance: amount,
          total_earned: amount,
          available_balance: 0
        });
    }

    await supabaseAdmin
      .from("income_ledger")
      .insert({
        member_id: memberId,
        income_type: 'leg_bonus',
        amount: amount,
        reference_id: bonus?.id,
        reference_table: 'leg_completion_bonuses'
      });

  } catch (error) {
    console.error(`Error recording leg bonus for ${memberId}:`, error);
  }
}