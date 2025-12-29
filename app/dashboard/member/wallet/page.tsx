"use client";

import React, { useEffect, useState } from "react";
import { 
  Wallet, 
  TrendingUp, 
  Clock,
  CreditCard,
  Download,
  Filter,
  MoreVertical,
  CheckCircle,
  XCircle,
  RefreshCw,
  BarChart3,
  DollarSign
} from "lucide-react";
import { useAuth } from '@/src/lib/auth-context';

interface WalletData {
  success: boolean;
  wallet: {
    available_balance: number;
    locked_balance: number;
    total_earned: number;
    last_payout_at?: string;
  };
  transactions: any[];
  income_breakdown: { income_type: string; total: number }[];
  summary: {
    total_earned: number;
    available: number;
    pending: number;
    last_payout?: string;
  };
}

export default function WalletPage() {
  const { user } = useAuth();
  const [data, setData] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState("all");

  useEffect(() => {
    async function fetchWallet() {
      if (!user?.id) return;
      try {
        setLoading(true);
        const response = await fetch(`/api/member/wallet?user_id=${user.id}`);
        const result = await response.json();
        if (result.success) setData(result);
      } catch (error) {
        console.error("Error fetching wallet:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchWallet();
  }, [user?.id]);

  const formatCurr = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2
    }).format(amount || 0);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  const filteredTransactions = data?.transactions.filter(tx => {
    if (activeFilter === "all") return true;
    if (activeFilter === "income") return !tx.type?.includes('withdrawal');
    if (activeFilter === "withdrawal") return tx.type?.includes('withdrawal');
    return tx.status === activeFilter;
  }) || [];

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-linear-to-b from-gray-50 to-white p-4 md:p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 animate-pulse">Loading your financial dashboard...</p>
        </div>
      </div>
    );
  }

  const stats = [
    {
      title: "Available Balance",
      amount: data?.summary.available || 0,
      icon: <Wallet className="w-6 h-6" />,
      color: "from-emerald-500 to-emerald-600",
      bg: "bg-emerald-50",
      text: "text-emerald-700"
    },
    {
      title: "Pending Balance",
      amount: data?.summary.pending || 0,
      icon: <Clock className="w-6 h-6" />,
      color: "from-amber-500 to-amber-600",
      bg: "bg-amber-50",
      text: "text-amber-700"
    },
    {
      title: "Total Earnings",
      amount: data?.summary.total_earned || 0,
      icon: <TrendingUp className="w-6 h-6" />,
      color: "from-blue-500 to-blue-600",
      bg: "bg-blue-50",
      text: "text-blue-700"
    }
  ];

  return (
    <div className="min-h-screen bg-linear-to-b from-gray-50 to-white p-4 md:p-6">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Financial Dashboard</h1>
            <p className="text-gray-600 mt-1">Track your earnings and manage payouts</p>
          </div>
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors font-medium">
              <Filter className="w-4 h-4" />
              Filter
            </button>
            <button className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-medium transition-colors shadow-sm">
              <Download className="w-4 h-4" />
              Withdraw Funds
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {stats.map((stat, index) => (
            <div key={index} className={`${stat.bg} rounded-2xl p-6 border border-gray-100 shadow-sm`}>
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-xl ${stat.bg} bg-opacity-50`}>
                  <div className={stat.text}>{stat.icon}</div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-600 mb-1">{stat.title}</p>
                  <h3 className="text-2xl font-bold text-gray-900">{formatCurr(stat.amount)}</h3>
                </div>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className={`h-2 rounded-full bg-linear-to-r ${stat.color}`} style={{
                  width: `${Math.min((stat.amount / (data?.summary.total_earned || stat.amount || 1)) * 100, 100)}%`
                }}></div>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Transactions Panel */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Recent Transactions</h2>
                  <p className="text-gray-600 text-sm mt-1">All your income and withdrawal activities</p>
                </div>
                <div className="flex items-center gap-2">
                  {["all", "income", "pending", "completed"].map(filter => (
                    <button
                      key={filter}
                      onClick={() => setActiveFilter(filter)}
                      className={`px-3 py-1.5 text-sm font-medium rounded-lg capitalize transition-colors ${
                        activeFilter === filter 
                          ? "bg-emerald-100 text-emerald-700" 
                          : "text-gray-600 hover:bg-gray-100"
                      }`}
                    >
                      {filter}
                    </button>
                  ))}
                </div>
              </div>
              
              <div className="divide-y divide-gray-100">
                {filteredTransactions.length > 0 ? (
                  filteredTransactions.map((tx) => (
                    <div key={tx.id} className="p-6 hover:bg-gray-50 transition-colors group">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={`p-3 rounded-xl ${
                            tx.type?.includes('withdrawal') ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'
                          }`}>
                            {tx.type?.includes('withdrawal') ? (
                              <CreditCard className="w-5 h-5" />
                            ) : (
                              <DollarSign className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <h4 className="font-medium text-gray-900 capitalize">
                              {tx.type?.replace(/_/g, ' ') || 'Transaction'}
                            </h4>
                            <p className="text-sm text-gray-600 mt-1">{tx.notes}</p>
                            <div className="flex items-center gap-3 mt-2">
                              <span className="text-xs font-medium px-2 py-1 rounded-full bg-gray-100 text-gray-700">
                                {tx.source}
                              </span>
                              <span className="text-xs text-gray-500">
                                {formatDate(tx.created_at)}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-lg font-bold ${
                            tx.type?.includes('withdrawal') ? 'text-red-600' : 'text-emerald-600'
                          }`}>
                            {tx.type?.includes('withdrawal') ? '-' : '+'}{formatCurr(tx.amount)}
                          </div>
                          <div className="mt-2">
                            <StatusBadge status={tx.status} />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-12 text-center">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <BarChart3 className="w-8 h-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-2">No transactions found</h3>
                    <p className="text-gray-600">No transactions match your current filter</p>
                  </div>
                )}
              </div>

              {filteredTransactions.length > 0 && (
                <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
                  <p className="text-sm text-gray-600">
                    Showing {filteredTransactions.length} of {data?.transactions.length} transactions
                  </p>
                  <button className="flex items-center gap-2 text-sm font-medium text-emerald-600 hover:text-emerald-700">
                    <RefreshCw className="w-4 h-4" />
                    Refresh Data
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Income Breakdown & Quick Actions */}
          <div className="space-y-8">
            {/* Income Breakdown */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Income Breakdown</h2>
                  <p className="text-gray-600 text-sm mt-1">Distribution by source</p>
                </div>
                <MoreVertical className="w-5 h-5 text-gray-400" />
              </div>

              <div className="space-y-6">
                {data?.income_breakdown.map((item, index) => {
                  const percentage = (item.total / (data.summary.total_earned || 1)) * 100;
                  const colors = [
                    "bg-emerald-500", "bg-amber-500", "bg-blue-500", 
                    "bg-purple-500", "bg-rose-500"
                  ];
                  
                  return (
                    <div key={index} className="group">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium text-gray-700 capitalize">
                          {item.income_type.replace(/_/g, ' ')}
                        </span>
                        <span className="font-bold text-gray-900">{formatCurr(item.total)}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-full bg-gray-100 rounded-full h-2.5 flex-1">
                          <div 
                            className={`h-2.5 rounded-full ${colors[index % colors.length]} transition-all duration-500 group-hover:opacity-90`}
                            style={{ width: `${Math.min(percentage, 100)}%` }}
                          ></div>
                        </div>
                        <span className="text-sm font-medium text-gray-600 min-w-10 text-right">
                          {percentage.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
                
                {(!data?.income_breakdown || data.income_breakdown.length === 0) && (
                  <div className="text-center py-8">
                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <BarChart3 className="w-6 h-6 text-gray-400" />
                    </div>
                    <p className="text-gray-600">No income data available yet</p>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="bg-linear-to-br from-emerald-50 to-amber-50 rounded-2xl border border-emerald-100 p-6">
              <h3 className="font-bold text-gray-900 mb-4">Wallet Summary</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Last Payout</span>
                  <span className="font-medium text-gray-900">
                    {data?.summary.last_payout ? formatDate(data.summary.last_payout) : 'Never'}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Total Transactions</span>
                  <span className="font-medium text-gray-900">{data?.transactions.length || 0}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Income Sources</span>
                  <span className="font-medium text-gray-900">{data?.income_breakdown.length || 0}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const s = status?.toLowerCase() || 'pending';
  const config: any = {
    completed: { color: "bg-emerald-100 text-emerald-800", icon: <CheckCircle className="w-3 h-3" /> },
    pending: { color: "bg-amber-100 text-amber-800", icon: <Clock className="w-3 h-3" /> },
    failed: { color: "bg-red-100 text-red-800", icon: <XCircle className="w-3 h-3" /> },
    cancelled: { color: "bg-gray-100 text-gray-800", icon: <XCircle className="w-3 h-3" /> }
  };
  
  const { color, icon } = config[s] || config.pending;
  
  return (
    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ${color}`}>
      {icon}
      <span className="capitalize">{s}</span>
    </div>
  );
}