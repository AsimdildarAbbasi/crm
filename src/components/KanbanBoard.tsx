import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.ts";
import { Lead } from "../types.ts";
import { useAuth } from "./AuthContext.tsx";
import {
  ChevronsLeft,
  ChevronsRight,
  Sparkles,
  RefreshCw,
  Building2,
  Phone,
  Mail,
  User,
  AlertCircle,
  TrendingUp,
  Tag,
  CheckCircle2,
  XCircle,
  MoveLeft,
  MoveRight
} from "lucide-react";

const STAGES = ["New", "Contacted", "Qualified", "Proposal", "Won", "Lost"] as const;

export const KanbanBoard: React.FC = () => {
  const queryClient = useQueryClient();
  const { dbProfile } = useAuth();
  const [movingLeadId, setMovingLeadId] = useState<number | null>(null);

  // Fetch all leads (client-side filters bypassed on kanban view to show whole pipeline)
  const { data: leadsResponse, isLoading, isError, refetch } = useQuery<{ data: Lead[] }>({
    queryKey: ["leads", "kanban"],
    queryFn: async () => {
      const res = await api.get("/api/leads", {
        params: { limit: 100 } // Get a comprehensive list
      });
      return res.data;
    }
  });

  // Shift Lead Stage Mutation
  const updateStageMutation = useMutation({
    mutationFn: async ({ id, newStage }: { id: number; newStage: string }) => {
      const res = await api.put(`/api/leads/${id}`, { stage: newStage });
      return res.data;
    },
    onSuccess: () => {
      // Invalidate queries to refresh data across components
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      setMovingLeadId(null);
    },
    onError: (err: any) => {
      alert("Failed to transition pipeline stage: " + (err.response?.data?.error || err.message));
      setMovingLeadId(null);
    }
  });

  const handleMoveStage = (leadId: number, currentStage: string, direction: "left" | "right") => {
    const currentIndex = STAGES.indexOf(currentStage as any);
    if (currentIndex === -1) return;

    let newIndex = currentIndex;
    if (direction === "left" && currentIndex > 0) {
      newIndex = currentIndex - 1;
    } else if (direction === "right" && currentIndex < STAGES.length - 1) {
      newIndex = currentIndex + 1;
    }

    if (newIndex !== currentIndex) {
      setMovingLeadId(leadId);
      updateStageMutation.mutate({ id: leadId, newStage: STAGES[newIndex] });
    }
  };

  if (isLoading) {
    return (
      <div id="loading-kanban" className="flex flex-col items-center justify-center p-20 space-y-4">
        <RefreshCw className="w-10 h-10 text-indigo-600 animate-spin" />
        <p className="text-gray-500 font-medium">Assembling Kanban interactive view...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div id="error-kanban" className="text-center p-12 bg-red-50 text-red-700 border border-red-100 rounded-2xl">
        <AlertCircle className="w-12 h-12 text-red-600 mx-auto mb-4 animate-bounce" />
        <p className="font-semibold">Failed to stream leads pipeline dataset.</p>
        <button
          onClick={() => refetch()}
          className="mt-4 px-4 py-2 bg-indigo-600 text-white rounded-xl font-medium shadow-md hover:bg-indigo-700 transition"
        >
          Retry Load
        </button>
      </div>
    );
  }

  const allLeads = leadsResponse?.data || [];

  // Group leads by stage
  const columns: Record<string, Lead[]> = STAGES.reduce((acc, stage) => {
    acc[stage] = allLeads.filter((lead) => lead.stage === stage);
    return acc;
  }, {} as Record<string, Lead[]>);

  // Helper: Sum stage financial values
  const getStageSum = (leadsInStage: Lead[]) => {
    const total = leadsInStage.reduce((sum, lead) => sum + parseFloat(lead.estimatedValue || "0"), 0);
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0
    }).format(total);
  };

  // Helper: Lead score colors
  const getScoreColor = (score: number) => {
    if (score >= 80) return "bg-emerald-50 text-emerald-700 border-emerald-200";
    if (score >= 50) return "bg-amber-50 text-amber-700 border-amber-200";
    return "bg-rose-50 text-rose-700 border-rose-200";
  };

  // Helper: Stage headers styling
  const getStageHeaderStyles = (stage: string) => {
    switch (stage) {
      case "New": return "border-blue-500 bg-blue-50/50 text-blue-900";
      case "Contacted": return "border-purple-500 bg-purple-50/50 text-purple-900";
      case "Qualified": return "border-yellow-500 bg-yellow-50/50 text-yellow-900";
      case "Proposal": return "border-indigo-500 bg-indigo-50/50 text-indigo-900";
      case "Won": return "border-emerald-500 bg-emerald-50/50 text-emerald-900";
      case "Lost": return "border-red-500 bg-red-50/50 text-red-900";
      default: return "border-gray-500 bg-gray-50/50 text-gray-900";
    }
  };

  return (
    <div id="pipeline-board" className="space-y-6">
      {/* Kanban Dashboard Panel info */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold font-sans text-gray-900 tracking-tight">Interactive Deal Flow Board</h2>
          <p className="text-sm text-gray-400">Drag deals through progression stages. Click arrow triggers to translate status.</p>
        </div>
        <div className="text-xs text-gray-500 bg-gray-50 border border-gray-100 px-3 py-1.5 rounded-xl self-start flex items-center gap-2">
          <span>🛡 Role context:</span>
          <span className="font-bold text-indigo-700">{dbProfile?.dbRole}</span>
        </div>
      </div>

      {allLeads.length === 0 && (
        <div className="bg-orange-50/50 border border-orange-100 p-8 rounded-2xl text-center space-y-3">
          <Sparkles className="w-8 h-8 text-orange-500 mx-auto" />
          <p className="text-orange-950 font-medium">No sales pipeline deal files available.</p>
          <p className="text-xs text-orange-700">Database needs seeding to showcase dynamic columns. Head to Team workspace to provision mock datasets.</p>
        </div>
      )}

      {/* Main Board Horizontal scroll container */}
      <div className="overflow-x-auto pb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="flex gap-4 min-w-[1200px]">
          {STAGES.map((stage) => {
            const leadsInCol = columns[stage] || [];
            const colHeaderStyle = getStageHeaderStyles(stage);
            return (
              <div
                key={stage}
                className="flex-1 min-w-[220px] bg-gray-50 border border-gray-100 rounded-2xl flex flex-col h-[650px] overflow-hidden shadow-xs"
              >
                {/* Column Header */}
                <div className={`p-4 border-b-2 flex flex-col gap-1 ${colHeaderStyle}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm tracking-wide uppercase">{stage}</span>
                    <span className="text-xs bg-white text-gray-700 border border-gray-100 px-2 py-0.5 rounded-full font-bold shadow-2xs">
                      {leadsInCol.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] opacity-80 mt-1">
                    <span>Active value</span>
                    <span className="font-bold">{getStageSum(leadsInCol)}</span>
                  </div>
                </div>

                {/* Column Body Cards scroll */}
                <div className="flex-1 overflow-y-auto p-3 space-y-3">
                  {leadsInCol.length === 0 ? (
                    <div className="h-24 border border-dashed border-gray-200 rounded-xl flex items-center justify-center text-gray-400 text-xs">
                      No deals here
                    </div>
                  ) : (
                    leadsInCol.map((lead) => {
                      const isMoving = movingLeadId === lead.id;
                      return (
                        <div
                          key={lead.id}
                          className={`bg-white border border-gray-100 rounded-xl p-4 shadow-3xs hover:shadow-xs transition-all flex flex-col justify-between ${
                            isMoving ? "opacity-40 pointer-events-none scale-95" : ""
                          }`}
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <span className={`text-[10px] uppercase font-bold border rounded-full px-2 py-0.5 shadow-2xs ${getScoreColor(lead.score)}`}>
                                HP {lead.score}%
                              </span>
                              <p className="text-xs font-bold text-gray-900 tracking-tight">
                                {new Intl.NumberFormat("en-US", {
                                  style: "currency",
                                  currency: "USD",
                                  maximumFractionDigits: 0
                                }).format(parseFloat(lead.estimatedValue))}
                              </p>
                            </div>

                            <h4 className="font-semibold text-gray-800 text-sm mt-3 line-clamp-2 leading-snug">
                              {lead.title}
                            </h4>

                            {/* Client particulars details */}
                            <div className="mt-4 space-y-1.5 border-t border-gray-50 pt-3">
                              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                <span className="truncate font-medium">{lead.contact?.name}</span>
                              </div>
                              {lead.contact?.company && (
                                <div className="flex items-center gap-1.5 text-[11px] text-gray-400 pl-5">
                                  <span>🏢</span>
                                  <span className="truncate">{lead.contact.company}</span>
                                </div>
                              )}
                              {lead.owner && (
                                <div className="flex items-center gap-1.5 text-[10px] text-gray-400 pl-5 bg-gray-50/50 rounded p-1 border border-gray-100">
                                  <span>👤 Rep: {lead.owner.name}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Quick controller shifts buttons */}
                          <div className="flex items-center justify-between border-t border-gray-50 mt-4 pt-3">
                            <button
                              disabled={stage === "New" || isMoving}
                              onClick={() => handleMoveStage(lead.id, stage, "left")}
                              className="p-1 px-1.5 border border-gray-100 rounded-lg hover:bg-gray-50 disabled:opacity-30 disabled:hover:bg-transparent transition-colors text-gray-600"
                              title="Demote pipeline stage"
                            >
                              <MoveLeft className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-[10px] text-gray-400 font-medium">Reassign</span>
                            <button
                              disabled={stage === "Lost" || isMoving}
                              onClick={() => handleMoveStage(lead.id, stage, "right")}
                              className="p-1 px-1.5 border border-gray-100 rounded-lg hover:bg-gray-50 disabled:opacity-30 disabled:hover:bg-transparent transition-colors text-gray-600"
                              title="Promote pipeline stage"
                            >
                              <MoveRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
export default KanbanBoard;
