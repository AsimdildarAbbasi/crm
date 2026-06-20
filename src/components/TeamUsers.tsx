import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.ts";
import { User } from "../types.ts";
import { useAuth } from "./AuthContext.tsx";
import {
  Users,
  ShieldAlert,
  Database,
  Sparkles,
  RefreshCw,
  Layout,
  Check,
  UserCheck,
  Shield,
  Briefcase
} from "lucide-react";

export const TeamUsers: React.FC = () => {
  const queryClient = useQueryClient();
  const { dbProfile, refreshProfile } = useAuth();
  const [seeding, setSeeding] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [updatingUserId, setUpdatingUserId] = useState<number | null>(null);

  // Fetch verified workspace users
  const { data: usersList, isLoading, refetch } = useQuery<User[]>({
    queryKey: ["users"],
    queryFn: async () => {
      const res = await api.get("/api/users");
      return res.data;
    }
  });

  // Modify User Role Mutation
  const updateRoleMutation = useMutation({
    mutationFn: async ({ id, roleId }: { id: number; roleId: number }) => {
      const res = await api.put(`/api/users/${id}/role`, { roleId });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
      // In case we modified our own user, lets trigger profile update
      refreshProfile();
      setUpdatingUserId(null);
    },
    onError: (err: any) => {
      alert("Role modification failed: " + (err.response?.data?.error || err.message));
      setUpdatingUserId(null);
    }
  });

  // Call database seed
  const triggerDatabaseSeed = async () => {
    setSeeding(true);
    setSuccessMsg("");
    try {
      const response = await api.post("/api/admin/seed");
      setSuccessMsg(response.data.message || "Seeding complete!");
      // Invalidate everything to load seeded datasets
      queryClient.invalidateQueries();
      setTimeout(() => setSuccessMsg(""), 6000);
    } catch (error: any) {
      alert("Seeding action unsuccessful: " + (error.response?.data?.error || error.message));
    } finally {
      setSeeding(false);
    }
  };

  const handleRoleChange = (userId: number, roleId: number) => {
    setUpdatingUserId(userId);
    updateRoleMutation.mutate({ id: userId, roleId });
  };

  const hasAdminRights = dbProfile?.dbRole === "Admin" || dbProfile?.dbRole === "SuperAdmin" || dbProfile?.dbRole === "Manager";

  return (
    <div id="team-workspace" className="space-y-8 animate-fade-in">
      {/* 1. SEEDING BLOCK: Workspace Utilities card */}
      <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-sm relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 translate-x-12 -translate-y-12">
          <Database className="w-96 h-96" />
        </div>

        <div className="relative space-y-6 max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-full text-xs font-bold text-indigo-250 border border-white/5">
            <Sparkles className="w-3.5 h-3.5" /> Workspace Administration Platform
          </div>

          <div className="space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight font-sans">Corporate Sandbox Provisioner</h2>
            <p className="text-slate-300 text-sm leading-relaxed">
              To evaluate the active system dashboards, pipeline boards, and analytics widgets, click the button below to provision pristine, pre-configured enterprise datasets (corporate clients, deals, and activity histories).
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4">
            <button
              disabled={seeding || !hasAdminRights}
              onClick={triggerDatabaseSeed}
              className="w-full sm:w-auto px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-sm transition shadow-md disabled:opacity-45 disabled:hover:bg-indigo-600 flex items-center justify-center gap-2"
            >
              {seeding ? (
                <RefreshCw className="w-4 h-4 animate-spin text-white" />
              ) : (
                <Database className="w-4 h-4" />
              )}
              {seeding ? "Provisioning Database..." : "Provision Mock CRM Datasets"}
            </button>

            {!hasAdminRights && (
              <span className="text-xs text-rose-300 font-medium flex items-center gap-1 bg-rose-500/10 border border-rose-500/15 p-2 rounded-lg">
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" /> Administration privileges required
              </span>
            )}
          </div>

          {successMsg && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/15 rounded-xl text-emerald-300 font-semibold text-xs flex items-center gap-2 animate-bounce">
              <Check className="w-4 h-4 shrink-0" /> {successMsg}
            </div>
          )}
        </div>
      </div>

      {/* 2. REGISTRY: Team Roles Directory */}
      <div className="bg-white border border-gray-100 rounded-3xl p-6 shadow-3xs space-y-6">
        <div>
          <h3 className="font-bold text-gray-900 text-lg">Team Roles Directory</h3>
          <p className="text-xs text-gray-400">View registered user accounts and modify Role-Based Access Controls (RBAC) permissions.</p>
        </div>

        {isLoading ? (
          <div className="flex justify-center p-12">
            <RefreshCw className="w-8 h-8 animate-spin text-indigo-600" />
          </div>
        ) : !usersList || usersList.length === 0 ? (
          <p className="text-xs text-center text-gray-400 py-12 border border-dashed border-gray-100 rounded-2xl">No team accounts mapped yet. Mapped automatically on first login.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100 text-gray-400 text-[10px] uppercase font-bold tracking-wider">
                  <th className="p-4 pl-6">Profile Identifier / Name</th>
                  <th className="p-4">Business Email</th>
                  <th className="p-4">Assigned Authority Role</th>
                  {hasAdminRights && <th className="p-4 pr-6 text-right">Alter Permissions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {usersList.map((user) => {
                  const isMainAdmin = user.roleName === "SuperAdmin" || user.roleName === "Admin";
                  const isUpdating = updatingUserId === user.id;
                  const isSelf = user.id === dbProfile?.dbId;
                  
                  return (
                    <tr key={user.id} className="hover:bg-gray-50/20 text-xs text-gray-700 transition">
                      <td className="p-4 pl-6">
                        <div className="flex items-center gap-3">
                          <div className={`p-2.5 rounded-xl ${isSelf ? "bg-indigo-50/50 text-indigo-600" : "bg-gray-50 text-gray-500"}`}>
                            <Users className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-bold text-gray-900 block">{user.name} {isSelf && " (You)"}</span>
                            <span className="text-[10px] text-gray-400 font-normal">Database ID #{user.id}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 font-medium text-gray-500">{user.email}</td>
                      <td className="p-4">
                        <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                          isMainAdmin
                            ? "bg-indigo-50 text-indigo-700 border border-indigo-100"
                            : user.roleName === "Manager"
                            ? "bg-amber-50 text-amber-700 border border-amber-100"
                            : "bg-gray-50 text-gray-600 border border-gray-200"
                        }`}>
                          {user.roleName || "SalesRep"}
                        </span>
                      </td>

                      {hasAdminRights && (
                        <td className="p-4 pr-6 text-right">
                          {isUpdating ? (
                            <RefreshCw className="w-4 h-4 animate-spin text-indigo-500 ml-auto" />
                          ) : (
                            <select
                              disabled={user.roleName === "SuperAdmin" || isSelf}
                              value={user.roleId || 4}
                              onChange={(e) => handleRoleChange(user.id, parseInt(e.target.value))}
                              className="text-xs p-1.5 border border-gray-100 rounded-lg focus:outline-none focus:border-indigo-500 cursor-pointer text-gray-700 bg-white shadow-3xs"
                            >
                              <option value={2}>Admin Permissions</option>
                              <option value={3}>Manager permissions & stats</option>
                              <option value={4}>SalesRep permissions only</option>
                            </select>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
export default TeamUsers;
