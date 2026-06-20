import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.ts";
import { Contact, Interaction } from "../types.ts";
import { useAuth } from "./AuthContext.tsx";
import {
  Search,
  Plus,
  User,
  Building2,
  Phone,
  Mail,
  MessageSquare,
  Paperclip,
  Check,
  RefreshCw,
  PlusCircle,
  FileText,
  Calendar,
  ChevronRight,
  Trash2,
  Clock
} from "lucide-react";

export const ContactsList: React.FC = () => {
  const queryClient = useQueryClient();
  const { dbProfile } = useAuth();
  
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Custom states for logging activities
  const [logType, setLogType] = useState<"Call" | "Email" | "Meeting" | "Note">("Call");
  const [logNotes, setLogNotes] = useState("");
  const [isLogging, setIsLogging] = useState(false);

  // Custom Form controls to create contacts
  const [showAddContact, setShowAddContact] = useState(false);
  const [newContact, setNewContact] = useState({
    name: "",
    email: "",
    phone: "",
    company: ""
  });

  // Fetch Contacts
  const { data: contactsList, isLoading: cLoading, refetch: cRefetch } = useQuery<Contact[]>({
    queryKey: ["contacts"],
    queryFn: async () => {
      const res = await api.get("/api/contacts");
      return res.data;
    }
  });

  // Fetch Interactions for selected contact
  const { data: interactionsList, isLoading: iLoading, refetch: iRefetch } = useQuery<Interaction[]>({
    queryKey: ["interactions", selectedContact?.id],
    queryFn: async () => {
      if (!selectedContact) return [];
      const res = await api.get("/api/interactions", {
        params: { contactId: selectedContact.id }
      });
      return res.data;
    },
    enabled: !!selectedContact
  });

  // Contact Creation mutation
  const createContactMutation = useMutation({
    mutationFn: async (payload: { name: string; email: string; phone?: string; company?: string }) => {
      const res = await api.post("/api/contacts", payload);
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      setNewContact({ name: "", email: "", phone: "", company: "" });
      setShowAddContact(false);
      setSelectedContact(data);
    },
    onError: (err: any) => {
      alert("Failed creating contact: " + (err.response?.data?.error || err.message));
    }
  });

  // Delete Contact mutation
  const deleteContactMutation = useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/api/contacts/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["contacts"] });
      setSelectedContact(null);
    }
  });

  // Save Interaction Log mutation
  const createInteractionMutation = useMutation({
    mutationFn: async (payload: { contactId: number; type: string; notes: string }) => {
      const res = await api.post("/api/interactions", payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["interactions", selectedContact?.id] });
      setLogNotes("");
      setIsLogging(false);
    },
    onError: (err: any) => {
      alert("Failed storing interaction: " + (err.response?.data?.error || err.message));
    }
  });

  const handleCreateContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContact.name || !newContact.email) {
      alert("Full Name and Corporate Email are required.");
      return;
    }
    createContactMutation.mutate(newContact);
  };

  const handleLogActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedContact) return;
    if (!logNotes.trim()) {
      alert("Notes content cannot be empty.");
      return;
    }
    createInteractionMutation.mutate({
      contactId: selectedContact.id,
      type: logType,
      notes: logNotes
    });
  };

  const filteredContacts = (contactsList || []).filter((contact) => {
    return (
      contact.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (contact.company && contact.company.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  });

  // Activity type icon lookup
  const getActIcon = (type: string) => {
    switch (type) {
      case "Call": return <Phone className="w-4 h-4 text-sky-600" />;
      case "Email": return <Mail className="w-4 h-4 text-purple-600" />;
      case "Meeting": return <Calendar className="w-4 h-4 text-emerald-600" />;
      default: return <FileText className="w-4 h-4 text-amber-600" />;
    }
  };

  return (
    <div id="contacts-management" className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in items-start">
      {/* LEFT COLUMN: CONTACT FILTER & SELECTION SEARCH */}
      <div className="lg:col-span-5 bg-white border border-gray-100 rounded-3xl p-6 shadow-3xs flex flex-col gap-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="font-bold text-gray-900 text-lg">My CRM Clients</h3>
            <p className="text-xs text-gray-400">Total verified clients on workspace: {filteredContacts.length}</p>
          </div>
          <button
            onClick={() => setShowAddContact(!showAddContact)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> Client
          </button>
        </div>

        {/* Searching fields */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by name, company, or email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-sm pl-10 pr-4 py-2.5 bg-gray-50/50 border border-gray-100 rounded-xl focus:border-indigo-500 focus:outline-none transition-all"
          />
        </div>

        {/* Client Addition Block */}
        {showAddContact && (
          <form onSubmit={handleCreateContact} className="bg-gray-50 border border-gray-100 rounded-2xl p-4 gap-3 flex flex-col">
            <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wide">New Corporate Client Contact</h4>
            
            <div className="space-y-2.5">
              <div>
                <label className="text-[10px] uppercase font-bold text-gray-400">Company Representative Name *</label>
                <input
                  type="text"
                  required
                  placeholder="Sarah Jenkins"
                  value={newContact.name}
                  onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                  className="w-full text-xs p-2 bg-white border border-gray-100 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="text-[10px] uppercase font-bold text-gray-400">Business Email Address *</label>
                <input
                  type="email"
                  required
                  placeholder="sarah@corp-tech.com"
                  value={newContact.email}
                  onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
                  className="w-full text-xs p-2 bg-white border border-gray-100 rounded-lg focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] uppercase font-bold text-gray-400">Company Name</label>
                  <input
                    type="text"
                    placeholder="Enterprise Corp"
                    value={newContact.company}
                    onChange={(e) => setNewContact({ ...newContact, company: e.target.value })}
                    className="w-full text-xs p-2 bg-white border border-gray-100 rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-gray-400">Direct Phone</label>
                  <input
                    type="text"
                    placeholder="+1 (555) 223"
                    value={newContact.phone}
                    onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
                    className="w-full text-xs p-2 bg-white border border-gray-100 rounded-lg focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-2">
              <button
                type="button"
                onClick={() => setShowAddContact(false)}
                className="px-3 py-1.5 text-xs text-gray-500 hover:text-gray-700 font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createContactMutation.isPending}
                className="px-3 py-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-xs flex items-center gap-1"
              >
                {createContactMutation.isPending ? <RefreshCw className="w-3 h-3 animate-spin" /> : null} Save Details
              </button>
            </div>
          </form>
        )}

        {/* Contacts scrolling selection core */}
        {cLoading ? (
          <div className="flex py-10 justify-center">
            <RefreshCw className="w-6 h-6 animate-spin text-indigo-600" />
          </div>
        ) : filteredContacts.length === 0 ? (
          <p className="text-center text-xs text-gray-400 py-10">No matching contacts found on this workspace.</p>
        ) : (
          <div className="space-y-2 overflow-y-auto max-h-[480px] pr-1">
            {filteredContacts.map((contact) => {
              const isSelected = selectedContact?.id === contact.id;
              return (
                <div
                  key={contact.id}
                  onClick={() => setSelectedContact(contact)}
                  className={`p-3.5 border rounded-2xl flex items-center justify-between cursor-pointer transition-all ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-50/20 shadow-xs"
                      : "border-gray-100 hover:border-gray-200"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-gray-50 rounded-xl">
                      <User className="w-5 h-5 text-gray-500" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900 text-sm">{contact.name}</h4>
                      <p className="text-xs text-gray-400 flex items-center gap-1 truncate max-w-[200px]">
                        <span>🏢</span> {contact.company || "Independent Rep"}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className={`w-4 h-4 text-gray-400 transition-transform ${isSelected ? "translate-x-1" : ""}`} />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* RIGHT COLUMN: EXPANDED CLIENT DETAILS & INTERACTION ACTIVITY LOG */}
      <div className="lg:col-span-7 bg-white border border-gray-100 rounded-3xl p-6 shadow-3xs min-h-[500px]">
        {selectedContact ? (
          <div className="space-y-6">
            {/* Expanded Header Particulars */}
            <div className="flex flex-col sm:flex-row justify-between sm:items-start pb-6 border-b border-gray-50 gap-4">
              <div className="flex gap-4">
                <div className="p-4 bg-indigo-50 text-indigo-600 rounded-2xl">
                  <User className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-950 font-sans tracking-tight">{selectedContact.name}</h3>
                  <p className="text-sm text-gray-500 flex items-center gap-1.5 mt-1">
                    <Building2 className="w-4 h-4 text-gray-400" /> {selectedContact.company || "Independent Agent"}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    if (confirm("Are you sure you want to delete this contact and all its associated deals?")) {
                      deleteContactMutation.mutate(selectedContact.id);
                    }
                  }}
                  className="p-2 border border-rose-100 hover:bg-rose-50 text-rose-600 rounded-xl transition"
                  title="Remove Client Profile"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <span className="text-[10px] text-gray-400 tracking-wide bg-gray-50 border border-gray-100 rounded-full px-2.5 py-1 flex items-center gap-1">
                  ID: {selectedContact.id}
                </span>
              </div>
            </div>

            {/* Corporate Info details list */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-gray-50 rounded-2xl p-4 border border-gray-100">
              <div className="flex items-center gap-2.5 text-xs text-gray-700">
                <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                <span className="truncate">{selectedContact.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-gray-700">
                <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                <span>{selectedContact.phone || "No direct phone saved"}</span>
              </div>
            </div>

            {/* INTERACTION LOGGER MECHANISM */}
            <div className="border-t border-gray-100 pt-6">
              <div className="flex justify-between items-center mb-4">
                <h4 className="font-bold text-gray-900 text-sm">Interaction Logs & Activity Feed</h4>
                {!isLogging && (
                  <button
                    onClick={() => setIsLogging(true)}
                    className="text-xs text-indigo-600 hover:text-indigo-700 font-bold flex items-center gap-1"
                  >
                    <PlusCircle className="w-4 h-4" /> Log Activity
                  </button>
                )}
              </div>

              {isLogging && (
                <form onSubmit={handleLogActivity} className="bg-indigo-50/10 border border-indigo-100 rounded-2xl p-4 space-y-4 mb-4">
                  <div className="flex justify-between items-center bg-indigo-50/30 p-2 rounded-xl border border-indigo-100/30">
                    <span className="text-xs font-bold text-indigo-900">NEW ACTIVITY SPECIFICATIONS:</span>
                    <div className="flex gap-2.5">
                      {(["Call", "Email", "Meeting", "Note"] as const).map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setLogType(type)}
                          className={`px-2 py-1 text-[10px] font-bold uppercase rounded-lg transition-all ${
                            logType === type
                              ? "bg-indigo-600 text-white shadow-3xs"
                              : "bg-white hover:bg-gray-100 text-gray-600"
                          }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-neutral-400">Core Negotiation Notes & Conversation Log</label>
                    <textarea
                      required
                      rows={3}
                      value={logNotes}
                      onChange={(e) => setLogNotes(e.target.value)}
                      placeholder="Enter specific call metrics, proposal details, next steps, feedback..."
                      className="w-full text-xs p-3 bg-white border border-gray-100 rounded-xl focus:outline-none focus:border-indigo-500 mt-1"
                    ></textarea>
                  </div>

                  <div className="flex justify-end gap-2 close">
                    <button
                      type="button"
                      onClick={() => setIsLogging(false)}
                      className="px-3 py-1.5 text-xs text-gray-500 hover:text-gray-700 font-semibold"
                    >
                      Dismiss
                    </button>
                    <button
                      type="submit"
                      disabled={createInteractionMutation.isPending}
                      className="px-3 py-1.5 text-xs bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-xs flex items-center gap-1"
                    >
                      Save Log
                    </button>
                  </div>
                </form>
              )}

              {/* Feed lists */}
              {iLoading ? (
                <div className="flex py-6 justify-center">
                  <RefreshCw className="w-5 h-5 animate-spin text-gray-400" />
                </div>
              ) : !interactionsList || interactionsList.length === 0 ? (
                <p className="text-center text-xs text-gray-400 py-6 border border-dashed border-gray-100 rounded-2xl">No previous logs. Tap &apos;Log Activity&apos; to append client notes.</p>
              ) : (
                <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                  {interactionsList.map((log) => (
                    <div key={log.id} className="border border-gray-50/50 hover:bg-gray-50/20 p-4 rounded-2xl flex gap-3 relative">
                      <div className="p-2.5 bg-gray-50 rounded-xl self-start">
                        {getActIcon(log.type)}
                      </div>
                      <div className="space-y-1.5 flex-1">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-gray-900 border-indigo-100 bg-indigo-50/30 px-2 py-0.5 rounded-lg border">
                            {log.type}
                          </span>
                          <span className="text-[10px] text-gray-400 flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {new Date(log.interactionDate).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 leading-relaxed font-sans">{log.notes}</p>
                        <div className="text-[9px] text-gray-400 flex items-center gap-1 pt-1.5 border-t border-gray-50">
                          <span>👤 Authenticated Agent:</span>
                          <span className="font-bold text-gray-500">{log.userName}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-12 space-y-3">
            <Building2 className="w-16 h-16 text-indigo-100 shrink-0" />
            <h3 className="text-lg font-semibold text-gray-800">Lead Representative Unselected</h3>
            <p className="text-xs text-gray-400 max-w-sm">Pick a validated contact profile on the left pane to view active corporate logs, direct contact numbers, and record interactions.</p>
          </div>
        )}
      </div>
    </div>
  );
};
export default ContactsList;
