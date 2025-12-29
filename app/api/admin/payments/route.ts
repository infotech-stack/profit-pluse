// app/api/admin/payments/route.ts
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface PendingPayment {
  id: string;
  member_id: string;
  amount: number;
  transaction_type: 'direct_commission' | 'binary_income' | 'leg_bonus' | 'referral_bonus' | 'medal_reward' | 'withdrawal';
  status: 'pending' | 'completed' | 'rejected' | 'processing';
  reference_id: string;
  source_table: string;
  notes: string;
  created_at: string;
  member?: {
    id: string;
    full_name: string;
    email: string;
    phone: string;
    referral_code?: string;
  };
}

// Helper functions
const mapSourceStatus = (sourceStatus: string): 'pending' | 'completed' | 'rejected' | 'processing' => {
  switch (sourceStatus) {
    case 'paid': return 'completed';
    case 'cancelled': return 'rejected';
    case 'calculated': return 'pending';
    default: return sourceStatus as any;
  }
};

const getStatusFilter = (status: string, table: string): string | string[] => {
  switch (status) {
    case 'pending':
      if (table === 'binary_income_history') {
        return ["calculated", "pending"];
      }
      return "pending";
    case 'completed':
      return "paid";
    case 'rejected':
      return "cancelled";
    case 'all':
      if (table === 'binary_income_history') {
        return ["calculated", "pending", "paid", "cancelled"];
      }
      return ["pending", "paid", "cancelled"];
    default:
      return status;
  }
};

// Common fetch function
const fetchFromTable = async (table: string, status: string, selectColumns: string = "*") => {
  const statusFilter = getStatusFilter(status, table);
  const isArray = Array.isArray(statusFilter);
  
  let query = supabaseAdmin
    .from(table)
    .select(selectColumns)
    .order('created_at', { ascending: false });

  if (isArray) {
    query = query.in("status", statusFilter);
  } else if (status !== 'all') {
    query = query.eq("status", statusFilter);
  }

  return await query;
};

// Process different table data
const processTableData = (data: any[], table: string): PendingPayment[] => {
  return data.map(item => {
    const basePayment = {
      id: item.id,
      member_id: item.member_id,
      amount: Number(
        item.amount || 
        item.commission_amount || 
        item.income_amount || 
        item.bonus_amount || 
        0
      ),
      status: mapSourceStatus(item.status || 'pending'),
      reference_id: item.id,
      source_table: table,
      notes: '',
      created_at: item.created_at || new Date().toISOString()
    };

    switch (table) {
      case 'order_commissions':
        return {
          ...basePayment,
          transaction_type: 'direct_commission' as const,
          notes: `Direct commission (Level ${item.level || 0}) for order ${item.order_id || 'N/A'}`
        };
      case 'binary_income_history':
        return {
          ...basePayment,
          transaction_type: 'binary_income' as const,
          notes: `Binary income for period ${item.period_start || 'N/A'} to ${item.period_end || 'N/A'}`
        };
      case 'leg_completion_bonuses':
        return {
          ...basePayment,
          transaction_type: 'leg_bonus' as const,
          notes: `Leg completion bonus (${item.leg_type || 'unknown'})`
        };
      default:
        return {
          ...basePayment,
          transaction_type: item.transaction_type as any,
          notes: item.notes || `Transaction ${item.transaction_type}`
        };
    }
  }).filter(p => p.amount > 0 && p.member_id);
};

// Fetch member details
const fetchMemberDetails = async (memberIds: string[]) => {
  const memberMap = new Map();

  if (memberIds.length === 0) return memberMap;

  try {
    // Try auth.users first
    const { data: authUsers, error: authError } = await supabaseAdmin.auth.admin.listUsers();
    
    if (!authError && authUsers?.users) {
      authUsers.users.forEach(user => {
        if (memberIds.includes(user.id)) {
          const userMeta = user.user_metadata || {};
          const rawFullName = userMeta.full_name || userMeta.name || '';
          
          let fullName = 'Unknown Member';
          if (rawFullName) {
            fullName = rawFullName.trim();
          } else if (user.email) {
            const emailParts = user.email.split('@')[0];
            fullName = emailParts.replace(/[._-]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
          }
          
          memberMap.set(user.id, {
            id: user.id,
            full_name: fullName,
            email: user.email || 'N/A',
            phone: userMeta.phone || user.phone || userMeta.phone_number || 'N/A',
            referral_code: userMeta.referral_code || ''
          });
        }
      });
    }
  } catch (authErr) {
    console.error("Error fetching auth.users:", authErr);
  }

  // Check for missing members
  const missingMemberIds = memberIds.filter(id => !memberMap.has(id));
  
  if (missingMemberIds.length > 0) {
    // Try other tables
    const tablesToCheck = ['members', 'profiles'];
    
    for (const table of tablesToCheck) {
      try {
        const { data, error } = await supabaseAdmin
          .from(table)
          .select("id, full_name, email, phone, referral_code")
          .in("id", missingMemberIds);

        if (!error && data) {
          data.forEach(item => {
            if (!memberMap.has(item.id)) {
              memberMap.set(item.id, {
                id: item.id,
                full_name: item.full_name || 'Unknown Member',
                email: item.email || 'N/A',
                phone: item.phone || 'N/A',
                referral_code: item.referral_code || ''
              });
            }
          });
        }
      } catch (err) {
        console.error(`Error fetching from ${table}:`, err);
      }
    }
  }

  return memberMap;
};

// Define summary type
interface SummaryByType {
  count: number;
  amount: number;
}

interface Summary {
  total_pending: number;
  total_pending_count: number;
  total_completed: number;
  total_completed_count: number;
  total_rejected: number;
  total_rejected_count: number;
  by_type: {
    direct_commission: SummaryByType;
    binary_income: SummaryByType;
    leg_bonus: SummaryByType;
    referral_bonus: SummaryByType;
    medal_reward: SummaryByType;
    withdrawal: SummaryByType;
  };
}

// Calculate summary
const calculateSummary = (payments: PendingPayment[]): Summary => {
  const pending = payments.filter(p => p.status === 'pending');
  const completed = payments.filter(p => p.status === 'completed');
  const rejected = payments.filter(p => p.status === 'rejected');

  const byType: Summary['by_type'] = {
    direct_commission: { count: 0, amount: 0 },
    binary_income: { count: 0, amount: 0 },
    leg_bonus: { count: 0, amount: 0 },
    referral_bonus: { count: 0, amount: 0 },
    medal_reward: { count: 0, amount: 0 },
    withdrawal: { count: 0, amount: 0 }
  };

  payments.forEach(p => {
    if (byType[p.transaction_type]) {
      byType[p.transaction_type].count++;
      byType[p.transaction_type].amount += p.amount;
    }
  });

  return {
    total_pending: pending.reduce((sum, p) => sum + p.amount, 0),
    total_pending_count: pending.length,
    total_completed: completed.reduce((sum, p) => sum + p.amount, 0),
    total_completed_count: completed.length,
    total_rejected: rejected.reduce((sum, p) => sum + p.amount, 0),
    total_rejected_count: rejected.length,
    by_type: byType
  };
};

// GET: Fetch all payments
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const status = url.searchParams.get('status') || 'pending';
    const type = url.searchParams.get('type') || 'all';
    const startDate = url.searchParams.get('start_date');
    const endDate = url.searchParams.get('end_date');
    const search = url.searchParams.get('search') || '';
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '50');
    const offset = (page - 1) * limit;

    let allPayments: PendingPayment[] = [];

    // Fetch from different tables in parallel
    const tables = ['order_commissions', 'binary_income_history', 'leg_completion_bonuses'];
    
    for (const table of tables) {
      try {
        const { data, error } = await fetchFromTable(table, status);
        if (!error && data) {
          allPayments.push(...processTableData(data, table));
        }
      } catch (err) {
        console.error(`Error fetching from ${table}:`, err);
      }
    }

    // Fetch payment_transactions
    const selectColumns = `*, member:members!payment_transactions_member_id_fkey (id, full_name, email, phone, referral_code)`;
    const { data: paymentTransactions, error: ptError } = await fetchFromTable('payment_transactions', status, selectColumns);
    
    if (!ptError && paymentTransactions) {
      const processed = paymentTransactions.map((item: any) => ({
        id: item.id,
        member_id: item.member_id,
        amount: Number(item.amount) || 0,
        transaction_type: item.transaction_type as any,
        status: item.status as any,
        reference_id: item.reference_id || item.id,
        source_table: 'payment_transactions',
        notes: item.notes || `Transaction ${item.transaction_type}`,
        created_at: item.created_at,
        member: item.member || undefined
      }));
      allPayments.push(...processed);
    }

    // Apply filters
    let filteredPayments = allPayments.filter(p => {
      let match = true;
      
      // Filter by transaction type
      if (type !== 'all') {
        match = match && p.transaction_type === type;
      }
      
      // Filter by search term
      if (search) {
        const searchLower = search.toLowerCase();
        const searchMatch = 
          p.notes.toLowerCase().includes(searchLower) ||
          p.member_id.toLowerCase().includes(searchLower) ||
          p.member?.full_name?.toLowerCase().includes(searchLower) ||
          p.member?.email?.toLowerCase().includes(searchLower);
        
        match = match && (searchMatch || false);
      }
      
      // Filter by date range
      if (startDate && endDate) {
        const start = new Date(startDate);
        const end = new Date(endDate);
        const created = new Date(p.created_at);
        match = match && (created >= start && created <= end);
      }
      
      return match;
    });

    // Sort
    filteredPayments.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    // Paginate
    const total = filteredPayments.length;
    const totalPages = Math.ceil(total / limit);
    const paginatedPayments = filteredPayments.slice(offset, offset + limit);

    // Get member details
    const memberIds = [...new Set(paginatedPayments.map(p => p.member_id))];
    const memberMap = await fetchMemberDetails(memberIds);

    // Format payments with member info
    const formattedPayments = paginatedPayments.map(payment => {
      const memberInfo = memberMap.get(payment.member_id) || {
        id: payment.member_id,
        full_name: 'Unknown Member',
        email: 'N/A',
        phone: 'N/A',
        referral_code: ''
      };
      
      return { ...payment, member: memberInfo };
    });

    // Calculate summary
    const summary = calculateSummary(allPayments);

    return NextResponse.json({
      success: true,
      transactions: formattedPayments,
      summary,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    });

  } catch (error: any) {
    console.error("Error fetching payments:", error);
    return NextResponse.json({
      success: false,
      error: "Failed to fetch payments",
      details: error.message
    }, { status: 500 });
  }
}

// Helper for payment approval
const processPaymentApproval = async (paymentId: string, adminId: string, notes?: string) => {
  let sourceTable = 'payment_transactions';
  let originalId = paymentId;
  let transactionData: any = null;

  // Try direct lookup first
  const { data: existingTransaction } = await supabaseAdmin
    .from("payment_transactions")
    .select("*")
    .eq("id", paymentId)
    .eq("status", "pending")
    .single();

  if (existingTransaction) {
    transactionData = existingTransaction;
    sourceTable = 'payment_transactions';
  } else {
    // Parse composite ID
    const parts = paymentId.split(':');
    if (parts.length === 2) {
      sourceTable = parts[0];
      originalId = parts[1];
      
      // Build query based on table type
      let query = supabaseAdmin
        .from(sourceTable)
        .select("*")
        .eq("id", originalId);

      // Apply status filter
      if (sourceTable === 'binary_income_history') {
        query = query.in("status", ["calculated", "pending"]);
      } else {
        query = query.eq("status", "pending");
      }
      
      const { data } = await query.single();
      transactionData = data;
      
      if (!transactionData) {
        // Try one more time with just the ID (in case status filter is too restrictive)
        const { data: retryData } = await supabaseAdmin
          .from(sourceTable)
          .select("*")
          .eq("id", originalId)
          .single();
        
        transactionData = retryData;
      }
    }
  }

  if (!transactionData) throw new Error(`Payment not found or already processed: ${paymentId}`);

  const memberId = transactionData.member_id;
  const amount = Number(
    transactionData.amount || 
    transactionData.commission_amount || 
    transactionData.income_amount || 
    transactionData.bonus_amount || 
    0
  );

  const transactionType = sourceTable === 'order_commissions' ? 'direct_commission' 
    : sourceTable === 'binary_income_history' ? 'binary_income' 
    : sourceTable === 'leg_completion_bonuses' ? 'leg_bonus'
    : transactionData.transaction_type || 'other';

  // Get admin details
  let adminName = 'Unknown Admin';
  try {
    const { data: adminUser } = await supabaseAdmin.auth.admin.getUserById(adminId);
    if (adminUser?.user) {
      const adminMeta = adminUser.user.user_metadata || {};
      adminName = adminMeta.full_name || adminMeta.name || adminUser.user.email || adminName;
    }
  } catch (err) {
    console.error("Error fetching admin:", err);
  }

  // Create/update payment transaction
  let transactionRecord;
  if (sourceTable === 'payment_transactions') {
    const { data } = await supabaseAdmin
      .from("payment_transactions")
      .update({
        status: 'completed',
        approved_by: adminId,
        processed_at: new Date().toISOString(),
        notes: notes || `Approved by ${adminName}`,
        updated_at: new Date().toISOString()
      })
      .eq("id", paymentId)
      .select()
      .single();
    transactionRecord = data;
  } else {
    const { data } = await supabaseAdmin
      .from("payment_transactions")
      .insert({
        member_id: memberId,
        amount,
        transaction_type: transactionType,
        reference_id: originalId,
        status: 'completed',
        approved_by: adminId,
        processed_at: new Date().toISOString(),
        notes: notes || `Approved from ${sourceTable} by ${adminName}`,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();
    transactionRecord = data;
  }

  // Update source table to 'paid' status (CRITICAL FIX)
  if (sourceTable !== 'payment_transactions') {
    console.log(`Updating ${sourceTable} record ${originalId} to paid status`);
    
    try {
      // First, let's check the current status of the record
      const { data: currentRecord } = await supabaseAdmin
        .from(sourceTable)
        .select("status")
        .eq("id", originalId)
        .single();
      
      console.log(`Current status of ${sourceTable} record ${originalId}:`, currentRecord?.status);
      
      // Build update data based on table type
      const updateData: any = {
        status: 'paid',
        paid_at: new Date().toISOString()
      };

      // For order_commissions table, also update payment_method
      if (sourceTable === 'order_commissions') {
        updateData.payment_method = 'manual';
      }

      // Execute the update
      const { data: updatedRecord, error: updateError } = await supabaseAdmin
        .from(sourceTable)
        .update(updateData)
        .eq("id", originalId)
        .select()
        .single();

      if (updateError) {
        console.error(`Error updating ${sourceTable}:`, updateError);
        
        // Try a simpler update (without paid_at if it's causing issues)
        const simpleUpdateData: any = {
          status: 'paid'
        };
        
        if (sourceTable === 'order_commissions') {
          simpleUpdateData.payment_method = 'manual';
        }
        
        const { data: simpleUpdate } = await supabaseAdmin
          .from(sourceTable)
          .update(simpleUpdateData)
          .eq("id", originalId)
          .select()
          .single();
        
        console.log(`Simple update result for ${sourceTable}:`, simpleUpdate ? 'Success' : 'Failed');
        
        if (!simpleUpdate) {
          throw new Error(`Failed to update ${sourceTable}: ${updateError.message}`);
        }
      } else {
        console.log(`Successfully updated ${sourceTable} record ${originalId} to paid`);
      }
    } catch (updateErr: any) {
      console.error(`Exception updating ${sourceTable}:`, updateErr);
      throw new Error(`Failed to update source table: ${updateErr.message}`);
    }
  }

  // Update member wallet
  const { data: wallet } = await supabaseAdmin
    .from("member_wallets")
    .select("*")
    .eq("member_id", memberId)
    .single();

  if (!wallet) {
    await supabaseAdmin.from("member_wallets").insert({
      member_id: memberId,
      available_balance: amount,
      locked_balance: 0,
      total_earned: amount,
      last_payout_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
  } else {
    const currentAvailable = Number(wallet.available_balance) || 0;
    const currentTotalEarned = Number(wallet.total_earned) || 0;
    
    await supabaseAdmin
      .from("member_wallets")
      .update({
        available_balance: currentAvailable + amount,
        total_earned: currentTotalEarned + amount,
        last_payout_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq("member_id", memberId);
  }

  // Create audit log
  await supabaseAdmin.from("audit_logs").insert({
    action: 'payment_approval',
    admin_id: adminId,
    admin_name: adminName,
    member_id: memberId,
    amount,
    transaction_type: transactionType,
    transaction_id: transactionRecord?.id,
    details: { 
      source_table: sourceTable, 
      original_id: originalId, 
      notes,
      updated_source_table_status: 'paid',
      timestamp: new Date().toISOString()
    },
    created_at: new Date().toISOString()
  });

  // Verify the update worked
  let verificationStatus = 'unknown';
  if (sourceTable !== 'payment_transactions') {
    const { data: verifiedRecord } = await supabaseAdmin
      .from(sourceTable)
      .select("status, paid_at")
      .eq("id", originalId)
      .single();
    
    verificationStatus = verifiedRecord?.status || 'not_found';
    console.log(`Verification: ${sourceTable} record ${originalId} now has status: ${verificationStatus}`);
  }

  return { 
    paymentId, 
    member_id: memberId, 
    amount, 
    type: transactionType, 
    transaction_id: transactionRecord?.id,
    source_table_updated: sourceTable,
    source_table_status: verificationStatus,
    verification: verificationStatus === 'paid' ? 'success' : 'failed'
  };
};
// POST: Approve payments
export async function POST(req: Request) {
  try {
    const { payment_ids, admin_id, notes } = await req.json();
    
    if (!payment_ids?.length) {
      return NextResponse.json({ error: "Payment IDs array required" }, { status: 400 });
    }
    if (!admin_id) {
      return NextResponse.json({ error: "Admin ID required" }, { status: 400 });
    }

    const results = [];
    const failed = [];
    let totalApprovedAmount = 0;

    for (const paymentId of payment_ids) {
      try {
        const result = await processPaymentApproval(paymentId, admin_id, notes);
        results.push(result);
        totalApprovedAmount += result.amount;
      } catch (error: any) {
        failed.push({ paymentId, error: error.message });
      }
    }

    return NextResponse.json({
      success: true,
      approved_count: results.length,
      failed_count: failed.length,
      total_amount: totalApprovedAmount,
      results,
      failed: failed.length > 0 ? failed : undefined,
      summary: { success_rate: (results.length / payment_ids.length) * 100 }
    });

  } catch (error: any) {
    console.error("Payment approval error:", error);
    return NextResponse.json({
      success: false,
      error: "Failed to process payments",
      details: error.message
    }, { status: 500 });
  }
}

// Helper for payment rejection
const processPaymentRejection = async (paymentId: string, adminId: string, rejectionReason?: string) => {
  let sourceTable = 'payment_transactions';
  let originalId = paymentId;

  if (paymentId.includes(':')) {
    const parts = paymentId.split(':');
    sourceTable = parts[0];
    originalId = parts[1];
  }

  // Get admin details
  let adminName = 'Unknown Admin';
  try {
    const { data: adminUser } = await supabaseAdmin.auth.admin.getUserById(adminId);
    if (adminUser?.user) {
      const adminMeta = adminUser.user.user_metadata || {};
      adminName = adminMeta.full_name || adminMeta.name || adminUser.user.email || adminName;
    }
  } catch (err) {
    console.error("Error fetching admin:", err);
  }

  const rejectionNotes = rejectionReason ? `Rejected: ${rejectionReason}` : `Rejected by ${adminName}`;
  const statusFilter = sourceTable === 'binary_income_history' ? ["calculated", "pending"] : "pending";
  
  // For order_commissions table, status should be 'cancelled' as per your table constraint
  const newStatus = sourceTable === 'order_commissions' ? 'cancelled' : 'rejected';

  // Update the record
  let result;
  const updateData: any = {
    status: newStatus,
    notes: rejectionNotes
  };

  // Try with updated_at, fallback without it
  try {
    updateData.updated_at = new Date().toISOString();
    const { data } = await supabaseAdmin
      .from(sourceTable)
      .update(updateData)
      .eq("id", originalId)
      .eq("status", Array.isArray(statusFilter) ? statusFilter : statusFilter)
      .select()
      .single();
    result = data;
  } catch {
    delete updateData.updated_at;
    const { data } = await supabaseAdmin
      .from(sourceTable)
      .update(updateData)
      .eq("id", originalId)
      .eq("status", Array.isArray(statusFilter) ? statusFilter : statusFilter)
      .select()
      .single();
    result = data;
  }

  // Create audit log
  await supabaseAdmin.from("audit_logs").insert({
    action: 'payment_rejection',
    admin_id: adminId,
    admin_name: adminName,
    details: { 
      payment_id: paymentId, 
      rejection_reason: rejectionReason, 
      source_table: sourceTable,
      updated_status: newStatus
    },
    created_at: new Date().toISOString()
  });

  return result;
};

// PATCH: Reject payment
export async function PATCH(req: Request) {
  try {
    const { payment_id, admin_id, rejection_reason } = await req.json();
    
    if (!payment_id || !admin_id) {
      return NextResponse.json({ error: "Payment ID and admin ID required" }, { status: 400 });
    }

    const result = await processPaymentRejection(payment_id, admin_id, rejection_reason);

    return NextResponse.json({
      success: true,
      payment: result,
      message: "Payment rejected successfully"
    });

  } catch (error: any) {
    console.error("Error rejecting payment:", error);
    return NextResponse.json({
      success: false,
      error: "Failed to reject payment",
      details: error.message
    }, { status: 500 });
  }
}

// DELETE: Delete payment
export async function DELETE(req: Request) {
  try {
    const { payment_id, admin_id } = await req.json();
    
    if (!payment_id || !admin_id) {
      return NextResponse.json({ error: "Payment ID and admin ID required" }, { status: 400 });
    }

    const { error } = await supabaseAdmin
      .from("payment_transactions")
      .update({
        status: 'cancelled',
        notes: `Deleted by admin ${admin_id}`,
        updated_at: new Date().toISOString()
      })
      .eq("id", payment_id)
      .eq("status", "pending");

    if (error) throw error;

    return NextResponse.json({
      success: true,
      message: "Payment deleted successfully"
    });

  } catch (error: any) {
    console.error("Error deleting payment:", error);
    return NextResponse.json({
      success: false,
      error: "Failed to delete payment"
    }, { status: 500 });
  }
}