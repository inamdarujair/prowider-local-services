import type { LeadStatus } from "@/shared/constants/services";

export type UserRole = "admin" | "provider";

export interface SessionUser {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  providerId?: string;
}

export interface ServiceDTO {
  _id: string;
  code?: string;
  name: string;
  description?: string;
  isActive?: boolean;
}

export interface ProviderDTO {
  _id: string;
  providerCode?: string;
  providerName: string;
  ownerName?: string;
  city?: string;
  contactEmail?: string;
  contactMobile?: string;
  servicesOffered: ServiceDTO[];
  monthlyQuota: number;
  monthlyLeadCount: number;
  actualAssignments?: number;
  remainingQuota: number;
  isActive: boolean;
  isSample?: boolean;
  subscriptionStatus: "active" | "inactive" | "pending";
}

export type AllocationStatus = "pending" | "allocated" | "failed";

export interface LeadDTO {
  _id: string;
  referenceId?: string;
  customerName: string;
  mobile: string;
  city: string;
  serviceId?: ServiceDTO;
  description: string;
  allocationStatus: AllocationStatus;
  leadStatus?: LeadStatus;
  allocationFailureReason?: string;
  assignedProviders?: string[];
  isSample?: boolean;
  createdAt: string;
}

export interface LeadAssignmentDTO {
  _id: string;
  leadId: string | LeadDTO;
  providerId?: {
    _id: string;
    providerCode?: string;
    providerName: string;
    ownerName?: string;
    city?: string;
    contactMobile?: string;
    isActive: boolean;
    subscriptionStatus?: string;
  };
  assignedAt: string;
  monthKey: string;
  status: "assigned" | "contacted" | "closed";
}

export interface AllocationResult {
  success: boolean;
  leadId: string;
  allocationStatus: "allocated" | "pending";
  assignedProviders: { id: string; providerName: string }[];
  failureReason?: string;
}

export interface SubscriptionDTO {
  _id: string;
  providerId: string;
  status: "active" | "pending" | "cancelled" | "expired";
  monthlyQuota: number;
  startDate: string;
  renewalDate: string;
}

export interface PaymentDTO {
  _id: string;
  providerId: string;
  subscriptionId: string;
  amount: number;
  status: "pending" | "succeeded" | "failed";
  paymentEventId?: string;
  createdAt: string;
}

export interface PaymentEventDTO {
  _id: string;
  eventId: string;
  signatureValid: boolean;
  processingStatus: "processed" | "duplicate" | "rejected" | "failed";
  receivedAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ServiceLeadSummary {
  name: string;
  code?: string;
  allocated: number;
  pending: number;
}

export interface LeadStatusSummary {
  allocated: number;
  pending: number;
  total: number;
  byLeadStatus?: Record<string, number>;
}

export interface ActivityDaySummary {
  date: string;
  leads: number;
  assignments: number;
}
