import { apiRequest } from "./http-client";
import type {
  Business,
  BusinessCreatePayload,
  BusinessListParams,
  BusinessMember,
  BusinessMembership,
  BusinessService,
  BusinessUpdatePayload,
  MemberInvitePayload,
  MemberUpdatePayload,
} from "@/types";

const BASE = "/businesses";

function businessPath(businessId: string, suffix = ""): string {
  return `${BASE}/${encodeURIComponent(businessId)}${suffix}`;
}

export const businessApiService: BusinessService = {
  listMine() {
    return apiRequest<BusinessMembership[]>("/me/businesses");
  },
  get(businessId) {
    return apiRequest<Business>(businessPath(businessId));
  },
  create(payload: BusinessCreatePayload) {
    return apiRequest<Business>(BASE, { method: "POST", body: payload });
  },
  update(businessId, payload: BusinessUpdatePayload) {
    return apiRequest<Business>(businessPath(businessId), { method: "PATCH", body: payload });
  },
  listMembers(businessId, params?: BusinessListParams) {
    return apiRequest<BusinessMember[]>(businessPath(businessId, "/members"), {
      query: { search: params?.search, status: params?.status },
    });
  },
  inviteMember(businessId, payload: MemberInvitePayload) {
    return apiRequest<BusinessMember>(businessPath(businessId, "/members"), {
      method: "POST",
      body: payload,
    });
  },
  updateMember(businessId, memberId, payload: MemberUpdatePayload) {
    return apiRequest<BusinessMember>(
      businessPath(businessId, `/members/${encodeURIComponent(memberId)}`),
      { method: "PATCH", body: payload },
    );
  },
  removeMember(businessId, memberId) {
    return apiRequest<void>(businessPath(businessId, `/members/${encodeURIComponent(memberId)}`), {
      method: "DELETE",
    });
  },
};
