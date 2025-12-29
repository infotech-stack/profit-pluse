//app/api/admin/run-binary-payout/route.ts

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const secret = url.searchParams.get('secret');
    
    if (secret !== process.env.CRON_SECRET_KEY) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("Starting binary payout process...");

    const today = new Date();
    const periodStart = new Date(today.getFullYear(), today.getMonth(), 1);
    const periodEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    
    const { data: period } = await supabaseAdmin
      .from("binary_payout_periods")
      .insert({
        period_start: periodStart.toISOString().split('T')[0],
        period_end: periodEnd.toISOString().split('T')[0],
        status: 'processing'
      })
      .select()
      .single();

    const { data: allMembers } = await supabaseAdmin.auth.admin.listUsers();
    const memberIds = allMembers?.users
      .filter(u => u.user_metadata?.role === "member")
      .map(u => u.id) || [];

    const results = [];
    let totalPayout = 0;

    for (const memberId of memberIds) {
      try {
        const memberResult = await processMemberBinary(memberId, period.id, periodStart, periodEnd);
        
        if (memberResult) {
          results.push(memberResult);
          totalPayout += memberResult.binary_income || 0;
        }
        
      } catch (error) {
        console.error(`Error processing member ${memberId}:`, error);
      }
    }

    await supabaseAdmin
      .from("binary_payout_periods")
      .update({
        status: 'completed',
        total_members: results.length,
        total_payout: totalPayout,
        completed_at: new Date().toISOString()
      })
      .eq("id", period.id);

    console.log(`Binary payout completed! Processed ${results.length} members, Total: ₹${totalPayout}`);

    return NextResponse.json({
      success: true,
      period_id: period.id,
      total_members: results.length,
      total_payout: totalPayout,
      message: `Binary payout completed for ${results.length} members`
    });

  } catch (error) {
    console.error("Binary payout error:", error);
    return NextResponse.json({
      success: false,
      error: "Binary payout failed"
    }, { status: 500 });
  }
}

async function processMemberBinary(memberId: string, periodId: string, periodStart: Date, periodEnd: Date) {
  try {
    const { data: rows } = await supabaseAdmin
      .from("user_tree")
      .select("*")
      .eq("root_parent_id", memberId)
      .or(`user_id.eq.${memberId},root_parent_id.eq.${memberId}`);

    if (!rows || rows.length === 0) return null;

    const leftMembers = getLegMembers(memberId, 'left', rows);
    const rightMembers = getLegMembers(memberId, 'right', rows);

    const leftBV = await calculateLegBV(leftMembers, periodStart, periodEnd);
    const rightBV = await calculateLegBV(rightMembers, periodStart, periodEnd);

    const { data: carryForward } = await supabaseAdmin
      .from("binary_carry_forward")
      .select("left_carry_bv, right_carry_bv")
      .eq("member_id", memberId)
      .maybeSingle();

    const leftCarry = Number(carryForward?.left_carry_bv) || 0;
    const rightCarry = Number(carryForward?.right_carry_bv) || 0;

    const totalLeft = leftBV + leftCarry;
    const totalRight = rightBV + rightCarry;
    const matchedBV = Math.min(totalLeft, totalRight);

    const binaryIncome = Math.round(matchedBV * 0.10 * 100) / 100;

    let newLeftCarry = 0;
    let newRightCarry = 0;

    if (totalLeft > totalRight) {
      newLeftCarry = totalLeft - matchedBV;
    } else if (totalRight > totalLeft) {
      newRightCarry = totalRight - matchedBV;
    }

    await supabaseAdmin
      .from("binary_carry_forward")
      .upsert({
        member_id: memberId,
        left_carry_bv: newLeftCarry,
        right_carry_bv: newRightCarry,
        updated_at: new Date().toISOString()
      }, { onConflict: 'member_id' });

    const { data: incomeRecord } = await supabaseAdmin
      .from("binary_income_history")
      .insert({
        member_id: memberId,
        period_id: periodId,
        period_start: periodStart.toISOString().split('T')[0],
        period_end: periodEnd.toISOString().split('T')[0],
        left_leg_bv: leftBV,
        right_leg_bv: rightBV,
        matched_bv: matchedBV,
        carry_forward_left: newLeftCarry,
        carry_forward_right: newRightCarry,
        income_amount: binaryIncome,
        status: "calculated",
        is_frozen: true
      })
      .select()
      .single();

    await updateWallet(memberId, binaryIncome, 'binary_income', incomeRecord.id);

    await supabaseAdmin
      .from("income_ledger")
      .insert({
        member_id: memberId,
        income_type: 'binary',
        amount: binaryIncome,
        period_start: periodStart.toISOString().split('T')[0],
        period_end: periodEnd.toISOString().split('T')[0],
        reference_id: incomeRecord.id,
        reference_table: 'binary_income_history'
      });

    return {
      member_id: memberId,
      left_bv: leftBV,
      right_bv: rightBV,
      matched_bv: matchedBV,
      binary_income: binaryIncome,
      new_left_carry: newLeftCarry,
      new_right_carry: newRightCarry
    };

  } catch (error) {
    console.error(`Error processing binary for ${memberId}:`, error);
    return null;
  }
}

function getLegMembers(rootId: string, legType: 'left' | 'right', rows: any[]): string[] {
  const legMembers: string[] = [];
  const directChildren = rows.filter(r => r.parent_id === rootId && r.position === legType);
  
  for (const child of directChildren) {
    legMembers.push(child.user_id);
    const getAllDownline = (userId: string): string[] => {
      const downline: string[] = [];
      const queue = [userId];
      while (queue.length > 0) {
        const currentId = queue.shift()!;
        const children = rows.filter(r => r.parent_id === currentId);
        children.forEach(c => {
          if (c.user_id !== userId) {
            downline.push(c.user_id);
            queue.push(c.user_id);
          }
        });
      }
      return downline;
    };
    legMembers.push(...getAllDownline(child.user_id));
  }
  
  return Array.from(new Set(legMembers));
}

async function calculateLegBV(memberIds: string[], periodStart: Date, periodEnd: Date): Promise<number> {
  if (memberIds.length === 0) return 0;

  try {
    const { data: orders } = await supabaseAdmin
      .from("orders")
      .select(`
        member_id,
        order_items (
          business_value
        ),
        created_at
      `)
      .in("member_id", memberIds)
      .in("status", ["confirmed", "delivered"])
      .gte("created_at", periodStart.toISOString())
      .lte("created_at", periodEnd.toISOString());

    let totalBV = 0;
    orders?.forEach(order => {
      if (Array.isArray(order.order_items)) {
        order.order_items.forEach((item: any) => {
          totalBV += Number(item.business_value) || 0;
        });
      }
    });

    return Math.round(totalBV * 100) / 100;
  } catch {
    return 0;
  }
}

async function updateWallet(memberId: string, amount: number, incomeType: string, referenceId: string) {
  try {
    const { data: wallet } = await supabaseAdmin
      .from("member_wallets")
      .select("*")
      .eq("member_id", memberId)
      .single();

    if (!wallet) {
      await supabaseAdmin
        .from("member_wallets")
        .insert({
          member_id: memberId,
          available_balance: 0,
          locked_balance: amount,
          total_earned: amount
        });
    } else {
      await supabaseAdmin
        .from("member_wallets")
        .update({
          locked_balance: (wallet.locked_balance || 0) + amount,
          total_earned: (wallet.total_earned || 0) + amount,
          updated_at: new Date().toISOString()
        })
        .eq("member_id", memberId);
    }

    await supabaseAdmin
      .from("payment_transactions")
      .insert({
        member_id: memberId,
        transaction_type: incomeType,
        amount: amount,
        status: 'pending',
        reference_id: referenceId,
        notes: `Auto-generated ${incomeType} payout`
      });

  } catch (error) {
    console.error(`Error updating wallet for ${memberId}:`, error);
  }
}