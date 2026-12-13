import React, { useEffect, useState } from "react";
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfYear,
  format,
  isValid,
  startOfMonth,
  startOfYear,
} from "date-fns";
import { Calendar as CalendarIcon, X } from "lucide-react";
import type { DateRange } from "react-day-picker";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

function parseLocalDate(value?: string | null): Date | undefined {
  if (!value) return undefined;
  const parts = value.split("-");
  if (parts.length !== 3) return undefined;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return undefined;
  }
  const d = new Date(year, month, day);
  return isValid(d) ? d : undefined;
}

function toIsoDate(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

interface DatePickerProps {
  id?: string;
  value?: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  clearable?: boolean;
  disabled?: boolean;
  className?: string;
  ariaLabel?: string;
}

export function DatePicker({
  id,
  value,
  onChange,
  placeholder = "Select date",
  clearable = false,
  disabled = false,
  className,
  ariaLabel,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const selectedDate = parseLocalDate(value);

  const handleSelect = (date?: Date) => {
    if (!date) return;
    onChange(toIsoDate(date));
    setOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange("");
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-label={ariaLabel || placeholder}
          className={cn(
            "flex h-9 w-full items-center justify-between gap-2 rounded-md border border-border bg-background/60 px-3 py-1.5 text-left text-xs font-mono transition-colors",
            "hover:bg-accent/50 hover:border-ring/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
            "cursor-pointer disabled:cursor-not-allowed disabled:opacity-50",
            selectedDate ? "text-foreground" : "text-muted-foreground",
            className,
          )}
        >
          <span className="flex items-center gap-2 min-w-0">
            <CalendarIcon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <span className="truncate">
              {selectedDate ? format(selectedDate, "MMM d, yyyy") : placeholder}
            </span>
          </span>

          {clearable && selectedDate && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear date"
              onClick={handleClear}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleClear(e as unknown as React.MouseEvent);
                }
              }}
              className="p-0.5 rounded-sm text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer shrink-0"
            >
              <X className="w-3 h-3" />
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        collisionPadding={12}
        className="w-auto p-0 bg-popover border-border shadow-xl"
      >
        <Calendar
          mode="single"
          selected={selectedDate}
          defaultMonth={selectedDate}
          onSelect={handleSelect}
          initialFocus
        />
        <div className="px-3 py-2 border-t border-border/60 bg-muted/20 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-xs cursor-pointer hover:translate-y-0"
            onClick={() => {
              onChange(toIsoDate(new Date()));
              setOpen(false);
            }}
          >
            Today
          </Button>
          {clearable && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground cursor-pointer hover:translate-y-0"
              onClick={() => {
                onChange("");
                setOpen(false);
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

interface DateRangePickerProps {
  from: string;
  to: string;
  onChange: (range: { from: string; to: string }) => void;
  placeholder?: string;
  className?: string;
  ariaLabel?: string;
}

export function DateRangePicker({
  from,
  to,
  onChange,
  placeholder = "Travel date range",
  className,
  ariaLabel,
}: DateRangePickerProps) {
  const [open, setOpen] = useState(false);

  const fromDate = parseLocalDate(from);
  const toDate = parseLocalDate(to);
  const hasRange = Boolean(fromDate || toDate);

  const today = new Date();
  const [startMonth, setStartMonth] = useState<Date>(() => fromDate || startOfMonth(today));
  const [endMonth, setEndMonth] = useState<Date>(
    () => toDate || addMonths(startOfMonth(today), 1),
  );

  // Sync displayed calendar months when opening or when external range resets
  useEffect(() => {
    if (open) {
      setStartMonth(fromDate || startOfMonth(today));
      setEndMonth(toDate || addMonths(fromDate || startOfMonth(today), 1));
    }
  }, [open]);

  const selectedRange: DateRange | undefined = hasRange
    ? { from: fromDate, to: toDate }
    : undefined;

  const formatTriggerLabel = () => {
    if (fromDate && toDate) {
      return `${format(fromDate, "MMM d, yyyy")} – ${format(toDate, "MMM d, yyyy")}`;
    }
    if (fromDate) {
      return `From ${format(fromDate, "MMM d, yyyy")}`;
    }
    if (toDate) {
      return `Until ${format(toDate, "MMM d, yyyy")}`;
    }
    return placeholder;
  };

  // Independent start-date selection (allows any month/year gap like Jan -> Jul)
  const handleStartDaySelect = (clickedDate: Date | undefined) => {
    if (!clickedDate) return;
    const pickedIso = toIsoDate(clickedDate);
    if (to && pickedIso > to) {
      onChange({ from: pickedIso, to: "" });
    } else {
      onChange({ from: pickedIso, to });
    }
  };

  // Independent end-date selection (allows any month/year gap like Jan -> Jul)
  const handleEndDaySelect = (clickedDate: Date | undefined) => {
    if (!clickedDate) return;
    const pickedIso = toIsoDate(clickedDate);
    if (from && pickedIso < from) {
      onChange({ from: pickedIso, to: from });
    } else {
      onChange({ from, to: pickedIso });
    }
  };

  const applyPreset = (start: Date, end: Date) => {
    onChange({
      from: toIsoDate(start),
      to: toIsoDate(end),
    });
    setStartMonth(startOfMonth(start));
    setEndMonth(startOfMonth(end));
  };

  const handleClear = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    onChange({ from: "", to: "" });
  };

  const presets = [
    { label: "Next 7 Days", start: today, end: addDays(today, 7) },
    { label: "Next 30 Days", start: today, end: addDays(today, 30) },
    { label: "Next 90 Days", start: today, end: addDays(today, 90) },
    { label: "This Month", start: startOfMonth(today), end: endOfMonth(today) },
    { label: "Full Year", start: startOfYear(today), end: endOfYear(today) },
  ];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={ariaLabel || placeholder}
          className={cn(
            "flex h-9 items-center justify-between gap-2.5 rounded-md border border-border bg-background/60 px-3 py-1.5 text-left text-xs font-mono transition-colors",
            "hover:bg-accent/50 hover:border-ring/60 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
            "cursor-pointer min-w-[235px] sm:min-w-[260px]",
            hasRange ? "text-foreground border-primary/40 bg-primary/5" : "text-muted-foreground",
            className,
          )}
        >
          <span className="flex items-center gap-2 min-w-0">
            <CalendarIcon
              className={cn(
                "w-3.5 h-3.5 shrink-0",
                hasRange ? "text-primary" : "text-muted-foreground",
              )}
            />
            <span className="truncate">{formatTriggerLabel()}</span>
          </span>

          {hasRange && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear date range"
              onClick={handleClear}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleClear();
                }
              }}
              className="p-0.5 rounded-sm text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        collisionPadding={12}
        className="w-auto max-w-[calc(100vw-24px)] max-h-[85vh] overflow-y-auto p-0 bg-popover border-border shadow-xl"
      >
        {/* Quick Presets */}
        <div className="px-3 py-2.5 border-b border-border/60 bg-muted/20 flex flex-wrap items-center gap-1.5">
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset.start, preset.end)}
              className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-background/70 border border-border/70 text-muted-foreground hover:text-foreground hover:border-primary/40 hover:bg-primary/10 transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Two Independent Month/Year Calendars (Start Date + End Date) */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border/60">
          {/* Start Date Calendar */}
          <div className="flex flex-col" data-range-pane="start">
            <div className="px-3.5 pt-2.5 pb-1 flex items-center justify-between text-[11px]">
              <span className="uppercase tracking-wider font-semibold text-muted-foreground">
                From Date
              </span>
              <span className="font-mono text-foreground font-medium">
                {fromDate ? format(fromDate, "MMM d, yyyy") : "Not set"}
              </span>
            </div>
            <Calendar
              mode="range"
              selected={selectedRange}
              month={startMonth}
              onMonthChange={setStartMonth}
              onDayClick={handleStartDaySelect}
              initialFocus
            />
          </div>

          {/* End Date Calendar */}
          <div className="flex flex-col" data-range-pane="end">
            <div className="px-3.5 pt-2.5 pb-1 flex items-center justify-between text-[11px]">
              <span className="uppercase tracking-wider font-semibold text-muted-foreground">
                To Date
              </span>
              <span className="font-mono text-foreground font-medium">
                {toDate ? format(toDate, "MMM d, yyyy") : "Not set"}
              </span>
            </div>
            <Calendar
              mode="range"
              selected={selectedRange}
              month={endMonth}
              onMonthChange={setEndMonth}
              onDayClick={handleEndDaySelect}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-3 py-2.5 border-t border-border/60 bg-muted/20 flex items-center justify-between gap-3">
          <span className="text-[11px] font-mono text-muted-foreground truncate">
            {fromDate && toDate
              ? `${format(fromDate, "MMM d, yyyy")} – ${format(toDate, "MMM d, yyyy")}`
              : fromDate
                ? `From ${format(fromDate, "MMM d, yyyy")} — choose To Date`
                : "Use month/year dropdowns to pick any custom range"}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            {hasRange && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer hover:translate-y-0"
                onClick={() => handleClear()}
              >
                Clear
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              className="h-7 px-3 text-xs cursor-pointer hover:translate-y-0"
              onClick={() => setOpen(false)}
            >
              Done
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
