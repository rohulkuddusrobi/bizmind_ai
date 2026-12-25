"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Bell,
  BellOff,
  ChartNoAxesCombined,
  CheckCheck,
  FileSpreadsheet,
  Info,
  Loader2,
  Package,
  RefreshCw,
  Sparkles,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useBusiness } from "@/features/business/business-provider";
import { getErrorMessage } from "@/lib/api-error";
import { formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { notificationService } from "@/services";
import type { Notification, NotificationType } from "@/types";

interface BadgeState {
  businessId: string;
  status: "ready" | "error";
  unreadCount: number;
  latest: Notification[];
  error?: string;
}

const NOTIFICATION_ICONS: Record<NotificationType, { icon: LucideIcon; tile: string }> = {
  low_stock: { icon: Package, tile: "bg-amber-50 text-amber-700" },
  out_of_stock: { icon: TriangleAlert, tile: "bg-rose-50 text-rose-700" },
  import_completed: { icon: FileSpreadsheet, tile: "bg-emerald-50 text-emerald-700" },
  report_ready: { icon: ChartNoAxesCombined, tile: "bg-blue-50 text-blue-700" },
  assistant: { icon: Sparkles, tile: "bg-violet-50 text-violet-700" },
  system: { icon: Info, tile: "bg-slate-100 text-slate-600" },
};

export function NotificationBell() {
  const { activeBusinessId, can } = useBusiness();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<BadgeState | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [markingAll, setMarkingAll] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeBusinessId) return;
    let cancelled = false;

    notificationService.getBadge(activeBusinessId).then(
      (badge) => {
        if (cancelled) return;
        setState({
          businessId: activeBusinessId,
          status: "ready",
          unreadCount: badge.unread_count,
          latest: badge.latest,
        });
      },
      (error: unknown) => {
        if (cancelled) return;
        setState({
          businessId: activeBusinessId,
          status: "error",
          unreadCount: 0,
          latest: [],
          error: getErrorMessage(error, "Notifications could not be loaded."),
        });
      },
    );

    return () => {
      cancelled = true;
    };
  }, [activeBusinessId, reloadToken]);

  if (!can("notifications:view")) return null;

  const current = state && state.businessId === activeBusinessId ? state : null;
  const loading = !current;
  const unreadCount = current?.unreadCount ?? 0;

  async function handleMarkAllRead() {
    if (!activeBusinessId || !current || current.unreadCount === 0) return;
    const businessId = activeBusinessId;
    setMarkingAll(true);
    try {
      const result = await notificationService.markAllRead(businessId);
      const now = new Date().toISOString();
      setState((previous) =>
        previous && previous.businessId === businessId
          ? {
              ...previous,
              unreadCount: 0,
              latest: previous.latest.map((item) => ({
                ...item,
                is_read: true,
                read_at: item.read_at ?? now,
              })),
            }
          : previous,
      );
      toast.success("All notifications marked as read", {
        description: `${result.updated_count} notification${result.updated_count === 1 ? "" : "s"} updated.`,
      });
    } catch (error) {
      toast.error("Could not update notifications", { description: getErrorMessage(error) });
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleOpenNotification(notification: Notification) {
    setOpen(false);
    if (notification.is_read || !activeBusinessId) return;

    const businessId = activeBusinessId;
    setPendingId(notification.id);
    setState((previous) =>
      previous && previous.businessId === businessId
        ? {
            ...previous,
            unreadCount: Math.max(0, previous.unreadCount - 1),
            latest: previous.latest.map((item) =>
              item.id === notification.id
                ? { ...item, is_read: true, read_at: new Date().toISOString() }
                : item,
            ),
          }
        : previous,
    );

    try {
      await notificationService.markRead(businessId, notification.id);
    } catch (error) {
      toast.error("Could not mark the notification as read", {
        description: getErrorMessage(error),
      });
    } finally {
      setPendingId(null);
    }
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative size-9 rounded-full"
          aria-label={
            unreadCount > 0 ? `Notifications, ${unreadCount} unread` : "Notifications"
          }
        >
          <Bell className="size-[1.15rem]" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute top-1 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[0.625rem] leading-none font-bold text-white ring-2 ring-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={10}
        className="w-[min(360px,calc(100vw-1.5rem))] gap-0 overflow-hidden p-0"
      >
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <p className="font-heading text-sm font-semibold text-slate-900">Notifications</p>
            {unreadCount > 0 && (
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[0.6875rem] font-semibold text-blue-700">
                {unreadCount} new
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={markingAll || loading || unreadCount === 0}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-blue-50 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40"
          >
            {markingAll ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <CheckCheck className="size-3.5" aria-hidden="true" />
            )}
            Mark all read
          </button>
        </div>

        <div className="max-h-[340px] overflow-y-auto">
          {loading && (
            <div className="space-y-2 p-4" aria-busy="true" aria-label="Loading notifications">
              {[0, 1, 2].map((index) => (
                <div key={index} className="flex animate-pulse gap-3">
                  <div className="size-9 shrink-0 rounded-lg bg-slate-100" />
                  <div className="flex-1 space-y-2 py-0.5">
                    <div className="h-3 w-2/3 rounded bg-slate-100" />
                    <div className="h-3 w-full rounded bg-slate-100" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && current.status === "error" && (
            <div className="flex flex-col items-center px-4 py-8 text-center">
              <span className="flex size-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <TriangleAlert className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-medium text-slate-900">
                Could not load notifications
              </p>
              <p className="mt-1 text-xs text-slate-500">{current.error}</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => setReloadToken((token) => token + 1)}
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          )}

          {!loading && current.status === "ready" && current.latest.length === 0 && (
            <div className="flex flex-col items-center px-4 py-10 text-center">
              <span className="flex size-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                <BellOff className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-medium text-slate-900">You&apos;re all caught up</p>
              <p className="mt-1 text-xs text-slate-500">
                Stock alerts and import results will appear here.
              </p>
            </div>
          )}

          {!loading && current.status === "ready" && current.latest.length > 0 && (
            <ul className="divide-y divide-border/70">
              {current.latest.map((notification) => {
                const meta = NOTIFICATION_ICONS[notification.type];
                const body = (
                  <>
                    <span
                      className={cn(
                        "flex size-9 shrink-0 items-center justify-center rounded-lg",
                        meta.tile,
                      )}
                    >
                      <meta.icon className="size-4.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span
                          className={cn(
                            "text-[0.8125rem] leading-snug text-slate-900",
                            notification.is_read ? "font-medium" : "font-semibold",
                          )}
                        >
                          {notification.title}
                        </span>
                        {!notification.is_read && (
                          <span
                            className="mt-1.5 size-2 shrink-0 rounded-full bg-primary"
                            aria-label="Unread"
                          />
                        )}
                      </span>
                      <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-slate-600">
                        {notification.message}
                      </span>
                      <span className="mt-1.5 block text-[0.6875rem] text-slate-400">
                        {formatRelativeTime(notification.created_at)}
                        {pendingId === notification.id ? " · updating…" : ""}
                      </span>
                    </span>
                  </>
                );

                return (
                  <li key={notification.id}>
                    {notification.link ? (
                      <Link
                        href={notification.link}
                        onClick={() => handleOpenNotification(notification)}
                        className={cn(
                          "flex gap-3 px-4 py-3 transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40 focus-visible:outline-none",
                          !notification.is_read && "bg-blue-50/40",
                        )}
                      >
                        {body}
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleOpenNotification(notification)}
                        className={cn(
                          "flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/40 focus-visible:outline-none",
                          !notification.is_read && "bg-blue-50/40",
                        )}
                      >
                        {body}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-border bg-muted/40 px-4 py-2.5 text-center">
          <Link
            href="/dashboard/notifications"
            onClick={() => setOpen(false)}
            className="rounded-sm text-xs font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            View all notifications
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
