import { isToday, isYesterday } from "date-fns";
import { formatDayLabel } from "@shared/lib/dates";

export interface MessageDateSeparatorProps {
  iso: string;
}

function label(iso: string): string {
  const date = new Date(iso);
  if (isToday(date)) return "Aujourd'hui";
  if (isYesterday(date)) return "Hier";
  return formatDayLabel(iso);
}

export function MessageDateSeparator({ iso }: MessageDateSeparatorProps) {
  return (
    <div className="flex items-center justify-center pt-4 pb-2">
      <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-body-sm font-medium text-muted-foreground">
        {label(iso)}
      </span>
    </div>
  );
}
