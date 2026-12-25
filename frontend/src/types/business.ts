import type { ISODateTime, BusinessRole, BusinessType, CurrencyCode, UUID } from "./common";
import type { PaginationParams } from "./api";
import type { UserSummary } from "./auth";

export type MembershipStatus = "active" | "invited" | "suspended";

export interface Business {
  id: UUID;
  name: string;
  business_type: BusinessType;
  currency: CurrencyCode;
  timezone: string;
  phone: string | null;
  address: string | null;
  logo_url: string | null;
  invoice_prefix: string;
  low_stock_threshold_default: number;
  created_at: ISODateTime;
  updated_at: ISODateTime;
}

/** Compact business record embedded inside membership and session payloads. */
export interface BusinessSummary {
  id: UUID;
  name: string;
  business_type: BusinessType;
  currency: CurrencyCode;
  logo_url: string | null;
}

export interface BusinessMembership {
  id: UUID;
  business_id: UUID;
  user_id: UUID;
  role: BusinessRole;
  status: MembershipStatus;
  is_default: boolean;
  created_at: ISODateTime;
  business: BusinessSummary;
}

export interface BusinessMember {
  id: UUID;
  business_id: UUID;
  user: UserSummary;
  role: BusinessRole;
  status: MembershipStatus;
  created_at: ISODateTime;
}

export interface BusinessCreatePayload {
  name: string;
  business_type: BusinessType;
  currency?: CurrencyCode;
  phone?: string | null;
  address?: string | null;
  invoice_prefix?: string;
}

export interface BusinessUpdatePayload {
  name?: string;
  business_type?: BusinessType;
  currency?: CurrencyCode;
  timezone?: string;
  phone?: string | null;
  address?: string | null;
  logo_url?: string | null;
  invoice_prefix?: string;
  low_stock_threshold_default?: number;
}

export interface MemberInvitePayload {
  email: string;
  role: Exclude<BusinessRole, "owner">;
}

export interface MemberUpdatePayload {
  role: Exclude<BusinessRole, "owner">;
}

export interface BusinessListParams extends PaginationParams {
  search?: string;
  status?: MembershipStatus;
}

export interface BusinessService {
  /** Businesses the authenticated user belongs to (active memberships only). */
  listMine(): Promise<BusinessMembership[]>;
  get(businessId: UUID): Promise<Business>;
  create(payload: BusinessCreatePayload): Promise<Business>;
  update(businessId: UUID, payload: BusinessUpdatePayload): Promise<Business>;
  listMembers(businessId: UUID, params?: BusinessListParams): Promise<BusinessMember[]>;
  inviteMember(businessId: UUID, payload: MemberInvitePayload): Promise<BusinessMember>;
  updateMember(
    businessId: UUID,
    memberId: UUID,
    payload: MemberUpdatePayload,
  ): Promise<BusinessMember>;
  removeMember(businessId: UUID, memberId: UUID): Promise<void>;
}
