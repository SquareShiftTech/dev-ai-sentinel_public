import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

function isFutureDate(date: Date): boolean {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  return d > t;
}

function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

interface DateRangeFilterProps {
  from: Date | undefined;
  to: Date | undefined;
  onFromChange: (date: Date | undefined) => void;
  onToChange: (date: Date | undefined) => void;
}

export function DateRangeFilter({ from, to, onFromChange, onToChange }: DateRangeFilterProps) {
  const handleFromSelect = (date: Date | undefined) => {
    if (date && to != null && startOfDay(date) > startOfDay(to)) onToChange(undefined);
    onFromChange(date);
  };
  const handleToSelect = (date: Date | undefined) => {
    if (date && from != null && startOfDay(date) < startOfDay(from)) onFromChange(undefined);
    onToChange(date);
  };
  const fromDisabled = (date: Date) => isFutureDate(date) || (to != null && startOfDay(date) > startOfDay(to));
  const toDisabled = (date: Date) => isFutureDate(date) || (from != null && startOfDay(date) < startOfDay(from));

  return (
    <div className="flex items-center gap-2">
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className={cn("gap-1.5 text-xs font-normal", !from && "text-muted-foreground")}>
            <CalendarIcon className="w-3.5 h-3.5" />
            {from ? format(from, "MMM dd, yyyy") : "From"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar mode="single" selected={from} onSelect={handleFromSelect} disabled={fromDisabled} className="p-3" />
        </PopoverContent>
      </Popover>
      <span className="text-muted-foreground text-xs">→</span>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className={cn("gap-1.5 text-xs font-normal", !to && "text-muted-foreground")}>
            <CalendarIcon className="w-3.5 h-3.5" />
            {to ? format(to, "MMM dd, yyyy") : "To"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar mode="single" selected={to} onSelect={handleToSelect} disabled={toDisabled} className="p-3" />
        </PopoverContent>
      </Popover>
    </div>
  );
}
