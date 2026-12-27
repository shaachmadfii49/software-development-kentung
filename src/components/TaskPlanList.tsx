import {
  CheckCircle2,
  Clock,
  Hand,
  Loader2,
  Ban,
  MinusCircle,
} from "lucide-react";
import { RoleBadge } from "@/components/RoleBadge";
import type { TaskPlanItem } from "@/types/scam";

export function TaskPlanList({ items }: { items: TaskPlanItem[] }) {
  return (
    <div className="divide-y divide-line border border-line rounded-xl bg-surface overflow-hidden">
      {items.map((item, idx) => {
        const icon = (() => {
          switch (item.status) {
            case "done":
              return (
                <CheckCircle2
                  className="h-4 w-4 text-positive shrink-0"
                  strokeWidth={1.5}
                />
              );
            case "in_progress":
              return (
                <Loader2
                  className="h-4 w-4 text-ink animate-spin shrink-0"
                  strokeWidth={1.5}
                />
              );
            case "waiting_human":
              return (
                <Hand
                  className="h-4 w-4 text-caution shrink-0"
                  strokeWidth={1.5}
                />
              );
            case "blocked":
              return (
                <Ban
                  className="h-4 w-4 text-signal shrink-0"
                  strokeWidth={1.5}
                />
              );
            case "skipped":
              return (
                <MinusCircle
                  className="h-4 w-4 text-ink-muted shrink-0"
                  strokeWidth={1.5}
                />
              );
            default:
              return (
                <Clock
                  className="h-4 w-4 text-ink-muted shrink-0"
                  strokeWidth={1.5}
                />
              );
          }
        })();

        const bg =
          item.status === "waiting_human"
            ? "bg-caution-soft/50"
            : item.status === "in_progress"
              ? "bg-raised/70"
              : item.status === "blocked"
                ? "bg-signal-soft/50"
                : "bg-surface";

        return (
          <div
            key={item.id}
            className={`flex items-start gap-3 p-4 transition-colors ${bg}`}
          >
            <div className="mt-0.5 flex h-5 w-5 items-center justify-center shrink-0">
              {icon}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-mono text-ink-muted tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="font-medium text-sm text-ink">
                    {item.title}
                  </span>
                </div>
                <RoleBadge actor={item.actor} />
              </div>
              <p className="mt-1 text-xs text-ink-secondary leading-relaxed">
                {item.detail}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
