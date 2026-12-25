import { ApiError } from "@/lib/api-error";

function unavailable(feature: string): never {
  throw new ApiError({
    code: "DEMO_NOT_AVAILABLE",
    status: 501,
    message: `${feature} is not available in the preview data layer yet. Connect the Django API or finish this module's mock service.`,
  });
}

/**
 * Typed placeholder for modules whose mock service arrives with that module's
 * milestone. Every method rejects with a clear DEMO_NOT_AVAILABLE error instead
 * of silently returning fake data.
 */
export function createUnavailableMock<T extends object>(feature: string): T {
  return new Proxy({} as T, {
    get(_target, property) {
      if (typeof property !== "string") return undefined;
      return () => unavailable(feature);
    },
  });
}
