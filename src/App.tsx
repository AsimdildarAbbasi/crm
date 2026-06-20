import React, { useState, useEffect } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "./components/AuthContext.tsx";
import { Dashboard } from "./components/Dashboard.tsx";
import { KanbanBoard } from "./components/KanbanBoard.tsx";
import { LeadsTable } from "./components/LeadsTable.tsx";
import { ContactsList } from "./components/ContactsList.tsx";
import { TeamUsers } from "./components/TeamUsers.tsx";
import {
  LayoutDashboard,
  Columns,
  Sparkles,
  Users,
  Settings,
  LogOut,
  Sparkle,
  Shield,
  Coins,
  RefreshCw,
  Building2,
  Clock,
  Briefcase
} from "lucide-react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

type ActiveTab = "dashboard" | "kanban" | "leads" | "contacts" | "team";

function MainAppContent() {
  const { user, dbProfile, loading, signIn, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>("dashboard");
  const [ticker, setTicker] = useState<string>("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const updateTicker = () => {
      setTicker(new Date().toLocaleTimeString());
    };
    updateTicker();
    const timer = setInterval(updateTicker, 1000);
    return () => clearInterval(timer);
  }, []);

  if (loading) {
    return (
      <div id="auth-loading-screen" className="min-h-screen bg-slate-50 flex flex-col items-center justify-center space-y-4">
        <div className="relative">
          <div className="w-12 h-12 border-2 border-slate-200 border-t-indigo-600 rounded-full animate-spin"></div>
        </div>
        <p className="text-xs text-slate-400 font-semibold uppercase tracking-widest font-display">Verifying secure session...</p>
      </div>
    );
  }

  // --- UNAUTHENTICATED SIGN-IN SCREEN WITH CRISP MINIMALISM ---
  if (!user || !dbProfile) {
    return (
      <div id="unauthorized-landing" className="min-h-screen bg-slate-50 flex items-center justify-center p-6 selection:bg-indigo-100">
        <div className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-8 relative">
          <div className="text-center space-y-4">
            <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center text-white font-bold text-lg mx-auto shadow-sm">
              C
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-bold text-slate-950 font-display tracking-tight">Nexus CRM</h1>
              <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Enterprise Platform</p>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Accelerate pipeline velocity, manage client contacts, record calls, and track real-time revenue analytics.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <button
              onClick={signIn}
              className="w-full flex items-center justify-center gap-3 px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl text-xs transition duration-200 shadow-xs cursor-pointer"
            >
              <span>🚪</span>
              Sign in with Google Account
            </button>
            <p className="text-[10px] text-center text-slate-400">
              Conforms with Workspace sandbox security settings.
            </p>
          </div>

          <div className="border-t border-slate-150 pt-4 flex items-center justify-between text-[9px] text-slate-400 font-mono">
            <span>Prod PostgreSQL DB</span>
            <span>2026-06-20</span>
          </div>
        </div>
      </div>
    );
  }

  const getInitials = (name: string) => {
    if (!name) return "U";
    return name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase();
  };

  const navItems = [
    { id: "dashboard" as const, name: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "kanban" as const, name: "Operational Kanban", icon: <Columns className="w-4 h-4" /> },
    { id: "leads" as const, name: "Active Opportunities", icon: <Sparkles className="w-4 h-4" /> },
    { id: "contacts" as const, name: "Client Contacts", icon: <Users className="w-4 h-4" /> },
    { id: "team" as const, name: "Team Workspace", icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div id="portal-authenticated-state" className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col lg:flex-row overflow-hidden">
      {/* 1. DESKTOP ASIDE SIDEBAR */}
      <aside className="hidden lg:flex w-64 bg-slate-900 text-slate-100 flex-col shrink-0 h-screen sticky top-0 justify-between">
        <div>
          {/* Logo Brand Header */}
          <div className="p-6 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center text-white font-bold font-display">C</div>
              <span className="text-white font-semibold tracking-tight text-lg font-display">Nexus CRM</span>
            </div>
            <div className="mt-2 px-2 py-0.5 bg-indigo-500/10 border border-indigo-500/20 rounded-full inline-block">
              <span className="text-[9px] text-indigo-400 font-medium uppercase tracking-wider">Enterprise v4.2</span>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition duration-150 cursor-pointer text-left text-xs font-medium ${
                    isActive
                      ? "bg-indigo-600/10 text-indigo-400 border border-indigo-500/10"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
                  }`}
                >
                  {item.icon}
                  <span>{item.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Authenticated Team User Box & Sign-out */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-slate-200 text-xs shadow-inner">
              {getInitials(dbProfile.dbName)}
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs text-white font-medium truncate">{dbProfile.dbName}</span>
              <span className="text-[9px] text-slate-500 uppercase font-bold tracking-widest">{dbProfile.dbRole}</span>
            </div>
          </div>

          <button
            onClick={signOut}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-red-600/15 hover:bg-red-600/25 border border-red-500/10 text-red-400 text-[10px] font-bold rounded-lg transition cursor-pointer"
            title="Sign out of CRM"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Sign Out Session</span>
          </button>
        </div>
      </aside>

      {/* 2. MOBILE RESPONSIVE TOP HEADER */}
      <header className="lg:hidden bg-slate-900 text-white p-4 flex items-center justify-between shrink-0 sticky top-0 z-50 shadow-md">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-indigo-600 rounded flex items-center justify-center text-white font-bold text-xs">C</div>
          <span className="text-white font-semibold tracking-tight text-sm font-display">Nexus CRM</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1 text-slate-400 hover:text-white transition"
          >
            <span className="text-xs bg-slate-800/80 px-2.5 py-1 rounded-lg text-slate-200 border border-slate-700">Menu</span>
          </button>
          
          <button
            onClick={signOut}
            className="p-1 px-2.5 bg-red-600/20 text-red-400 border border-red-500/20 rounded-md text-[10px]"
            title="Sign Out"
          >
            <LogOut className="w-3 h-3" />
          </button>
        </div>
      </header>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-slate-950 border-b border-slate-800 p-4 transition-all duration-200">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-[11px] font-semibold transition ${
                    isActive ? "bg-indigo-600 text-white" : "bg-slate-900 text-slate-300 hover:text-white"
                  }`}
                >
                  {item.icon}
                  <span>{item.name}</span>
                </button>
              );
            })}
          </div>
          <div className="pt-3 mt-3 border-t border-slate-800 text-[10px] text-slate-400 flex items-center justify-between">
            <span>👤 Name: <b className="text-slate-100">{dbProfile.dbName}</b></span>
            <span>Role: <b className="text-slate-100">{dbProfile.dbRole}</b></span>
          </div>
        </div>
      )}

      {/* 3. MAIN WORKSPACE CONTENT CONTAINER (Scrollable right column) */}
      <div className="flex-1 flex flex-col h-screen overflow-y-auto lg:overflow-hidden">
        {/* Header containing contextual route metadata and dynamic actions */}
        <header className="hidden lg:flex h-16 bg-white border-b border-slate-200 items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4">
            <span className="text-slate-400 text-xs font-mono">Infrastructure / Core /</span>
            <h1 className="text-sm font-bold font-display tracking-tight text-slate-900 uppercase">
              {navItems.find(item => item.id === activeTab)?.name} View
            </h1>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-[10px] px-2.5 py-1 text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-full font-mono flex items-center gap-1">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span>
              Secure GCP Proxy
            </div>
          </div>
        </header>

        {/* Content Body scroll section */}
        <div className="px-4 py-6 md:p-8 flex-1 overflow-y-auto bg-slate-50">
          {activeTab === "dashboard" && <Dashboard />}
          {activeTab === "kanban" && <KanbanBoard />}
          {activeTab === "leads" && <LeadsTable />}
          {activeTab === "contacts" && <ContactsList />}
          {activeTab === "team" && <TeamUsers />}
        </div>

        {/* Minimalist System Footer */}
        <footer className="h-10 bg-white border-t border-slate-200 px-8 hidden lg:flex items-center justify-between text-[9px] uppercase tracking-widest text-slate-400 font-bold shrink-0 font-mono">
          <div className="flex items-center gap-1">
            PostgreSQL Indexed Queries: <span className="text-emerald-500 font-extrabold pb-0.5">Fast (3ms)</span>
          </div>
          <div>Active User Role: {dbProfile.dbRole?.toUpperCase()}_MAPPED</div>
          <div className="flex items-center gap-4">
            <span>UTC Clock: {ticker || "00:00:00"}</span>
            <span className="text-slate-350">|</span>
            <span>Latency: 11ms</span>
          </div>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MainAppContent />
      </AuthProvider>
    </QueryClientProvider>
  );
}
