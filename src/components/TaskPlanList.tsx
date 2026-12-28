import type { LucideIcon } from "lucide-react";
import {
  Ban,
  CheckCircle2,
  Clock,
  Hand,
  Loader2,
  MinusCircle,
} from "lucide-react";
import { RoleBadge } from "@/components/RoleBadge";
import type { TaskPlanItem } from "@/types/scam";

const STATUS: Record<string, { icon: LucideIcon; tone: string; bg: string }> = {
  done: { icon: CheckCircle2, tone: "text-positive", bg: "bg-surface" },
  in_progress: { icon: Loader2, tone: "text-ink animate-spin", bg: "bg-raised/70" },
  waiting_human: { icon: Hand, tone: "text-caution", bg: "bg-caution-soft/50" },
  blocked: { icon: Ban, tone: "text-signal", bg: "bg-signal-soft/50" },
  skipped: { icon: MinusCircle, tone: "text-ink-muted", bg: "bg-surface" },
  default: { icon: Clock, tone: "text-ink-muted", bg: "bg-surface" },
};

export function TaskPlanList({ items }: { items: TaskPlanItem[] }) {
  return (
    <div className="divide-y divide-line border border-line rounded-xl bg-surface overflow-hidden">
      {items.map((item, idx) => {
        const { icon: Icon, tone, bg } = STATUS[item.status] ?? STATUS.default;
        return (
          <div
            key={item.id}
            className={`flex items-start gap-3 p-4 transition-colors ${bg}`}
          >
            <div className="mt-0.5 flex h-5 w-5 items-center justify-center shrink-0">
              <Icon className={`h-4 w-4 shrink-0 ${tone}`} strokeWidth={1.5} />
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
