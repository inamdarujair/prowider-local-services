import {
  AllocationCounter,
  LeadAssignment,
  Notification,
  Service,
} from "@/backend/models";
import type { ClientSession, Types } from "mongoose";

export const allocationRepository = {
  async findServiceById(
    serviceId: Types.ObjectId | string,
    session: ClientSession
  ) {
    return Service.findById(serviceId).session(session);
  },

  async findAssignmentsByLead(
    leadId: Types.ObjectId | string,
    session: ClientSession
  ) {
    return LeadAssignment.find({ leadId })
      .populate("providerId", "providerName")
      .session(session);
  },

  async findOrCreateCounter(
    serviceId: Types.ObjectId | string,
    session: ClientSession
  ) {
    let counter = await AllocationCounter.findOne({ serviceId }).session(
      session
    );
    if (!counter) {
      const created = await AllocationCounter.create(
        [{ serviceId, rotationPosition: 0 }],
        { session }
      );
      counter = created[0];
    }
    return counter;
  },

  async createAssignmentAndNotification(
    params: {
      leadId: Types.ObjectId | string;
      providerId: Types.ObjectId | string;
      monthKey: string;
    },
    session: ClientSession
  ) {
    await LeadAssignment.create(
      [
        {
          leadId: params.leadId,
          providerId: params.providerId,
          monthKey: params.monthKey,
          status: "assigned",
        },
      ],
      { session }
    );

    await Notification.create(
      [
        {
          leadId: params.leadId,
          providerId: params.providerId,
          status: "sent",
          retryCount: 0,
        },
      ],
      { session }
    );
  },
};
