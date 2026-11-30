"use client";

import type { ReactNode } from "react";
import { trackContactClick } from "@/lib/tracking-client";

type Props = {
  kind: "phone" | "viber";
  href: string;
  className?: string;
  children: ReactNode;
  ariaLabel?: string;
};

export function ContactLink({
  kind,
  href,
  className,
  children,
  ariaLabel,
}: Props) {
  return (
    <a
      href={href}
      className={className}
      aria-label={ariaLabel}
      onClick={() => trackContactClick(kind)}
    >
      {children}
    </a>
  );
}
