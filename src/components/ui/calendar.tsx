import * as React from "react"
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker } from "react-day-picker"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"

export type CalendarProps = React.ComponentProps<typeof DayPicker>

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "dropdown-buttons",
  fromYear = 2022,
  toYear = 2032,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      captionLayout={captionLayout}
      fromYear={fromYear}
      toYear={toYear}
      className={cn("p-3 select-none", className)}
      classNames={{
        months: "flex flex-col sm:flex-row gap-4 sm:gap-6",
        month: "space-y-3",
        caption: "flex justify-center pt-1 relative items-center h-9 px-8",
        caption_label:
          "inline-flex items-center gap-1 rounded-md border border-border/70 bg-background/70 px-2 py-1 text-xs font-semibold text-foreground hover:bg-accent transition-colors cursor-pointer whitespace-nowrap",
        caption_dropdowns: "flex items-center justify-center gap-1.5",
        dropdown_month: "relative inline-flex items-center",
        dropdown_year: "relative inline-flex items-center",
        dropdown:
          "absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10 bg-popover text-popover-foreground",
        dropdown_icon: "w-3 h-3 text-muted-foreground shrink-0",
        vhidden: "sr-only",
        nav: "flex items-center gap-1",
        nav_button: cn(
          buttonVariants({ variant: "outline" }),
          "h-7 w-7 min-h-0 p-0 bg-background/60 border-border/80 text-muted-foreground hover:text-foreground hover:bg-accent hover:translate-y-0 cursor-pointer transition-colors"
        ),
        nav_button_previous: "absolute left-1",
        nav_button_next: "absolute right-1",
        table: "w-full border-collapse",
        head_row: "flex",
        head_cell:
          "text-muted-foreground rounded-md w-9 font-medium text-[11px] uppercase tracking-wider text-center py-1",
        row: "flex w-full mt-1.5",
        cell: cn(
          "h-9 w-9 text-center text-sm p-0 relative focus-within:relative focus-within:z-20",
          "[&:has([aria-selected])]:bg-primary/15",
          "[&:has([aria-selected].day-outside)]:bg-primary/5",
          "[&:has([aria-selected].day-range-start)]:rounded-l-md",
          "[&:has([aria-selected].day-range-end)]:rounded-r-md",
          "first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md"
        ),
        day: cn(
          buttonVariants({ variant: "ghost" }),
          "h-9 w-9 min-h-0 p-0 font-normal font-mono text-xs cursor-pointer hover:translate-y-0 hover:bg-accent hover:text-accent-foreground aria-selected:opacity-100 transition-colors"
        ),
        day_range_start:
          "day-range-start bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground rounded-l-md font-semibold",
        day_range_end:
          "day-range-end bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground rounded-r-md font-semibold",
        day_selected:
          "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground focus:bg-primary focus:text-primary-foreground font-semibold rounded-md",
        day_today:
          "bg-accent text-accent-foreground font-semibold ring-1 ring-primary/40",
        day_outside:
          "day-outside text-muted-foreground/50 aria-selected:bg-primary/10 aria-selected:text-muted-foreground",
        day_disabled: "text-muted-foreground/40 opacity-50 cursor-not-allowed",
        day_range_middle:
          "aria-selected:bg-transparent aria-selected:text-foreground dark:aria-selected:text-foreground rounded-none font-medium",
        day_hidden: "invisible",
        ...classNames,
      }}
      components={{
        IconLeft: ({ className, ...props }) => (
          <ChevronLeft className={cn("h-4 w-4", className)} {...props} />
        ),
        IconRight: ({ className, ...props }) => (
          <ChevronRight className={cn("h-4 w-4", className)} {...props} />
        ),
        IconDropdown: ({ className, ...props }) => (
          <ChevronDown className={cn("h-3 w-3 opacity-70", className)} {...props} />
        ),
      }}
      {...props}
    />
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
