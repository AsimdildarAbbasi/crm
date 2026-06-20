import React from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.ts";
import { DashboardMetrics } from "../types.ts";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from "recharts";
import {
  Coins,
  TrendingUp,
  Target,
  Sparkles,
  RefreshCw,
  Award,
  AlertCircle
} from "lucide-react";

interface DashboardProps {
  onRefreshed?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onRefreshed }) => {
  const { data: metrics, isLoading, isError, error, refetch } = useQuery<DashboardMetrics>({
    queryKey: ["analytics"],
    queryFn: async () => {
      const res = await api.get("/api/analytics");
      return res.data;
    }
  });

  const handleManualRefresh = () => {
    refetch();
    if (onRefreshed) {
      onRefreshed();
    }
  };

  if (isLoading) {
    return (
      <div id="loading-dashboard" className="flex flex-col items-center justify-center p-20 space-y-4">
        <RefreshCw className="w-10 h-10 text-indigo-600 animate-spin" />
        <p className="text-gray-500 font-medium">Assembling sales intelligence data...</p>
      </div>
    );
  }

  if (isError || !metrics) {
    return (
      <div id="error-dashboard" className="bg-red-50 border border-red-200 text-red-800 p-6 rounded-xl flex items-start gap-4">
        <AlertCircle className="w-6 h-6 shrink-0 text-red-600 mt-0.5" />
        <div>
          <h3 className="font-semibold text-lg">Failed to load CRM Analytics</h3>
          <p className="text-sm text-red-600 mt-1">{(error as any)?.message || "Database connection time-out. Make sure to seed the database if it is empty."}</p>
          <button
            onClick={() => refetch()}
            className="mt-3 px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            Retry Analytics Compilation
          </button>
        </div>
      </div>
    );
  }

  // Format currency
  const formatValue = (val: number | string) => {
    const num = typeof val === "string" ? parseFloat(val) : val;
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0
    }).format(num);
  };

  // Prepare chart datasets
  const stageChartData = Object.entries(metrics.stagesSummary).map(([stage, summary]) => ({
    stage,
    value: summary.value,
    count: summary.count
  }));

  const COLORS = ["#6366f1", "#06b6d4", "#f59e0b", "#3b82f6", "#10b981", "#ef4444"];

  const hasData = metrics.activeLeadsCount > 0;

  return (
    <div id="dashboard-analytics" className="space-y-8 animate-fade-in">
      {/* Header and Refresh Button */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight font-display uppercase">Active Intelligence</h1>
          <p className="text-xs text-slate-500">Real-time analytical pipelines, transaction values, and performance indicators.</p>
        </div>
        <button
          onClick={handleManualRefresh}
          className="self-start sm:self-auto flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-2xs transition-all cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-slate-500" />
          Update Metrics
        </button>
      </div>

      {!hasData && (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4 shadow-2xs">
          <Sparkles className="w-10 h-10 text-indigo-500 mx-auto" />
          <div className="max-w-md mx-auto">
            <h3 className="text-sm font-bold text-slate-900 font-display">CRM Dashboard is Empty</h3>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">There are currently no active deal files logged on this workspace. Head over to the &quot;Team Workspace&quot; tab to trigger the database seed, or create custom leads in the Leads tab.</p>
          </div>
        </div>
      )}

      {/* Top Value Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric Card 1 */}
        <div id="metric-total-revenue" className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Closed Won Revenue</p>
            <h3 className="text-2xl font-black text-slate-900 tracking-tight font-sans">{formatValue(metrics.totalRevenue)}</h3>
            <p className="text-[10px] text-emerald-600 font-bold">★ Aggregated earnings</p>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-100 text-slate-700 rounded-lg">
            <Coins className="w-5 h-5 text-slate-600" />
          </div>
        </div>

        {/* Metric Card 2 */}
        <div id="metric-pipeline-velocity" className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Forecasted Opportunity</p>
            <h3 className="text-2xl font-black text-slate-900 tracking-tight font-sans">{formatValue(metrics.pipelineVelocity)}</h3>
            <p className="text-[10px] text-indigo-600 font-bold">✎ Active negotiations</p>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-100 text-slate-700 rounded-lg">
            <TrendingUp className="w-5 h-5 text-slate-600" />
          </div>
        </div>

        {/* Metric Card 3 */}
        <div id="metric-win-rate" className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Completed Win Rate</p>
            <h3 className="text-2xl font-black text-slate-900 tracking-tight font-sans">{metrics.winRate}%</h3>
            <div className="w-24 bg-slate-100 rounded-full h-1 mt-2">
              <div
                className="bg-slate-900 h-1 rounded-full animate-pulse"
                style={{ width: `${Math.min(metrics.winRate, 100)}%` }}
              ></div>
            </div>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-100 text-slate-700 rounded-lg">
            <Award className="w-5 h-5 text-slate-600" />
          </div>
        </div>

        {/* Metric Card 4 */}
        <div id="metric-active-deals" className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Workspace Leads</p>
            <h3 className="text-2xl font-black text-slate-900 tracking-tight font-sans">{metrics.activeLeadsCount}</h3>
            <p className="text-[10px] text-sky-600 font-bold">⚑ Active pipeline files</p>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-100 text-slate-700 rounded-lg">
            <Target className="w-5 h-5 text-slate-600" />
          </div>
        </div>
      </div>

      {hasData && (
        <>
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Visual Chart 1: Revenue & Forecast Area Chart */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs">
              <div className="mb-4">
                <h3 className="font-semibold text-slate-900 text-sm font-display uppercase tracking-tight">Growth Trajectory Status</h3>
                <p className="text-[11px] text-slate-400">Monthly conversion of won revenues against open opportunities.</p>
              </div>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={metrics.monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorPipeline" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="month" stroke="#94a3b8" fontSize={10} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} tickFormatter={(v) => `$${v}`} />
                    <Tooltip formatter={(value) => [`$${parseFloat(value as any).toLocaleString()}`, undefined]} />
                    <Area type="monotone" dataKey="revenue" name="Closed Revenue" stroke="#10b981" strokeWidth={1.5} fillOpacity={1} fill="url(#colorRevenue)" />
                    <Area type="monotone" dataKey="pipeline" name="Opportunity Pipeline" stroke="#6366f1" strokeWidth={1.5} fillOpacity={1} fill="url(#colorPipeline)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Visual Chart 2: Pipeline Deal Distribution by Stage */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs">
              <div className="mb-4">
                <h3 className="font-semibold text-slate-900 text-sm font-display uppercase tracking-tight">Pipeline Deal Volume</h3>
                <p className="text-[11px] text-slate-400">Aggregated financial values distribution per deal pipeline status.</p>
              </div>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stageChartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="stage" stroke="#94a3b8" fontSize={10} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} tickFormatter={(v) => `$${v}`} />
                    <Tooltip formatter={(value) => [`$${parseFloat(value as any).toLocaleString()}`, "Financial Value"]} />
                    <Bar dataKey="value" name="Value" radius={[4, 4, 0, 0]}>
                      {stageChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Hot Deals Grid Panel */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-2xs">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h3 className="font-semibold text-slate-900 text-sm font-display uppercase tracking-tight">Opportunity High-Scores</h3>
                <p className="text-[11px] text-slate-400">Highest-valued and highest scored prospective deals.</p>
              </div>
              <span className="text-[10px] bg-slate-900 text-slate-100 px-2.5 py-1 font-bold uppercase tracking-wide rounded-full flex items-center gap-1 font-mono">
                <Sparkles className="w-3 h-3 text-indigo-400" /> Hot Prospects
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {metrics.hotLeads.map((lead) => {
                const isWon = lead.stage === "Won";
                const isLost = lead.stage === "Lost";
                return (
                  <div
                    key={lead.id}
                    className="border border-slate-200 bg-white hover:border-slate-300 hover:shadow-3xs p-4 rounded-xl transition-all relative flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <span className={`text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full ${
                          isWon ? "bg-emerald-50 text-emerald-700 border border-emerald-100" :
                          isLost ? "bg-red-50 text-red-700 border border-red-100" :
                          "bg-indigo-50 text-indigo-700 border border-indigo-100"
                        }`}>
                          {lead.stage}
                        </span>
                        <div className="flex items-center gap-0.5 text-[10px] text-amber-500 font-bold">
                          🔥 {lead.score}%
                        </div>
                      </div>
                      <h4 className="font-bold text-slate-900 text-xs line-clamp-2 mt-2 leading-relaxed">{lead.title}</h4>
                      <p className="text-[10px] text-slate-400 mt-1">👤 {lead.contactName}</p>
                    </div>

                    <div className="mt-4 pt-2 border-t border-slate-100">
                      <p className="text-[9px] text-slate-400 uppercase font-semibold">Value</p>
                      <p className="font-bold text-slate-900 text-sm">{formatValue(lead.estimatedValue)}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
export default Dashboard;
