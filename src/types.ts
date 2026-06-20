// src/types.ts

export interface Role {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: number;
  email: string;
  name: string;
  roleId: number | null;
  roleName: string | null;
  createdAt: string;
}

export interface Contact {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  ownerId: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface Lead {
  id: number;
  title: string;
  stage: 'New' | 'Contacted' | 'Qualified' | 'Proposal' | 'Won' | 'Lost';
  score: number;
  estimatedValue: string; // From PG numeric
  status: string;
  contactId: number;
  ownerId: number | null;
  createdAt: string;
  updatedAt: string;
  contact: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    company: string | null;
  };
  owner: {
    id: number;
    name: string;
    email: string;
  } | null;
}

export interface Interaction {
  id: number;
  contactId: number;
  userId: number;
  type: 'Call' | 'Email' | 'Meeting' | 'Note';
  notes: string;
  interactionDate: string;
  createdAt: string;
  userName: string;
  contactName: string;
}

export interface DashboardMetrics {
  totalRevenue: number;
  winRate: number;
  activeLeadsCount: number;
  pipelineVelocity: number;
  stagesSummary: Record<string, { value: number; count: number }>;
  hotLeads: Array<{
    id: number;
    title: string;
    score: number;
    estimatedValue: string;
    stage: string;
    contactName: string;
  }>;
  monthlyData: Array<{
    month: string;
    revenue: number;
    pipeline: number;
  }>;
}
