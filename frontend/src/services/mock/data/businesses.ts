import type { Business, BusinessMembership, BusinessSummary, User } from "@/types";

export const DEMO_USER: User = {
  id: "11111111-1111-4111-8111-111111111111",
  full_name: "Nusrat Jahan",
  email: "owner@bizmind.ai",
  phone: "+880 1711-234567",
  avatar_url: null,
  created_at: "2025-10-18T06:20:00Z",
};

export const NOVA_THREADS_ID = "b0000000-0000-4000-8000-000000000001";
export const GREEN_BASKET_ID = "b0000000-0000-4000-8000-000000000002";

export const DEMO_BUSINESSES: Business[] = [
  {
    id: NOVA_THREADS_ID,
    name: "Nova Threads",
    business_type: "clothing",
    currency: "BDT",
    timezone: "Asia/Dhaka",
    phone: "+880 1711-234567",
    address: "House 12, Road 5, Dhanmondi, Dhaka 1205",
    logo_url: null,
    invoice_prefix: "NT",
    low_stock_threshold_default: 8,
    created_at: "2025-11-02T08:30:00Z",
    updated_at: "2026-11-18T10:15:00Z",
  },
  {
    id: GREEN_BASKET_ID,
    name: "Green Basket Grocery",
    business_type: "grocery",
    currency: "BDT",
    timezone: "Asia/Dhaka",
    phone: "+880 1812-556677",
    address: "Shop 4, Banani Market, Dhaka 1213",
    logo_url: null,
    invoice_prefix: "GB",
    low_stock_threshold_default: 15,
    created_at: "2026-02-11T05:00:00Z",
    updated_at: "2026-10-30T09:40:00Z",
  },
];

function toSummary(business: Business): BusinessSummary {
  return {
    id: business.id,
    name: business.name,
    business_type: business.business_type,
    currency: business.currency,
    logo_url: business.logo_url,
  };
}

export const DEMO_MEMBERSHIPS: BusinessMembership[] = [
  {
    id: "c0000000-0000-4000-8000-000000000001",
    business_id: NOVA_THREADS_ID,
    user_id: DEMO_USER.id,
    role: "owner",
    status: "active",
    is_default: true,
    created_at: "2025-11-02T08:30:00Z",
    business: toSummary(DEMO_BUSINESSES[0]),
  },
  {
    id: "c0000000-0000-4000-8000-000000000002",
    business_id: GREEN_BASKET_ID,
    user_id: DEMO_USER.id,
    role: "manager",
    status: "active",
    is_default: false,
    created_at: "2026-02-14T07:10:00Z",
    business: toSummary(DEMO_BUSINESSES[1]),
  },
];

/** Mutable in-memory copy so demo interactions (e.g. settings) can persist for the session. */
const businessStore = new Map<string, Business>(DEMO_BUSINESSES.map((item) => [item.id, item]));

export function getBusinessRecord(businessId: string): Business | undefined {
  return businessStore.get(businessId);
}

export function saveBusinessRecord(business: Business): Business {
  const next = { ...business, updated_at: new Date().toISOString() };
  businessStore.set(next.id, next);
  return next;
}

export function getMemberships(): BusinessMembership[] {
  return DEMO_MEMBERSHIPS.map((membership) => {
    const record = businessStore.get(membership.business_id) ?? DEMO_BUSINESSES.find((b) => b.id === membership.business_id);
    return record ? { ...membership, business: toSummary(record) } : membership;
  });
}
