import type { ActorType } from "@/types/scam";

const AGENT = "bg-raised border border-line text-ink-secondary";
const ROLES: Partial<Record<ActorType, { label: string; cls: string; dot: string }>> = {
  ai_agent: { label: "AI Agent", cls: AGENT, dot: "bg-[#1d4ed8]" },
  system: { label: "Sistem", cls: AGENT, dot: "bg-ink-muted" },
};
const PELAPOR = { label: "Pelapor", cls: "bg-positive-soft border border-positive-border text-positive", dot: "bg-positive" };

export function RoleBadge({ actor }: { actor: ActorType }) {
  const { label, cls, dot } = ROLES[actor] ?? PELAPOR;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-mono ${cls}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
}
