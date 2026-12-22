import {
  Provider,
  LeadAssignment,
  User,
  Subscription,
  Service,
} from "@/backend/models";
import type { ClientSession, Types } from "mongoose";

export const providerRepository = {
  async findAllPopulated() {
    const [providers, assignmentAgg] = await Promise.all([
      Provider.find({})
        .populate("servicesOffered", "code name")
        .sort({ providerCode: 1, providerName: 1 })
        .lean(),
      LeadAssignment.aggregate<{ _id: unknown; count: number }>([
        { $group: { _id: "$providerId", count: { $sum: 1 } } },
      ]),
    ]);

    const countByProvider = new Map(
      assignmentAgg.map((a) => [String(a._id), a.count])
    );

    return providers.map((p) => ({
      ...p,
      actualAssignments: countByProvider.get(p._id.toString()) ?? 0,
    }));
  },

  async findByIdPopulated(id: string) {
    const [provider, assignmentCount] = await Promise.all([
      Provider.findById(id).populate("servicesOffered", "code name").lean(),
      LeadAssignment.countDocuments({ providerId: id }),
    ]);
    if (!provider) return null;
    return {
      ...provider,
      actualAssignments: assignmentCount,
    };
  },

  async findQuotaById(id: string) {
    return Provider.findById(id)
      .select(
        "providerCode providerName ownerName city monthlyQuota monthlyLeadCount isActive subscriptionStatus"
      )
      .lean();
  },

  async findAllQuotas() {
    return Provider.find({})
      .select(
        "providerCode providerName ownerName city monthlyQuota monthlyLeadCount isActive subscriptionStatus"
      )
      .sort({ providerCode: 1, providerName: 1 })
      .lean();
  },

  async findByUserId(userId: Types.ObjectId | string) {
    return Provider.findOne({ userId });
  },

  async findByIdOrDefault(providerId?: string) {
    return providerId
      ? Provider.findById(providerId)
      : Provider.findOne({
          $or: [{ providerCode: "Provider 1" }, { providerName: "Provider 1" }],
        });
  },

  async findLeadsForProvider(providerId: string) {
    return LeadAssignment.find({ providerId })
      .populate({
        path: "leadId",
        populate: { path: "serviceId", select: "code name" },
      })
      .sort({ assignedAt: -1 })
      .lean();
  },

  async findForServiceWithSession(
    serviceId: Types.ObjectId | string,
    mandatoryCodes: string[],
    session: ClientSession
  ) {
    return Provider.find({
      $or: [
        { servicesOffered: serviceId },
        { providerCode: { $in: mandatoryCodes } },
        { providerName: { $in: mandatoryCodes } },
      ],
    })
      .sort({ providerCode: 1, providerName: 1 })
      .session(session);
  },

  async incrementLeadCountAtomically(
    providerId: Types.ObjectId | string,
    session: ClientSession
  ) {
    return Provider.findOneAndUpdate(
      {
        _id: providerId,
        isActive: true,
        $expr: { $lt: ["$monthlyLeadCount", "$monthlyQuota"] },
      },
      { $inc: { monthlyLeadCount: 1 } },
      { returnDocument: "after", session }
    );
  },

  async createWithUserAndSubscription(params: {
    providerName: string;
    ownerName: string;
    city: string;
    contactEmail: string;
    contactMobile: string;
    passwordHash: string;
    serviceIds: string[];
    monthlyQuota: number;
    isActive: boolean;
  }) {
    const validServices = await Service.find({
      _id: { $in: params.serviceIds },
      isActive: true,
    }).select("_id");

    const user = await User.create({
      name: params.providerName,
      email: params.contactEmail.toLowerCase(),
      mobile: params.contactMobile,
      passwordHash: params.passwordHash,
      role: "provider",
      status: params.isActive ? "active" : "inactive",
    });

    try {
      const provider = await Provider.create({
        userId: user._id,
        providerName: params.providerName,
        ownerName: params.ownerName,
        city: params.city,
        contactEmail: params.contactEmail.toLowerCase(),
        contactMobile: params.contactMobile,
        servicesOffered: validServices.map((s) => s._id),
        monthlyQuota: params.monthlyQuota,
        monthlyLeadCount: 0,
        isActive: params.isActive,
        isSample: false,
        subscriptionStatus: "active",
      });

      const now = new Date();
      const renewalDate = new Date(now);
      renewalDate.setMonth(renewalDate.getMonth() + 1);
      await Subscription.create({
        providerId: provider._id,
        status: "active",
        monthlyQuota: params.monthlyQuota,
        startDate: now,
        renewalDate,
      });

      return provider;
    } catch (err) {
      await User.findByIdAndDelete(user._id);
      throw err;
    }
  },

  async updateProviderById(
    id: string,
    updates: {
      providerName?: string;
      ownerName?: string;
      city?: string;
      contactEmail?: string;
      contactMobile?: string;
      serviceIds?: string[];
      monthlyQuota?: number;
      isActive?: boolean;
    }
  ) {
    const provider = await Provider.findById(id);
    if (!provider) return null;

    if (updates.providerName !== undefined) {
      provider.providerName = updates.providerName;
    }
    if (updates.ownerName !== undefined) {
      provider.ownerName = updates.ownerName;
    }
    if (updates.city !== undefined) {
      provider.city = updates.city;
    }
    if (updates.contactEmail !== undefined) {
      provider.contactEmail = updates.contactEmail.toLowerCase();
    }
    if (updates.contactMobile !== undefined) {
      provider.contactMobile = updates.contactMobile;
    }
    if (updates.serviceIds !== undefined) {
      const validServices = await Service.find({
        _id: { $in: updates.serviceIds },
      }).select("_id");
      provider.servicesOffered = validServices.map((s) => s._id);
    }
    if (updates.monthlyQuota !== undefined) {
      provider.monthlyQuota = updates.monthlyQuota;
    }
    if (updates.isActive !== undefined) {
      provider.isActive = updates.isActive;
    }

    await provider.save();

    const userUpdates: Record<string, unknown> = {};
    if (updates.providerName !== undefined) {
      userUpdates.name = updates.providerName;
    }
    if (updates.isActive !== undefined) {
      userUpdates.status = updates.isActive ? "active" : "inactive";
    }
    if (Object.keys(userUpdates).length > 0) {
      await User.findByIdAndUpdate(provider.userId, userUpdates);
    }

    return this.findByIdPopulated(id);
  },
};
