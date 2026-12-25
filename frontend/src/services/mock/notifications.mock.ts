import { ApiError } from "@/lib/api-error";
import type {
  Notification,
  NotificationBadge,
  NotificationListParams,
  NotificationService,
} from "@/types";

import { GREEN_BASKET_ID, NOVA_THREADS_ID } from "./data/businesses";
import { mockDelay, paginate } from "./mock-utils";

const NOW = Date.now();
const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();

function seedNotifications(): Notification[] {
  return [
    {
      id: "e1000000-0000-4000-8000-000000000001",
      business_id: NOVA_THREADS_ID,
      user_id: null,
      type: "out_of_stock",
      title: "Oxford Formal Shirt is out of stock",
      message: "NT-SHT-002 has reached 0 units. Reorder soon to avoid missed sales.",
      link: "/dashboard/inventory",
      is_read: false,
      created_at: minutesAgo(18),
      read_at: null,
    },
    {
      id: "e1000000-0000-4000-8000-000000000002",
      business_id: NOVA_THREADS_ID,
      user_id: null,
      type: "low_stock",
      title: "3 products are running low",
      message: "Embroidered Eid Panjabi, Puffer Winter Jacket and Canvas Tote Bag need restocking.",
      link: "/dashboard/inventory",
      is_read: false,
      created_at: minutesAgo(95),
      read_at: null,
    },
    {
      id: "e1000000-0000-4000-8000-000000000003",
      business_id: NOVA_THREADS_ID,
      user_id: null,
      type: "assistant",
      title: "Ask the AI Business Assistant",
      message: "Try asking which products need restocking before the weekend.",
      link: "/dashboard/assistant",
      is_read: false,
      created_at: minutesAgo(60 * 5),
      read_at: null,
    },
    {
      id: "e1000000-0000-4000-8000-000000000004",
      business_id: NOVA_THREADS_ID,
      user_id: null,
      type: "system",
      title: "Welcome to the BizMind preview",
      message: "This workspace uses sample data. Backend services are not connected yet.",
      link: null,
      is_read: true,
      created_at: minutesAgo(60 * 26),
      read_at: minutesAgo(60 * 25),
    },
    {
      id: "e2000000-0000-4000-8000-000000000001",
      business_id: GREEN_BASKET_ID,
      user_id: null,
      type: "out_of_stock",
      title: "Fresh Milk 1L is out of stock",
      message: "GB-DAI-001 has reached 0 units. Reorder from your dairy supplier.",
      link: "/dashboard/inventory",
      is_read: false,
      created_at: minutesAgo(12),
      read_at: null,
    },
    {
      id: "e2000000-0000-4000-8000-000000000002",
      business_id: GREEN_BASKET_ID,
      user_id: null,
      type: "low_stock",
      title: "Soybean Oil 1L and 1 more are low",
      message: "Soybean Oil 1L and Red Lentil (Masoor Dal) 1kg are at or below their reorder levels.",
      link: "/dashboard/inventory",
      is_read: false,
      created_at: minutesAgo(48),
      read_at: null,
    },
    {
      id: "e2000000-0000-4000-8000-000000000003",
      business_id: GREEN_BASKET_ID,
      user_id: null,
      type: "system",
      title: "Manager access enabled",
      message: "You can manage daily operations for Green Basket Grocery. Business settings are owner-only.",
      link: null,
      is_read: true,
      created_at: minutesAgo(60 * 40),
      read_at: minutesAgo(60 * 39),
    },
  ];
}

let notifications: Notification[] = seedNotifications();

function requireNotification(businessId: string, notificationId: string): Notification {
  const item = notifications.find(
    (notification) =>
      notification.id === notificationId && notification.business_id === businessId,
  );
  if (!item) {
    throw new ApiError({
      code: "NOT_FOUND",
      status: 404,
      message: "Notification not found.",
    });
  }
  return item;
}

export const notificationMockService: NotificationService = {
  async list(businessId, params?: NotificationListParams) {
    await mockDelay(300);
    let items = notifications.filter((n) => n.business_id === businessId);
    if (params?.is_read !== undefined) {
      items = items.filter((n) => n.is_read === params.is_read);
    }
    if (params?.type) {
      items = items.filter((n) => n.type === params.type);
    }
    return paginate(items, params?.page, params?.page_size);
  },

  async getBadge(businessId): Promise<NotificationBadge> {
    await mockDelay(250);
    const items = notifications
      .filter((n) => n.business_id === businessId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    return {
      unread_count: items.filter((n) => !n.is_read).length,
      latest: items.slice(0, 5),
    };
  },

  async markRead(businessId, notificationId) {
    await mockDelay(150);
    const item = requireNotification(businessId, notificationId);
    const updated: Notification = {
      ...item,
      is_read: true,
      read_at: item.read_at ?? new Date().toISOString(),
    };
    notifications = notifications.map((n) => (n.id === updated.id ? updated : n));
    return updated;
  },

  async markAllRead(businessId) {
    await mockDelay(200);
    let updatedCount = 0;
    const now = new Date().toISOString();
    notifications = notifications.map((n) => {
      if (n.business_id === businessId && !n.is_read) {
        updatedCount += 1;
        return { ...n, is_read: true, read_at: now };
      }
      return n;
    });
    return { updated_count: updatedCount };
  },

  async remove(businessId, notificationId) {
    await mockDelay(150);
    requireNotification(businessId, notificationId);
    notifications = notifications.filter((n) => n.id !== notificationId);
  },
};
