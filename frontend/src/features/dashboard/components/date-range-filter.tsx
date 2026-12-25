"use client";

import { useState } from "react";
import { CalendarDays, CalendarRange, Check, ChevronDown } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  addDays,
  daysBetweenInclusive,
  fromISODate,
  isValidISODate,
  todayISO,
  toISODate,
} from "@/lib/date";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DashboardPreset, DashboardQuery } from "@/types";

const PRESETS: { value: Exclude<DashboardPreset, "custom">; label: string; shortLabel: string }[] = [
  { value: "today", label: "Today", shortLabel: "Today" },
  { value: "7d", label: "Last 7 days", shortLabel: "7 days" },
  { value: "month", label: "This month", shortLabel: "Month" },
];

const MAX_RANGE_DAYS = 366;

interface DateRangeFilterProps {
  value: DashboardQuery;
  onChange: (next: DashboardQuery) => void;
  /** Human-readable label of the range actually used in the response. */
  rangeLabel?: string;
  disabled?: boolean;
}

/**
 * Preset range segmented control with a custom date popover. Presets resolve on
 * the server (or mock), so "today", "7 days" and "this month" always follow the
 * business timezone rather than the browser's clock.
 */
export function DateRangeFilter({ value, onChange, rangeLabel, disabled }: DateRangeFilterProps) {
  const [customOpen, setCustomOpen] = useState(false);
  const today = todayISO();
  const isCustom = value.preset === "custom";

  return (
    <div className="flex min-w-0 flex-col gap-2 lg:items-end sm:flex-row sm:items-center sm:gap-3">
      <div
        role="group"
        aria-label="Date range"
        className="inline-flex w-fit max-w-full items-center gap-0.5 rounded-xl border border-border bg-muted/70 p-1"
      >
        {PRESETS.map((preset) => {
          const active = value.preset === preset.value;
          return (
            <button
              key={preset.value}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => onChange({ preset: preset.value })}
              className={cn(
                "h-8 rounded-lg px-3 text-xs font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-60",
                active
                  ? "bg-card text-foreground shadow-card"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span className="hidden sm:inline">{preset.label}</span>
              <span className="sm:hidden">{preset.shortLabel}</span>
            </button>
          );
        })}

        <Popover open={customOpen} onOpenChange={setCustomOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              disabled={disabled}
              aria-pressed={isCustom}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/40 disabled:cursor-not-allowed disabled:opacity-60",
                isCustom
                  ? "bg-card text-foreground shadow-card"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <CalendarRange className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Custom</span>
              <span className="sm:hidden">Dates</span>
              <ChevronDown className="size-3.5 opacity-60" aria-hidden="true" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" sideOffset={8} className="w-[min(336px,calc(100vw-2rem))] gap-0 p-0">
            {customOpen && (
              <CustomRangeForm
                initialFrom={isCustom && value.from ? value.from : toISODate(addDays(fromISODate(today), -29))}
                initialTo={isCustom && value.to ? value.to : today}
                today={today}
                onApply={(from, to) => {
                  onChange({ preset: "custom", from, to });
                  setCustomOpen(false);
                }}
                onCancel={() => setCustomOpen(false)}
              />
            )}
          </PopoverContent>
        </Popover>
      </div>

      {rangeLabel && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
          <span>{rangeLabel}</span>
        </p>
      )}
    </div>
  );
}

interface CustomRangeFormProps {
  initialFrom: string;
  initialTo: string;
  today: string;
  onApply: (from: string, to: string) => void;
  onCancel: () => void;
}

function quickRange(today: string, days: number): { from: string; to: string } {
  return { from: toISODate(addDays(fromISODate(today), -(days - 1))), to: today };
}

function CustomRangeForm({ initialFrom, initialTo, today, onApply, onCancel }: CustomRangeFormProps) {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);

  const validation = validateRange(from, to, today);

  function applyQuick(days: number) {
    const range = quickRange(today, days);
    setFrom(range.from);
    setTo(range.to);
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (validation) return;
        onApply(from, to);
      }}
      className="p-4"
    >
      <p className="font-heading text-sm font-semibold text-foreground">Custom date range</p>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Choose any period up to {MAX_RANGE_DAYS} days. Both dates are included.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <label htmlFor="range-from" className="text-xs font-medium text-slate-700">
            Start date
          </label>
          <Input
            id="range-from"
            type="date"
            value={from}
            max={today}
            onChange={(event) => setFrom(event.target.value)}
            aria-invalid={!!validation}
            className="h-10 px-3 text-sm"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="range-to" className="text-xs font-medium text-slate-700">
            End date
          </label>
          <Input
            id="range-to"
            type="date"
            value={to}
            max={today}
            onChange={(event) => setTo(event.target.value)}
            aria-invalid={!!validation}
            className="h-10 px-3 text-sm"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {[
          { label: "Last 30 days", days: 30 },
          { label: "Last 90 days", days: 90 },
        ].map((quick) => (
          <button
            key={quick.days}
            type="button"
            onClick={() => applyQuick(quick.days)}
            className="rounded-full border border-border bg-background px-2.5 py-1 text-[0.6875rem] font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            {quick.label}
          </button>
        ))}
      </div>

      <div className="mt-3 min-h-5">
        {validation ? (
          <p role="alert" className="text-xs font-medium text-rose-600">
            {validation}
          </p>
        ) : (
          <p className="flex items-center gap-1.5 text-xs text-emerald-700">
            <Check className="size-3.5" aria-hidden="true" />
            {daysBetweenInclusive(from, to)} day{daysBetweenInclusive(from, to) === 1 ? "" : "s"} ·{" "}
            {from === to
              ? formatDate(from, "medium")
              : `${formatDate(from, "short")} – ${formatDate(to, "medium")}`}
          </p>
        )}
      </div>

      <div className="mt-4 flex items-center justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={!!validation}>
          Apply range
        </Button>
      </div>
    </form>
  );
}

function validateRange(from: string, to: string, today: string): string | null {
  if (!from || !to) return "Choose both a start and an end date.";
  if (!isValidISODate(from) || !isValidISODate(to)) return "Enter valid dates.";
  if (from > to) return "The start date must be on or before the end date.";
  if (to > today) return "The end date cannot be in the future.";
  const days = daysBetweenInclusive(from, to);
  if (days > MAX_RANGE_DAYS) return `Choose a range of ${MAX_RANGE_DAYS} days or fewer.`;
  return null;
}
