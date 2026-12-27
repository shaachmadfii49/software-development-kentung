import { Bot, Calculator, UserCheck } from "lucide-react";
import type { ActorType } from "@/types/scam";

export function RoleBadge({ actor }: { actor: ActorType }) {
  if (actor === "ai_agent") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
        <Bot className="h-3 w-3" />
        AI Agent
      </span>
    );
  }
  if (actor === "system") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
        <Calculator className="h-3 w-3" />
        Sistem Biasa
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
      <UserCheck className="h-3 w-3" />
      Kamu (Bosnya)
    </span>
  );
}
