"use client";

import { BusinessSwitcher } from "./business-switcher";
import { MobileNav } from "./mobile-nav";
import { NotificationBell } from "./notification-bell";
import { UserMenu } from "./user-menu";

/** Sticky dashboard header: mobile nav trigger, tenant selector and account controls. */
export function DashboardTopbar() {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-border bg-background/90 px-4 backdrop-blur-md supports-[backdrop-filter]:bg-background/80 sm:gap-3 sm:px-6 lg:px-8">
      <MobileNav />
      <div className="min-w-0 flex-1">
        <BusinessSwitcher />
      </div>
      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <NotificationBell />
        <span className="mx-0.5 hidden h-6 w-px bg-border sm:block" aria-hidden="true" />
        <UserMenu />
      </div>
    </header>
  );
}
