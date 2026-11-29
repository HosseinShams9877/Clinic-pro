"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

export function PanelContent({ section, className, children }: {
  section: string; className: string; children: ReactNode;
}) {
  const scrollArea = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const area = scrollArea.current;
    if (!area) return;
    area.scrollTop = 0;
  }, [section]);
  return <div ref={scrollArea} className={"panel-content " + className} tabIndex={0} role="region" aria-label="محتوای پنل">
    {children}
  </div>;
}
