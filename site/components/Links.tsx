"use client";

import type { ReactNode } from "react";
import { agentBus } from "@/lib/agent-bus";
import { goTo } from "@/lib/runtime";
import type { SectionId } from "@/content/site";

/* An in-page link that scrolls smoothly to a section. */
export function SectionLink({ to, className, cur, children }: { to: SectionId; className?: string; cur?: string; children: ReactNode }) {
  return (
    <a
      href={`#${to}`}
      data-to={to}
      data-cur={cur}
      className={className}
      onClick={(e) => {
        e.preventDefault();
        goTo(to);
      }}
    >
      {children}
    </a>
  );
}

/* Any button that opens the AI console. `starter` asks one of the suggested questions straight away. */
export function AgentButton({
  className,
  cur,
  starter,
  toggle,
  label,
  children,
}: {
  className?: string;
  cur?: string;
  starter?: number;
  toggle?: boolean;
  label?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      className={className}
      data-cur={cur}
      aria-label={label}
      onClick={(e) => agentBus.emit(toggle ? { type: "toggle", from: e.currentTarget } : { type: "open", from: e.currentTarget, starter })}
    >
      {children}
    </button>
  );
}
