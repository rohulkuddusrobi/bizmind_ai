"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { STORAGE_KEYS } from "@/config/demo";
import { hasPermission } from "@/config/permissions";
import { getErrorMessage } from "@/lib/api-error";
import { authService, businessService } from "@/services";
import type {
  BusinessMembership,
  BusinessRole,
  BusinessSummary,
  Permission,
  User,
} from "@/types";

type BusinessStatus = "loading" | "ready" | "error";

interface BusinessContextValue {
  /** Loading state for the authenticated workspace (profile + memberships). */
  status: BusinessStatus;
  error: string | null;
  reload: () => void;
  user: User | null;
  memberships: BusinessMembership[];
  activeMembership: BusinessMembership | null;
  activeBusiness: BusinessSummary | null;
  activeBusinessId: string | null;
  role: BusinessRole | null;
  /** Switches the active business. Every tenant-scoped request must use the new id. */
  switchBusiness: (businessId: string) => void;
  /** UI-only permission check derived from the active membership role. */
  can: (permission: Permission) => boolean;
}

const BusinessContext = createContext<BusinessContextValue | null>(null);

function readStoredBusinessId(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.activeBusinessId);
  } catch {
    return null;
  }
}

function writeStoredBusinessId(businessId: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.activeBusinessId, businessId);
  } catch {
    // Storage can be unavailable (private mode / blocked cookies). The selector
    // still works for the current page session.
  }
}

function pickActiveMembership(
  memberships: BusinessMembership[],
  storedBusinessId: string | null,
): BusinessMembership | null {
  return (
    memberships.find((membership) => membership.business_id === storedBusinessId) ??
    memberships.find((membership) => membership.is_default) ??
    memberships[0] ??
    null
  );
}

/**
 * Holds the signed-in user's business memberships and the currently selected
 * business. The frontend NEVER treats business_id as authorization: it only
 * selects which tenant-scoped endpoints to call, and the backend must verify
 * membership and role for every request.
 */
export function BusinessProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<BusinessStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [memberships, setMemberships] = useState<BusinessMembership[]>([]);
  const [activeBusinessId, setActiveBusinessId] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    let cancelled = false;

    Promise.all([authService.getProfile(), businessService.listMine()]).then(
      ([profile, list]) => {
        if (cancelled) return;
        const active = pickActiveMembership(list, readStoredBusinessId());
        setUser(profile);
        setMemberships(list);
        setActiveBusinessId(active?.business_id ?? null);
        setError(null);
        setStatus("ready");
      },
      (loadError: unknown) => {
        if (cancelled) return;
        setError(
          getErrorMessage(loadError, "We could not load your workspace. Please try again."),
        );
        setStatus("error");
      },
    );

    return () => {
      cancelled = true;
    };
  }, [reloadToken]);

  const reload = useCallback(() => {
    setError(null);
    setStatus("loading");
    setReloadToken((token) => token + 1);
  }, []);

  const switchBusiness = useCallback(
    (businessId: string) => {
      const target = memberships.find((membership) => membership.business_id === businessId);
      if (!target) return;
      setActiveBusinessId(target.business_id);
      writeStoredBusinessId(target.business_id);
    },
    [memberships],
  );

  const activeMembership = useMemo(
    () => memberships.find((membership) => membership.business_id === activeBusinessId) ?? null,
    [memberships, activeBusinessId],
  );

  const can = useCallback(
    (permission: Permission) => hasPermission(activeMembership?.role, permission),
    [activeMembership],
  );

  const value = useMemo<BusinessContextValue>(
    () => ({
      status,
      error,
      reload,
      user,
      memberships,
      activeMembership,
      activeBusiness: activeMembership?.business ?? null,
      activeBusinessId: activeMembership?.business_id ?? null,
      role: activeMembership?.role ?? null,
      switchBusiness,
      can,
    }),
    [status, error, reload, user, memberships, activeMembership, switchBusiness, can],
  );

  return <BusinessContext.Provider value={value}>{children}</BusinessContext.Provider>;
}

export function useBusiness(): BusinessContextValue {
  const context = useContext(BusinessContext);
  if (!context) {
    throw new Error("useBusiness must be used inside <BusinessProvider>.");
  }
  return context;
}
