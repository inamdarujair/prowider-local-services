import { Lead, Service, LeadAssignment, Notification } from "@/backend/models";
import type { ClientSession, Types } from "mongoose";
import type { LeadStatus } from "@/shared/constants/services";

export const leadRepository = {
  async findServiceByIdOrName(serviceId?: string, serviceName?: string) {
    if (serviceId) {
      return Service.findById(serviceId);
    }
    if (serviceName) {
      return Service.findOne({
        $or: [{ name: serviceName }, { code: serviceName }],
      });
    }
    return null;
  },

  async generateNextReferenceId(): Promise<string> {
    const count = await Lead.countDocuments({});
    return `PRW-${1001 + count}`;
  },

  async createLead(data: {
    referenceId?: string;
    customerName: string;
    mobile: string;
    city: string;
    serviceId: Types.ObjectId | string;
    description: string;
  }) {
    return Lead.create({
      ...data,
      allocationStatus: "pending",
      leadStatus: "New",
    });
  },

  async findByIdPopulated(id: string) {
    return Lead.findById(id).populate("serviceId", "code name").lean();
  },

  async findByIdWithSession(id: string, session: ClientSession) {
    return Lead.findById(id).session(session);
  },

  async markPending(id: string, reason: string) {
    return Lead.findByIdAndUpdate(id, {
      allocationStatus: "pending",
      leadStatus: "Pending Allocation",
      allocationFailureReason: reason,
    });
  },

  async findPendingLeads(limit = 50) {
    return Lead.find({ allocationStatus: "pending" })
      .populate("serviceId", "code name")
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  },

  async findPendingLeadDocsForRetry(limit = 50) {
    return Lead.find({ allocationStatus: "pending" })
      .sort({ createdAt: 1 })
      .limit(limit);
  },

  async isAssignedToProvider(leadId: string, providerId: string): Promise<boolean> {
    const match = await LeadAssignment.exists({ leadId, providerId });
    return Boolean(match);
  },

  async listPaginated(params: {
    q?: string;
    serviceFilter?: string;
    statusFilter?: string;
    leadStatusFilter?: string;
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    providerIdScope?: string;
    page: number;
    limit: number;
  }) {
    const query: Record<string, unknown> = {};

    if (params.providerIdScope) {
      const assigned = await LeadAssignment.find({
        providerId: params.providerIdScope,
      })
        .select("leadId")
        .lean();
      query._id = { $in: assigned.map((a) => a.leadId) };
    }

    if (params.q) {
      query.$or = [
        { referenceId: { $regex: params.q, $options: "i" } },
        { customerName: { $regex: params.q, $options: "i" } },
        { mobile: { $regex: params.q, $options: "i" } },
        { city: { $regex: params.q, $options: "i" } },
      ];
    }

    if (params.serviceFilter && params.serviceFilter !== "all") {
      const svc = await Service.findOne({
        $or: [{ name: params.serviceFilter }, { code: params.serviceFilter }],
      });
      if (svc) {
        query.serviceId = svc._id;
      }
    }

    if (params.statusFilter && params.statusFilter !== "all") {
      query.allocationStatus = params.statusFilter;
    }

    if (params.leadStatusFilter && params.leadStatusFilter !== "all") {
      query.leadStatus = params.leadStatusFilter;
    }

    const allowedSortFields = new Set([
      "createdAt",
      "customerName",
      "city",
      "leadStatus",
      "allocationStatus",
    ]);
    const sortField =
      params.sortBy && allowedSortFields.has(params.sortBy)
        ? params.sortBy
        : "createdAt";
    const sortDir = params.sortOrder === "asc" ? 1 : -1;

    const total = await Lead.countDocuments(query);
    const leads = await Lead.find(query)
      .populate("serviceId", "code name")
      .sort({ [sortField]: sortDir })
      .skip((params.page - 1) * params.limit)
      .limit(params.limit)
      .lean();

    const leadIds = leads.map((l) => l._id);
    const assignments = await LeadAssignment.find({ leadId: { $in: leadIds } })
      .populate("providerId", "providerName")
      .lean();

    const assignmentsByLead = new Map<string, string[]>();
    for (const a of assignments) {
      const key = a.leadId.toString();
      const list = assignmentsByLead.get(key) || [];
      const prov = a.providerId as unknown as { providerName?: string };
      if (prov?.providerName) list.push(prov.providerName);
      assignmentsByLead.set(key, list);
    }

    return {
      leads: leads.map((l) => ({
        ...l,
        assignedProviders: assignmentsByLead.get(l._id.toString()) || [],
      })),
      total,
    };
  },

  async getServiceBreakdown(providerIdScope?: string) {
    let leadIdFilter: unknown[] | null = null;
    if (providerIdScope) {
      const assigned = await LeadAssignment.find({
        providerId: providerIdScope,
      })
        .select("leadId")
        .lean();
      leadIdFilter = assigned.map((a) => a.leadId);
    }

    const matchStage = leadIdFilter
      ? [{ $match: { _id: { $in: leadIdFilter } } }]
      : [];

    const [services, agg] = await Promise.all([
      Service.find({}).select("code name").sort({ code: 1, name: 1 }).lean(),
      Lead.aggregate<{
        _id: { serviceId: unknown; status: string };
        count: number;
      }>([
        ...matchStage,
        {
          $group: {
            _id: { serviceId: "$serviceId", status: "$allocationStatus" },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    return services.map((svc) => {
      const idStr = svc._id.toString();
      let allocated = 0;
      let pending = 0;
      for (const row of agg) {
        if (String(row._id.serviceId) === idStr) {
          if (row._id.status === "allocated") allocated += row.count;
          else if (row._id.status === "pending") pending += row.count;
        }
      }
      return { name: svc.name, code: svc.code, allocated, pending };
    });
  },

  async getStatusAndActivitySummary(providerIdScope?: string) {
    let scopedLeadIds: unknown[] | null = null;
    if (providerIdScope) {
      const assigned = await LeadAssignment.find({
        providerId: providerIdScope,
      })
        .select("leadId")
        .lean();
      scopedLeadIds = assigned.map((a) => a.leadId);
    }

    const leadMatch = scopedLeadIds
      ? [{ $match: { _id: { $in: scopedLeadIds } } }]
      : [];
    const assignmentMatch = providerIdScope
      ? [{ $match: { providerId: providerIdScope } }]
      : [];

    const [statusAgg, leadStatusAgg, leadsByDay, assignmentsByDay] =
      await Promise.all([
        Lead.aggregate<{ _id: string; count: number }>([
          ...leadMatch,
          { $group: { _id: "$allocationStatus", count: { $sum: 1 } } },
        ]),
        Lead.aggregate<{ _id: string; count: number }>([
          ...leadMatch,
          { $group: { _id: "$leadStatus", count: { $sum: 1 } } },
        ]),
        Lead.aggregate<{ _id: string; count: number }>([
          ...leadMatch,
          {
            $group: {
              _id: {
                $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        LeadAssignment.aggregate<{ _id: string; count: number }>([
          ...assignmentMatch,
          {
            $lookup: {
              from: "leads",
              localField: "leadId",
              foreignField: "_id",
              as: "leadDoc",
            },
          },
          { $unwind: "$leadDoc" },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: "%Y-%m-%d",
                  date: "$leadDoc.createdAt",
                },
              },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
      ]);

    let allocated = 0;
    let pending = 0;
    for (const s of statusAgg) {
      if (s._id === "allocated") allocated = s.count;
      else if (s._id === "pending") pending = s.count;
    }

    const byLeadStatus: Record<string, number> = {};
    for (const ls of leadStatusAgg) {
      if (ls._id) byLeadStatus[ls._id] = ls.count;
    }

    const dayMap = new Map<string, { leads: number; assignments: number }>();
    for (const row of leadsByDay) {
      dayMap.set(row._id, { leads: row.count, assignments: 0 });
    }
    for (const row of assignmentsByDay) {
      const existing = dayMap.get(row._id) || { leads: 0, assignments: 0 };
      existing.assignments = row.count;
      dayMap.set(row._id, existing);
    }

    const activitySummary = Array.from(dayMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, counts]) => ({
        date: date.slice(5),
        leads: counts.leads,
        assignments: counts.assignments,
      }));

    return {
      statusSummary: {
        allocated,
        pending,
        total: allocated + pending,
        byLeadStatus,
      },
      activitySummary,
    };
  },

  async findLeadDetails(id: string) {
    const lead = await Lead.findById(id).populate("serviceId", "code name").lean();
    if (!lead) return null;

    const [assignments, notifications] = await Promise.all([
      LeadAssignment.find({ leadId: lead._id })
        .populate(
          "providerId",
          "providerCode providerName ownerName city contactMobile isActive subscriptionStatus"
        )
        .lean(),
      Notification.find({ leadId: lead._id })
        .populate("providerId", "providerName")
        .lean(),
    ]);

    return { lead, assignments, notifications };
  },

  async updateLeadStatus(id: string, leadStatus: LeadStatus) {
    const updated = await Lead.findByIdAndUpdate(
      id,
      { leadStatus },
      { returnDocument: "after" }
    )
      .populate("serviceId", "code name")
      .lean();
    return updated;
  },
};
