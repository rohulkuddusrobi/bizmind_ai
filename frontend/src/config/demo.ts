/**
 * Demo account credentials for the preview workspace. These are intentionally
 * public and are NOT valid against a real backend. Remove this file's usage
 * once Django JWT authentication is connected.
 */
export const DEMO_CREDENTIALS = {
  email: "owner@bizmind.ai",
  password: "Demo@1234",
  hint: "Demo account — the backend is not connected yet.",
} as const;

/** Prefix applied to localStorage keys owned by the frontend preview. */
export const STORAGE_KEYS = {
  activeBusinessId: "bizmind.activeBusinessId",
} as const;
