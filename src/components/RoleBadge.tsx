import type { ActorType } from "@/types/scam";

export function RoleBadge({ actor }: { actor: ActorType }) {
  if (actor === "ai_agent") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded bg-raised border border-line px-2 py-0.5 text-xs font-mono text-ink-secondary">
        <span className="h-1.5 w-1.5 rounded-full bg-[#1d4ed8]" />
        AI Agent
      </span>
    );
  }
  if (actor === "system") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded bg-raised border border-line px-2 py-0.5 text-xs font-mono text-ink-secondary">
        <span className="h-1.5 w-1.5 rounded-full bg-ink-muted" />
        Sistem
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded bg-positive-soft border border-positive-border px-2 py-0.5 text-xs font-mono text-positive">
      <span className="h-1.5 w-1.5 rounded-full bg-positive" />
      Pelapor
    </span>
  );
}
