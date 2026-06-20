import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.ts";
import { Lead, Contact, User } from "../types.ts";
import { useAuth } from "./AuthContext.tsx";
import {
  Search,
  Plus,
  TrendingUp,
  Tag,
  Briefcase,
  Layers,
  ChevronLeft,
  ChevronRight,
  Filter,
  SlidersHorizontal,
  RefreshCw,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  AlertCircle,
  Building2,
  Phone,
  UserCheck
} from "lucide-react";

export const LeadsTable: React.FC = () => {
  const queryClient = useQueryClient();
  const { dbProfile } = useAuth();

  // Active filter, pagination, and sorting state controllers
  const [page, setPage] = useState(1);
  const [filterStage, setFilterStage] = useState("All");
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");

  // Form toggles/controllers
  const [showForm, setShowForm] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null);

  const [leadForm, setLeadForm] = useState({
    title: "",
    contactId: "",
    stage: "New" as 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Won' | 'Lost',
    score: 50,
    estimatedValue: "",
    ownerId: ""
  });

  // Query: Fetch Leads matching filters
  const { data: leadsResponse, isLoading: lLoading, refetch: lRefetch } = useQuery<{
    data: Lead[];
    pagination: { page: number; limit: number; total: number; pages: number };
  }>({
    queryKey: ["leads", page, filterStage, search, sortBy, sortOrder],
    queryFn: async () => {
      const res = await api.get("/api/leads", {
        params: {
          page,
          limit: 10,
          stage: filterStage,
          search,
          sortBy,
          sortOrder
        }
      });
      return res.data;
    }
  });

  // Query: Fetch Contacts for relation selection dropdown
  const { data: contactsList } = useQuery<Contact[]>({
    queryKey: ["contacts"],
    queryFn: async () => {
      const res = await api.get("/api/contacts");
      return res.data;
    }
  });

  // Query: Fetch Users for ownership assignment dropdown
  const { data: teamList } = useQuery<User[]>({
    queryKey: ["users"],
    queryFn: async () => {
      const res = await api.get("/api/users");
      return res.data;
    }
  });

  // Lead Mutations
  const createLeadMutation = useMutation({
    mutationFn: async (payload: any) => {
      const res = await api.post("/api/leads", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      resetForm();
    },
    onError: (err: any) => {
      alert("Creation Failed: " + (err.response?.data?.error || err.message));
    }
  });

  const updateLeadMutation = useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: any }) => {
      const res = await api.put(`/api/leads/${id}`, payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
      resetForm();
    },
    onError: (err: any) => {
      alert("Update Failed: " + (err.response?.data?.error || err.message));
    }
  });

  const deleteLeadMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/api/leads/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    }
  });

  const resetForm = () => {
    setLeadForm({
      title: "",
      contactId: "",
      stage: "New",
      score: 50,
      estimatedValue: "",
      ownerId: ""
    });
    setShowForm(false);
    setIsEditing(false);
    setSelectedLeadId(null);
  };

  const handleEditClick = (lead: Lead) => {
    setSelectedLeadId(lead.id);
    setLeadForm({
      title: lead.title,
      contactId: lead.contactId.toString(),
      stage: lead.stage,
      score: lead.score,
      estimatedValue: lead.estimatedValue,
      ownerId: lead.ownerId?.toString() || ""
    });
    setIsEditing(true);
    setShowForm(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leadForm.title || !leadForm.contactId || !leadForm.stage) {
      alert("Deal Title, Client Contact, and Pipeline Stage are mandatory.");
      return;
    }

    const payload = {
      ...leadForm,
      contactId: parseInt(leadForm.contactId),
      ownerId: leadForm.ownerId ? parseInt(leadForm.ownerId) : null,
      score: parseInt(leadForm.score as any),
      estimatedValue: leadForm.estimatedValue ? parseFloat(leadForm.estimatedValue).toString() : "0.00"
    };

    if (isEditing && selectedLeadId) {
      updateLeadMutation.mutate({ id: selectedLeadId, payload });
    } else {
      createLeadMutation.mutate(payload);
    }
  };

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= (leadsResponse?.pagination?.pages || 1)) {
      setPage(newPage);
    }
  };

  const getScoreColorBadge = (score: number) => {
    if (score >= 80) return "bg-emerald-50 text-emerald-700 border border-emerald-100";
    if (score >= 50) return "bg-amber-50 text-amber-700 border border-amber-100";
    return "bg-rose-50 text-rose-700 border border-rose-100";
  };

  return (
    <div id="leads-explorer" className="space-y-6">
      {/* Dense Controls Filter Bar */}
      <div className="bg-white border border-gray-100 p-6 rounded-3xl shadow-3xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-bold text-gray-900 text-lg">Active Deals Registry</h3>
            <p className="text-xs text-gray-400">Filters, score limits, values, and sales representatives allocations.</p>
          </div>
          <button
            onClick={() => {
              resetForm();
              setShowForm(!showForm);
            }}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold shadow-sm transition"
          >
            <Plus className="w-4 h-4" /> Create Deal Opportunity
          </button>
        </div>

        {/* Dynamic Multi-filter controls row */}
        <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-5 gap-4 pt-2">
          {/* 1. Search search panel */}
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3.5" />
            <input
              type="text"
              placeholder="Search deals, company..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full text-xs pl-9 pr-3 py-3 bg-gray-50 border border-gray-50 rounded-xl focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* 2. Pipeline Phase Stage Selector */}
          <div className="flex items-center gap-2 bg-gray-50 border border-neutral-50 px-3 rounded-xl">
            <Filter className="w-3.5 h-3.5 text-gray-400" />
            <select
              value={filterStage}
              onChange={(e) => {
                setFilterStage(e.target.value);
                setPage(1);
              }}
              className="text-xs bg-transparent border-none text-gray-700 focus:outline-none w-full py-2 cursor-pointer font-medium"
            >
              <option value="All">All Progression Phases</option>
              <option value="New">Phase: New</option>
              <option value="Contacted">Phase: Contacted</option>
              <option value="Qualified">Phase: Qualified</option>
              <option value="Proposal">Phase: Proposal</option>
              <option value="Won">Phase: Won</option>
              <option value="Lost">Phase: Lost</option>
            </select>
          </div>

          {/* 3. Sort Field */}
          <div className="flex items-center gap-2 bg-gray-50 border border-neutral-50 px-3 rounded-xl">
            <SlidersHorizontal className="w-3.5 h-3.5 text-gray-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-xs bg-transparent border-none text-gray-700 focus:outline-none w-full py-2 cursor-pointer font-medium"
            >
              <option value="createdAt">Sort: Created Date</option>
              <option value="score">Sort: Lead Score</option>
              <option value="estimatedValue">Sort: Estimated Revenue</option>
              <option value="title">Sort: Deal Title</option>
            </select>
          </div>

          {/* 4. Sort Direction */}
          <div className="flex items-center gap-2 bg-gray-50 border border-neutral-50 px-3 rounded-xl">
            <SlidersHorizontal className="w-3.5 h-3.5 text-gray-400" />
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="text-xs bg-transparent border-none text-gray-700 focus:outline-none w-full py-2 cursor-pointer font-medium"
            >
              <option value="desc">Order: Descending</option>
              <option value="asc">Order: Ascending</option>
            </select>
          </div>
        </div>
      </div>

      {/* CREATE & EDIT Opportunity popups */}
      {showForm && (
        <div className="bg-gradient-to-br from-indigo-50/20 to-indigo-100/10 border border-indigo-100 rounded-3xl p-6 shadow-sm flex flex-col gap-4 animate-fade-in">
          <div className="flex justify-between items-center bg-indigo-50/50 p-3 rounded-2xl border border-indigo-100/50">
            <h4 className="font-bold text-gray-900 text-sm">{isEditing ? "Modify Negotiation Deal parameters" : "Initiate Corporate Deal opportunity file"}</h4>
            <button onClick={resetForm} className="text-gray-400 hover:text-gray-600 font-semibold text-xs text-indigo-700">Dismiss form</button>
          </div>

          <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-neutral-400">Deal Title Name *</label>
                <input
                  type="text"
                  required
                  placeholder="Enterprise Licenses Upgrade"
                  value={leadForm.title}
                  onChange={(e) => setLeadForm({ ...leadForm, title: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white border border-gray-100 rounded-xl focus:outline-none focus:border-indigo-500 mt-1"
                />
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-neutral-400">Lead Scoring Estimation * (0-100)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  required
                  value={leadForm.score}
                  onChange={(e) => setLeadForm({ ...leadForm, score: parseInt(e.target.value) || 0 })}
                  className="w-full text-xs p-2.5 bg-white border border-gray-100 rounded-xl focus:outline-none focus:border-indigo-500 mt-1"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-neutral-400">Client Contact Representative *</label>
                <select
                  required
                  value={leadForm.contactId}
                  onChange={(e) => setLeadForm({ ...leadForm, contactId: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white border border-gray-100 rounded-xl focus:outline-none focus:border-indigo-500 mt-1 cursor-pointer"
                >
                  <option value="">-- Choose verified contact --</option>
                  {(contactsList || []).map((contact) => (
                    <option key={contact.id} value={contact.id}>
                      {contact.name} ({contact.company || "No Company"})
                    </option>
                  ))}
                </select>
                {(!contactsList || contactsList.length === 0) && (
                  <p className="text-[10px] text-orange-600 font-medium mt-1">⚠️ Create a contact in the Contacts tab first!</p>
                )}
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-neutral-400">Estimated Revenue Valuation * (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="125000.00"
                  value={leadForm.estimatedValue}
                  onChange={(e) => setLeadForm({ ...leadForm, estimatedValue: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white border border-gray-100 rounded-xl focus:outline-none focus:border-indigo-500 mt-1"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-[10px] uppercase font-bold text-neutral-400">Pipeline Stage *</label>
                <select
                  required
                  value={leadForm.stage}
                  onChange={(e) => setLeadForm({ ...leadForm, stage: e.target.value as any })}
                  className="w-full text-xs p-2.5 bg-white border border-gray-100 rounded-xl focus:outline-none focus:border-indigo-500 mt-1 cursor-pointer"
                >
                  <option value="New">Phase: New</option>
                  <option value="Contacted">Phase: Contacted</option>
                  <option value="Qualified">Phase: Qualified</option>
                  <option value="Proposal">Phase: Proposal</option>
                  <option value="Won">Phase: Won</option>
                  <option value="Lost">Phase: Lost</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] uppercase font-bold text-neutral-400">Assign Rep Owner</label>
                <select
                  value={leadForm.ownerId}
                  onChange={(e) => setLeadForm({ ...leadForm, ownerId: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white border border-gray-100 rounded-xl focus:outline-none focus:border-indigo-500 mt-1 cursor-pointer"
                >
                  <option value="">-- No assignee --</option>
                  {(teamList || []).map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} ({user.roleName || "SalesRep"})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="md:col-span-3 flex justify-end gap-2 mt-2">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 text-xs text-gray-500 hover:text-gray-700 font-semibold"
              >
                Dismiss
              </button>
              <button
                type="submit"
                disabled={createLeadMutation.isPending || updateLeadMutation.isPending}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-xs flex items-center gap-1.5"
              >
                Save parameters
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Leads Table lists */}
      {lLoading ? (
        <div className="flex justify-center p-20">
          <RefreshCw className="w-10 h-10 animate-spin text-indigo-600" />
        </div>
      ) : !leadsResponse || leadsResponse.data.length === 0 ? (
        <div className="bg-white border border-gray-100 text-center p-20 rounded-3xl">
          <AlertCircle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h4 className="font-bold text-gray-700">No matching deals found</h4>
          <p className="text-xs text-gray-400 mt-1">Refine your active filters, search keywords, or create a brand-new proposal.</p>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-3xl overflow-hidden shadow-3xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-gray-400 text-[10px] uppercase font-bold tracking-wider">
                  <th className="p-4 pl-6">Deal Title / Opportunity</th>
                  <th className="p-4">Corporate Cliency</th>
                  <th className="p-4">Stage Phase</th>
                  <th className="p-4 text-center">Lead Priority</th>
                  <th className="p-4">Financial Value</th>
                  <th className="p-4">Assignee Rep</th>
                  <th className="p-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {leadsResponse.data.map((lead) => {
                  const isWon = lead.stage === "Won";
                  const isLost = lead.stage === "Lost";
                  return (
                    <tr key={lead.id} className="hover:bg-gray-50/30 text-xs text-gray-700 transition">
                      <td className="p-4 pl-6 font-semibold text-gray-900 max-w-[220px]">
                        <p className="truncate block" title={lead.title}>{lead.title}</p>
                        <span className="text-[10px] text-gray-400 font-normal mt-0.5 block">Deal ID #{lead.id}</span>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-medium text-gray-800">{lead.contact?.name}</span>
                          <span className="text-[10px] text-gray-400 flex items-center gap-1">🏢 {lead.contact?.company || "Personal Client"}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                          isWon ? "bg-emerald-50 text-emerald-700 border border-emerald-100" :
                          isLost ? "bg-rose-50 text-rose-700 border border-rose-100" :
                          "bg-indigo-50 text-indigo-700 border border-indigo-100"
                        }`}>
                          {lead.stage}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg ${getScoreColorBadge(lead.score)}`}>
                          HP {lead.score}%
                        </span>
                      </td>
                      <td className="p-4 font-bold text-gray-900">
                        {new Intl.NumberFormat("en-US", {
                          style: "currency",
                          currency: "USD",
                          maximumFractionDigits: 0
                        }).format(parseFloat(lead.estimatedValue))}
                      </td>
                      <td className="p-4">
                        {lead.owner ? (
                          <span className="flex items-center gap-1.5 text-xs text-gray-600 bg-gray-100 border border-gray-100 px-2 py-1 rounded-full w-max">
                            <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span>
                            {lead.owner.name}
                          </span>
                        ) : (
                          <span className="text-gray-400">Unallocated</span>
                        )}
                      </td>
                      <td className="p-4 pr-6 text-right space-x-1.5 min-w-[120px]">
                        <button
                          onClick={() => handleEditClick(lead)}
                          className="p-2 border border-gray-100 hover:bg-gray-50 rounded-xl transition text-gray-600 inline-flex items-center"
                          title="Modify parameters"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Are you sure you want to delete deal: "${lead.title}"?`)) {
                              deleteLeadMutation.mutate(lead.id);
                            }
                          }}
                          className="p-2 border border-rose-100 hover:bg-rose-50 rounded-xl transition text-rose-600 inline-flex items-center"
                          title="Remove Opportunity"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Simple Pagination controls bar */}
          <div className="bg-gray-50/50 p-4 pl-6 pr-6 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <p>
              Showing page <strong className="text-gray-800">{leadsResponse.pagination.page}</strong> of <strong className="text-gray-800">{leadsResponse.pagination.pages}</strong> ({leadsResponse.pagination.total} registered deals)
            </p>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => handlePageChange(page - 1)}
                className="p-1 px-2 border border-gray-100 rounded-lg bg-white shadow-3xs hover:bg-gray-50 flex items-center gap-1 disabled:opacity-40 select-none cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Previous
              </button>
              <button
                disabled={page >= leadsResponse.pagination.pages}
                onClick={() => handlePageChange(page + 1)}
                className="p-1 px-2 border border-gray-100 rounded-lg bg-white shadow-3xs hover:bg-gray-50 flex items-center gap-1 disabled:opacity-40 select-none cursor-pointer"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default LeadsTable;
