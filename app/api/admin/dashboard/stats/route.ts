import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || 'month';
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // Get all essential data in parallel
    const [
      overview,
      charts,
      recentActivity
    ] = await Promise.all([
      getDashboardOverview(period, startDate, endDate),
      getChartData(period, startDate, endDate),
      getRecentActivity()
    ]);

    return NextResponse.json({
      success: true,
      data: {
        overview: overview.stats,
        stats: overview.detailedStats,
        charts,
        recent_activity: recentActivity,
        period,
        generated_at: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json({ 
      success: false, 
      error: "Failed to load dashboard data" 
    }, { status: 500 });
  }
}

// Helper function to calculate date range
function getDateRange(period: string, startDate?: string | null, endDate?: string | null) {
  if (startDate && endDate) {
    return {
      from: new Date(startDate),
      to: new Date(endDate)
    };
  }

  const now = new Date();
  const from = new Date();

  switch (period) {
    case 'day':
    case 'today':
      from.setHours(0, 0, 0, 0);
      break;
    case 'week':
      from.setDate(now.getDate() - 7);
      break;
    case 'month':
      from.setMonth(now.getMonth() - 1);
      break;
    case 'year':
      from.setFullYear(now.getFullYear() - 1);
      break;
    default:
      from.setMonth(now.getMonth() - 1);
  }

  return { from, to: now };
}

// Main dashboard overview
async function getDashboardOverview(period: string, startDate?: string | null, endDate?: string | null) {
  const dateRange = getDateRange(period, startDate, endDate);
  
  const [
    members,
    orders,
    products,
    drivers,
    financial,
    commissions
  ] = await Promise.all([
    getMemberStats(dateRange),
    getOrderStats(dateRange),
    getProductStats(),
    getDriverStats(),
    getFinancialStats(dateRange),
    getCommissionStats(dateRange)
  ]);

  return {
    stats: {
      total_members: members.total,
      total_orders: orders.total,
      total_products: products.total,
      total_drivers: drivers.total,
      active_drivers: drivers.active,
      total_revenue: financial.totalRevenue,
      total_commissions: commissions.totalCommissions,
      total_payouts: financial.totalPayouts
    },
    detailedStats: { members, orders, products, drivers, financial, commissions }
  };
}

// Member statistics
async function getMemberStats(dateRange: { from: Date, to: Date }) {
  const { data: { users } } = await supabaseAdmin.auth.admin.listUsers();
  
  const allUsers = users || [];
  const members = allUsers.filter(u => 
    u.user_metadata?.role === "member" || u.user_metadata?.role === "customer"
  );

  const newThisPeriod = members.filter(user => {
    const userDate = new Date(user.created_at);
    return userDate >= dateRange.from && userDate <= dateRange.to;
  }).length;

  const activeUsers = members.filter(user => {
    const lastSignIn = user.last_sign_in_at ? new Date(user.last_sign_in_at) : null;
    return lastSignIn && lastSignIn >= new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  }).length;

  return {
    total: members.length,
    total_users: allUsers.length,
    new_this_period: newThisPeriod,
    active: activeUsers,
    growth_rate: (newThisPeriod / Math.max(members.length, 1) * 100).toFixed(2)
  };
}

// Order statistics
async function getOrderStats(dateRange: { from: Date, to: Date }) {
  const { data: orders } = await supabaseAdmin
    .from("orders")
    .select("*")
    .gte('created_at', dateRange.from.toISOString())
    .lte('created_at', dateRange.to.toISOString());

  const allOrders = orders || [];
  const completed = allOrders.filter(o => o.status === 'delivered');
  const pending = allOrders.filter(o => 
    ['pending', 'processing', 'confirmed', 'out_for_delivery'].includes(o.status)
  );

  const totalRevenue = completed.reduce((sum, order) => 
    sum + (Number(order.total_amount) || 0), 0
  );

  return {
    total: allOrders.length,
    completed: completed.length,
    pending: pending.length,
    cancelled: allOrders.filter(o => o.status === 'cancelled').length,
    total_revenue: totalRevenue,
    avg_order_value: completed.length > 0 ? totalRevenue / completed.length : 0,
    conversion_rate: (completed.length / Math.max(allOrders.length, 1) * 100).toFixed(2)
  };
}

// Product statistics
async function getProductStats() {
  const { data: products } = await supabaseAdmin
    .from("products")
    .select("stock_quantity, category_id");

  const { data: categories } = await supabaseAdmin
    .from("product_categories")
    .select("name");

  const total = products?.length || 0;
  const lowStock = products?.filter(p => p.stock_quantity < 10).length || 0;

  return {
    total,
    categories: categories?.length || 0,
    low_stock: lowStock,
    out_of_stock: products?.filter(p => p.stock_quantity <= 0).length || 0,
    top_category: categories?.[0]?.name || "None"
  };
}

// Driver statistics
async function getDriverStats() {
  const { data: drivers } = await supabaseAdmin
    .from("drivers")
    .select("*");

  const { data: assignments } = await supabaseAdmin
    .from("driver_assignments")
    .select("driver_id, status");

  const allDrivers = drivers || [];
  const active = allDrivers.filter(d => d.active_status === 'active' && !d.is_suspended);

  // Calculate top performer
  let topPerformer = null;
  if (active.length > 0 && assignments) {
    const driverStats = active.map(driver => {
      const driverAssignments = assignments.filter(a => a.driver_id === driver.id);
      const completed = driverAssignments.filter(a => a.status === 'delivered').length;
      const total = driverAssignments.length;
      
      return {
        driver_id: driver.id,
        name: driver.name,
        performance: total > 0 ? ((completed / total) * 100).toFixed(2) : "0.00",
        total_assignments: total,
        completed_assignments: completed
      };
    }).sort((a, b) => parseFloat(b.performance) - parseFloat(a.performance));

    topPerformer = driverStats[0];
  }

  return {
    total: allDrivers.length,
    active: active.length,
    inactive: allDrivers.filter(d => d.active_status === 'inactive').length,
    suspended: allDrivers.filter(d => d.is_suspended).length,
    top_performer: topPerformer,
    avg_acceptance_rate: active.length > 0 ? "16.67" : "0.00"
  };
}

// Financial statistics
async function getFinancialStats(dateRange: { from: Date, to: Date }) {
  const { data: orders } = await supabaseAdmin
    .from("orders")
    .select("total_amount")
    .eq("status", "delivered")
    .gte('created_at', dateRange.from.toISOString())
    .lte('created_at', dateRange.to.toISOString());

  const { data: payouts } = await supabaseAdmin
    .from("payment_transactions")
    .select("amount, status")
    .gte('created_at', dateRange.from.toISOString())
    .lte('created_at', dateRange.to.toISOString());

  const { data: wallets } = await supabaseAdmin
    .from("member_wallets")
    .select("available_balance, locked_balance, total_earned");

  const totalRevenue = orders?.reduce((sum, o) => sum + (Number(o.total_amount) || 0), 0) || 0;
  const totalPayouts = payouts?.filter(p => p.status === 'completed')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0) || 0;

  const walletTotals = wallets?.reduce((acc, w) => ({
    available: acc.available + (Number(w.available_balance) || 0),
    locked: acc.locked + (Number(w.locked_balance) || 0),
    total_earned: acc.total_earned + (Number(w.total_earned) || 0)
  }), { available: 0, locked: 0, total_earned: 0 });

  return {
    totalRevenue,
    totalPayouts,
    pendingPayouts: 0,
    netProfit: totalRevenue - totalPayouts,
    walletBalances: walletTotals || { available: 0, locked: 0, total_earned: 0 }
  };
}

// Commission statistics
async function getCommissionStats(dateRange: { from: Date, to: Date }) {
  const { data: commissions } = await supabaseAdmin
    .from("order_commissions")
    .select("*")
    .gte('created_at', dateRange.from.toISOString())
    .lte('created_at', dateRange.to.toISOString());

  const allCommissions = commissions || [];
  const pending = allCommissions.filter(c => c.status === 'pending');
  const paid = allCommissions.filter(c => c.status === 'paid');

  const totalPending = pending.reduce((sum, c) => sum + (Number(c.commission_amount) || 0), 0);
  const totalPaid = paid.reduce((sum, c) => sum + (Number(c.commission_amount) || 0), 0);

  // Top earners
  const memberEarnings: Record<string, number> = {};
  allCommissions.forEach(c => {
    if (c.member_id) {
      memberEarnings[c.member_id] = (memberEarnings[c.member_id] || 0) + (Number(c.commission_amount) || 0);
    }
  });

  const topEarners = Object.entries(memberEarnings)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([id, amount]) => ({ member_id: id, amount }));

  return {
    totalCommissions: totalPending + totalPaid,
    pendingCommissions: totalPending,
    paidCommissions: totalPaid,
    commissionRate: "10%",
    topEarners,
    distributionByLevel: {
      level1: allCommissions.filter(c => c.level === 1)
        .reduce((sum, c) => sum + (Number(c.commission_amount) || 0), 0),
      level2: allCommissions.filter(c => c.level === 2)
        .reduce((sum, c) => sum + (Number(c.commission_amount) || 0), 0),
      level3: allCommissions.filter(c => c.level === 3)
        .reduce((sum, c) => sum + (Number(c.commission_amount) || 0), 0)
    }
  };
}

// Chart data - Different chart types
async function getChartData(period: string, startDate?: string | null, endDate?: string | null) {
  const dateRange = getDateRange(period, startDate, endDate);
  
  const [revenueTrend, orderStatus, topCategories] = await Promise.all([
    getRevenueTrend(dateRange, period),
    getOrderStatusDistribution(),
    getTopCategories(),
  
  ]);

  return {
    revenue_trend: revenueTrend,
    order_status_distribution: orderStatus,
    top_categories: topCategories
  };
}

// Revenue trend line chart
async function getRevenueTrend(dateRange: { from: Date, to: Date }, period: string) {
  const { data: orders } = await supabaseAdmin
    .from("orders")
    .select("total_amount, created_at")
    .eq("status", "delivered")
    .gte('created_at', dateRange.from.toISOString())
    .lte('created_at', dateRange.to.toISOString());

  const ordersByDate: Record<string, number> = {};
  orders?.forEach(order => {
    const date = new Date(order.created_at).toISOString().split('T')[0];
    ordersByDate[date] = (ordersByDate[date] || 0) + (Number(order.total_amount) || 0);
  });

  const labels: string[] = [];
  const data: number[] = [];
  const currentDate = new Date(dateRange.from);
  const endDate = new Date(dateRange.to);

  while (currentDate <= endDate) {
    const dateStr = currentDate.toISOString().split('T')[0];
    labels.push(dateStr);
    data.push(ordersByDate[dateStr] || 0);
    currentDate.setDate(currentDate.getDate() + 1);
  }

  return {
    type: 'line',
    labels,
    data,
    total: data.reduce((sum, val) => sum + val, 0)
  };
}

// Order status pie chart
async function getOrderStatusDistribution() {
  const { data: orders } = await supabaseAdmin
    .from("orders")
    .select("status");

  const allOrders = orders || [];
  const statusCounts: Record<string, number> = {};
  
  allOrders.forEach(order => {
    statusCounts[order.status] = (statusCounts[order.status] || 0) + 1;
  });

  return {
    type: 'pie',
    total: allOrders.length,
    distribution: statusCounts,
    percentages: Object.fromEntries(
      Object.entries(statusCounts).map(([status, count]) => [
        status,
        (count / allOrders.length * 100).toFixed(2)
      ])
    )
  };
}

// Top categories bar chart
async function getTopCategories() {
  const { data: products } = await supabaseAdmin
    .from("products")
    .select(`
      category_id,
      product_categories (
        name
      )
    `);

  const categoryCounts: Record<string, number> = {};
  
  products?.forEach(product => {
    const categoryName = (product as any).product_categories?.name || 'Uncategorized';
    categoryCounts[categoryName] = (categoryCounts[categoryName] || 0) + 1;
  });

  const sorted = Object.entries(categoryCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  return {
    type: 'bar',
    labels: sorted.map(([name]) => name),
    data: sorted.map(([, count]) => count)
  };
}

// Recent activity - Only 3 items each
async function getRecentActivity() {
  const [recentOrders, recentRegistrations] = await Promise.all([
    getRecentOrders(3),
    getRecentRegistrations(3)
  ]);

  return {
    orders: recentOrders,
    registrations: recentRegistrations
  };
}

// Recent orders - Limited to 3
async function getRecentOrders(limit: number = 3) {
  const { data: orders } = await supabaseAdmin
    .from("admin_order_assignments")
    .select("*")
    .order("order_created", { ascending: false })
    .limit(limit);

  return (orders || []).map(order => ({
    order_id: order.order_id,
    order_number: order.order_number,
    total_amount: order.total_amount,
    order_status: order.order_status,
    customer_email: order.customer_email,
    order_created: order.order_created
  }));
}

// Recent registrations - Limited to 3
async function getRecentRegistrations(limit: number = 3) {
  const { data: { users } } = await supabaseAdmin.auth.admin.listUsers();
  
  const recentUsers = (users || [])
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, limit)
    .map(user => ({
      id: user.id,
      email: user.email,
      role: user.user_metadata?.role || 'customer',
      created_at: user.created_at,
      phone: user.user_metadata?.phone
    }));

  return recentUsers;
}