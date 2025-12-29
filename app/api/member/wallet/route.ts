// app/api/member/wallet/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface SyntheticTransaction {
  id: string;
  type: string;
  amount: number;
  status: string;
  notes: string;
  created_at: string;
  source: string;
  reference_id?: string;
  approved_by?: string;
  processed_at?: string;
  updated_at?: string;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("user_id");

    if (!userId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    }

  
    // 1. Fetch wallet data
    const { data: wallet, error: walletError } = await supabase
      .from("member_wallets")
      .select("*")
      .eq("member_id", userId)
      .single();

    if (walletError) {
      console.log(`Wallet fetch error for ${userId}:`, walletError.message);
    }

    

    // 2. Fetch ALL data sources to understand what exists
    const syntheticTransactions: SyntheticTransaction[] = [];
    
    // Check each table individually with better logging
    const tablesToCheck = [
      { name: 'payment_transactions', statusField: 'status' },
      { name: 'order_commissions', statusField: 'status' },
      { name: 'binary_income_history', statusField: 'status' },
      { name: 'leg_completion_bonuses', statusField: 'status' }
    ];

    for (const table of tablesToCheck) {
      try {
    
        
        const { data, error } = await supabase
          .from(table.name)
          .select("*")
          .eq("member_id", userId)
          .limit(5); // Just get a few rows to see what exists

        if (error) {
          console.log(`❌ Error checking ${table.name}:`, error.message);
        } else if (data && data.length > 0) {
          console.log(`✅ Found ${data.length} records in ${table.name}`);
          
          // Create synthetic transactions from this data
          data.forEach((item: any) => {
            const amount = Number(
              item.amount || 
              item.commission_amount || 
              item.income_amount || 
              item.bonus_amount || 
              0
            );
            
            if (amount > 0) {
              let type = 'other';
              let notes = `Transaction from ${table.name}`;
              
              // Determine type based on table
              switch (table.name) {
                case 'order_commissions':
                  type = 'direct_commission';
                  notes = `Direct commission (Level ${item.level || 0}) for order ${item.order_id || 'N/A'}`;
                  break;
                case 'binary_income_history':
                  type = 'binary_income';
                  notes = `Binary income for period ${item.period_start || 'N/A'} to ${item.period_end || 'N/A'}`;
                  break;
                case 'leg_completion_bonuses':
                  type = 'leg_bonus';
                  notes = `Leg completion bonus (${item.leg_type || 'unknown'})`;
                  break;
                case 'payment_transactions':
                  type = item.transaction_type || 'other';
                  notes = item.notes || `Transaction ${type}`;
                  break;
              }
              
              syntheticTransactions.push({
                id: `${table.name}_${item.id}`,
                type,
                amount,
                status: item.status || 'pending',
                notes,
                created_at: item.created_at || new Date().toISOString(),
                source: table.name,
                reference_id: item.reference_id || item.id,
                approved_by: item.approved_by,
                processed_at: item.processed_at,
                updated_at: item.updated_at
              });
            }
          });
        } else {
          console.log(`📭 No data found in ${table.name} for user ${userId}`);
        }
      } catch (err: any) {
        console.log(`🚨 Exception checking ${table.name}:`, err.message);
      }
    }

   

    // 3. Format transactions
    const formattedTransactions = syntheticTransactions
      .filter(t => t.amount > 0)
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 20)
      .map(transaction => ({
        id: transaction.id,
        type: transaction.type,
        amount: transaction.amount,
        status: transaction.status,
        notes: transaction.notes,
        reference_id: transaction.reference_id,
        approved_by: transaction.approved_by,
        source: transaction.source,
        processed_date: transaction.processed_at ? 
          new Date(transaction.processed_at).toLocaleDateString() : null,
        created_date: transaction.created_at ? 
          new Date(transaction.created_at).toLocaleDateString() : null,
        created_at: transaction.created_at,
        processed_at: transaction.processed_at,
        updated_at: transaction.updated_at
      }));

    // 4. Calculate income breakdown
    const incomeBreakdown = formattedTransactions.reduce((acc, transaction) => {
      if (transaction.status === 'completed' || transaction.status === 'paid') {
        const existing = acc.find(i => i.income_type === transaction.type);
        if (existing) {
          existing.total += transaction.amount;
          if (transaction.created_at && (!existing.recent_date || 
              new Date(transaction.created_at) > new Date(existing.recent_date))) {
            existing.recent_date = transaction.created_at;
          }
        } else {
          acc.push({
            income_type: transaction.type,
            total: transaction.amount,
            recent_date: transaction.created_at
          });
        }
      }
      return acc;
    }, [] as { income_type: string; total: number; recent_date?: string }[]);

    incomeBreakdown.sort((a, b) => b.total - a.total);

    // 5. Calculate pending
    const pendingAmount = formattedTransactions
      .filter(t => t.status === 'pending')
      .reduce((sum, t) => sum + t.amount, 0);

    const pendingCount = formattedTransactions.filter(t => t.status === 'pending').length;

    // 6. Prepare wallet data
    const walletData = wallet || {
      member_id: userId,
      available_balance: 0,
      locked_balance: 0,
      total_earned: 0,
      last_payout_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // 7. If no transactions found but wallet has balance, create a synthetic deposit transaction
    if (formattedTransactions.length === 0 && walletData.available_balance > 0) {
    
      
      formattedTransactions.push({
        id: `initial_deposit_${userId}`,
        type: 'initial_deposit',
        amount: walletData.available_balance,
        status: 'completed',
        notes: 'Initial wallet deposit',
        reference_id: 'system',
        approved_by: 'system',
        source: 'system',
        processed_date: walletData.last_payout_at ? 
          new Date(walletData.last_payout_at).toLocaleDateString() : new Date().toLocaleDateString(),
        created_date: walletData.created_at ? 
          new Date(walletData.created_at).toLocaleDateString() : new Date().toLocaleDateString(),
        created_at: walletData.created_at || new Date().toISOString(),
        processed_at: walletData.last_payout_at || new Date().toISOString(),
        updated_at: walletData.updated_at || new Date().toISOString()
      });
      
      incomeBreakdown.push({
        income_type: 'initial_deposit',
        total: walletData.available_balance,
        recent_date: walletData.created_at
      });
    }

    // 8. Calculate totals
    const calculatedTotal = incomeBreakdown.reduce((sum, item) => sum + item.total, 0);
    const effectiveTotal = walletData.total_earned || calculatedTotal || walletData.available_balance;

    return NextResponse.json({
      success: true,
      wallet: walletData,
      transactions: formattedTransactions,
      income_breakdown: incomeBreakdown,
      summary: {
        total_earned: effectiveTotal,
        available: walletData.available_balance || 0,
        pending: pendingAmount,
        locked: walletData.locked_balance || 0,
        last_payout: walletData.last_payout_at,
        transaction_count: formattedTransactions.length,
        pending_count: pendingCount,
        income_sources_count: incomeBreakdown.length
      },
      debug_info: {
        user_id: userId,
        tables_checked: tablesToCheck.map(t => t.name),
        synthetic_transactions_created: syntheticTransactions.length,
        formatted_transactions_count: formattedTransactions.length,
        wallet_exists: !!wallet,
        wallet_balance: walletData.available_balance,
        calculated_total: calculatedTotal
      }
    });

  } catch (error: any) {
    console.error("🚨 Wallet fetch error:", error);
    return NextResponse.json({ 
      success: false, 
      error: "Failed to fetch wallet data",
      details: error.message 
    }, { status: 500 });
  }
}