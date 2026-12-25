import { apiListRequest, apiRequest } from "./http-client";
import type {
  Notification,
  NotificationBadge,
  NotificationListParams,
  NotificationService,
} from "@/types";

function notificationsPath(businessId: string, suffix = ""): string {
  return `/businesses/${encodeURIComponent(businessId)}/notifications${suffix}`;
}

export const notificationApiService: NotificationService = {
  list(businessId, params?: NotificationListParams) {
    return apiListRequest<Notification>(notificationsPath(businessId), {
      query: {
        page: params?.page,
        page_size: params?.page_size,
        is_read: params?.is_read,
        type: params?.type,
      },
    });
  },
  getBadge(businessId) {
    return apiRequest<NotificationBadge>(notificationsPath(businessId, "/badge"));
  },
  markRead(businessId, notificationId) {
    return apiRequest<Notification>(
      notificationsPath(businessId, `/${encodeURIComponent(notificationId)}/read`),
      { method: "POST" },
    );
  },
  markAllRead(businessId) {
    return apiRequest<{ updated_count: number }>(notificationsPath(businessId, "/read-all"), {
      method: "POST",
    });
  },
  remove(businessId, notificationId) {
    return apiRequest<void>(
      notificationsPath(businessId, `/${encodeURIComponent(notificationId)}`),
      { method: "DELETE" },
    );
  },
};
