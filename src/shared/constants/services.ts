export const SERVICE_CODES = ["Service 1", "Service 2", "Service 3"] as const;
export type ServiceCode = (typeof SERVICE_CODES)[number];

export const SERVICE_NAMES = [
  "Home Cleaning",
  "AC Installation & Repair",
  "Plumbing & Maintenance",
] as const;
export type ServiceName = (typeof SERVICE_NAMES)[number];

export const SERVICE_CATALOG: Record<
  ServiceCode,
  { code: ServiceCode; name: ServiceName; description: string }
> = {
  "Service 1": {
    code: "Service 1",
    name: "Home Cleaning",
    description:
      "Deep home cleaning, kitchen & bathroom sanitization, and residential upkeep.",
  },
  "Service 2": {
    code: "Service 2",
    name: "AC Installation & Repair",
    description:
      "Split & window AC installation, gas refill, coil servicing, and compressor repair.",
  },
  "Service 3": {
    code: "Service 3",
    name: "Plumbing & Maintenance",
    description:
      "Leak detection, pipe fitting, bathroom fixtures, water tank & pump maintenance.",
  },
};

export interface ServiceAllocationRule {
  mandatory: string[];
  pool: string[];
  additionalNeeded: number;
}

export const SERVICE_ALLOCATION_RULES: Record<
  ServiceCode,
  ServiceAllocationRule
> = {
  "Service 1": {
    mandatory: ["Provider 1"],
    pool: ["Provider 2", "Provider 3", "Provider 4"],
    additionalNeeded: 2,
  },
  "Service 2": {
    mandatory: ["Provider 5"],
    pool: ["Provider 6", "Provider 7", "Provider 8"],
    additionalNeeded: 2,
  },
  "Service 3": {
    mandatory: ["Provider 1", "Provider 4"],
    pool: [
      "Provider 2",
      "Provider 3",
      "Provider 5",
      "Provider 6",
      "Provider 7",
      "Provider 8",
    ],
    additionalNeeded: 1,
  },
};

export const LEAD_STATUSES = [
  "New",
  "Assigned",
  "Contacted",
  "In Progress",
  "Completed",
  "Cancelled",
  "Pending Allocation",
] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export const SAMPLE_BUSINESS_PROFILES: Record<
  string,
  {
    providerCode: string;
    providerName: string;
    ownerName: string;
    city: string;
    email: string;
    mobile: string;
    serviceCodes: ServiceCode[];
  }
> = {
  "Provider 1": {
    providerCode: "Provider 1",
    providerName: "UrbanCare Solutions",
    ownerName: "Rajesh Deshmukh",
    city: "Mumbai",
    email: "provider1@prowider.in",
    mobile: "9000000001",
    serviceCodes: ["Service 1", "Service 3"],
  },
  "Provider 2": {
    providerCode: "Provider 2",
    providerName: "SparkleClean Services",
    ownerName: "Sneha Kulkarni",
    city: "Pune",
    email: "provider2@prowider.in",
    mobile: "9000000002",
    serviceCodes: ["Service 1", "Service 3"],
  },
  "Provider 3": {
    providerCode: "Provider 3",
    providerName: "HomeEase Maintenance",
    ownerName: "Vikram Joshi",
    city: "Thane",
    email: "provider3@prowider.in",
    mobile: "9000000003",
    serviceCodes: ["Service 1", "Service 3"],
  },
  "Provider 4": {
    providerCode: "Provider 4",
    providerName: "SafeHome Services",
    ownerName: "Ananya Patil",
    city: "Navi Mumbai",
    email: "provider4@prowider.in",
    mobile: "9000000004",
    serviceCodes: ["Service 1", "Service 3"],
  },
  "Provider 5": {
    providerCode: "Provider 5",
    providerName: "CoolFix AC Services",
    ownerName: "Manish Verma",
    city: "Mumbai",
    email: "provider5@prowider.in",
    mobile: "9000000005",
    serviceCodes: ["Service 2", "Service 3"],
  },
  "Provider 6": {
    providerCode: "Provider 6",
    providerName: "QuickPlumb Works",
    ownerName: "Suresh Nair",
    city: "Pune",
    email: "provider6@prowider.in",
    mobile: "9000000006",
    serviceCodes: ["Service 2", "Service 3"],
  },
  "Provider 7": {
    providerCode: "Provider 7",
    providerName: "Prime Maintenance Co.",
    ownerName: "Kiran Chavan",
    city: "Nagpur",
    email: "provider7@prowider.in",
    mobile: "9000000007",
    serviceCodes: ["Service 2", "Service 3"],
  },
  "Provider 8": {
    providerCode: "Provider 8",
    providerName: "AquaFix Installations",
    ownerName: "Deepak Shinde",
    city: "Nashik",
    email: "provider8@prowider.in",
    mobile: "9000000008",
    serviceCodes: ["Service 2", "Service 3"],
  },
};

export const DEFAULT_MONTHLY_QUOTA = 10;
export const SUBSCRIPTION_PLAN_AMOUNT = 999;

export const SOCKET_EVENTS = [
  "lead:created",
  "lead:assigned",
  "lead:pending",
  "lead:updated",
  "quota:updated",
  "notification:failed",
] as const;

export type SocketEventName = (typeof SOCKET_EVENTS)[number];
