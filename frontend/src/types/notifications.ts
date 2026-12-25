import type { ISODateTime, UUID } from "./common";
import type { PaginationParams, PagedResult } from "./api";

export type NotificationType =
  | "low_stock"
  | "out_of_stock"
  | "import_completed"
  | "report_ready"
  | "assistant"
  | "system";

export interface Notification {
  id: UUID;
  business_id: UUID;
  user_id: UUID | null;
  type: NotificationType;
  title: string;
  message: string;
  /** In-app route to open, e.g. "/dashboard/inventory". */
  link: string | null;
  is_read: boolean;
  created_at: ISODateTime;
  read_at: ISODateTime | null;
}

export interface NotificationListParams extends PaginationParams {
  is_read?: boolean;
  type?: NotificationType;
}

/** Small summary payload used by the topbar bell. */
export interface NotificationBadge {
  unread_count: number;
  latest: Notification[];
}

export interface NotificationService {
  list(businessId: UUID, params?: NotificationListParams): Promise<PagedResult<Notification>>;
  getBadge(businessId: UUID): Promise<NotificationBadge>;
  markRead(businessId: UUID, notificationId: UUID): Promise<Notification>;
  markAllRead(businessId: UUID): Promise<{ updated_count: number }>;
  remove(businessId: UUID, notificationId: UUID): Promise<void>;
}
