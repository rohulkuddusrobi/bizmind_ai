import { ApiError } from "@/lib/api-error";
import type {
  Business,
  BusinessMember,
  BusinessService,
  BusinessUpdatePayload,
} from "@/types";

import {
  DEMO_USER,
  getBusinessRecord,
  getMemberships,
  saveBusinessRecord,
} from "./data/businesses";
import { mockDelay } from "./mock-utils";

function requireBusiness(businessId: string): Business {
  const record = getBusinessRecord(businessId);
  if (!record) {
    throw new ApiError({
      code: "NOT_FOUND",
      status: 404,
      message: "The selected business could not be found.",
    });
  }
  return record;
}

function notAvailable(feature: string): never {
  throw new ApiError({
    code: "DEMO_NOT_AVAILABLE",
    status: 501,
    message: `${feature} is not available in the preview workspace.`,
  });
}

export const businessMockService: BusinessService = {
  async listMine() {
    await mockDelay(300);
    return getMemberships();
  },

  async get(businessId) {
    await mockDelay(250);
    return requireBusiness(businessId);
  },

  async create(): Promise<Business> {
    await mockDelay();
    return notAvailable("Creating a business");
  },

  async update(businessId, payload: BusinessUpdatePayload) {
    await mockDelay();
    const current = requireBusiness(businessId);
    return saveBusinessRecord({
      ...current,
      ...payload,
      name: payload.name?.trim() || current.name,
    });
  },

  async listMembers(businessId): Promise<BusinessMember[]> {
    await mockDelay();
    requireBusiness(businessId);
    const membership = getMemberships().find((item) => item.business_id === businessId);
    if (!membership) return [];
    return [
      {
        id: membership.id,
        business_id: membership.business_id,
        user: {
          id: DEMO_USER.id,
          full_name: DEMO_USER.full_name,
          email: DEMO_USER.email,
        },
        role: membership.role,
        status: membership.status,
        created_at: membership.created_at,
      },
    ];
  },

  async inviteMember(): Promise<BusinessMember> {
    await mockDelay();
    return notAvailable("Team invitations");
  },

  async updateMember(): Promise<BusinessMember> {
    await mockDelay();
    return notAvailable("Changing member roles");
  },

  async removeMember(): Promise<void> {
    await mockDelay();
    notAvailable("Removing team members");
  },
};
