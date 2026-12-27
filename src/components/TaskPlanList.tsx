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
    <div className="space-y-2.5">
      {items.map((item, idx) => {
        const icon = (() => {
          switch (item.status) {
            case "done":
              return <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />;
            case "in_progress":
              return <Loader2 className="h-5 w-5 text-blue-600 animate-spin shrink-0" />;
            case "waiting_human":
              return <Hand className="h-5 w-5 text-amber-600 shrink-0" />;
            case "blocked":
              return <Ban className="h-5 w-5 text-red-600 shrink-0" />;
            case "skipped":
              return <MinusCircle className="h-5 w-5 text-slate-400 shrink-0" />;
            default:
              return <Clock className="h-5 w-5 text-slate-400 shrink-0" />;
          }
        })();

        const ring =
          item.status === "waiting_human"
            ? "border-amber-200 bg-amber-50/70"
            : item.status === "in_progress"
              ? "border-blue-200 bg-blue-50/60"
              : item.status === "blocked"
                ? "border-red-200 bg-red-50/60"
                : "border-slate-200 bg-white";

        return (
          <div
            key={item.id}
            className={`flex items-start gap-3 rounded-xl border p-3.5 transition-all ${ring}`}
          >
            <div className="mt-0.5">{icon}</div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono font-semibold text-slate-400">
                  0{idx + 1}
                </span>
                <span className="font-semibold text-sm text-slate-900">
                  {item.title}
                </span>
                <RoleBadge actor={item.actor} />
              </div>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                {item.detail}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
