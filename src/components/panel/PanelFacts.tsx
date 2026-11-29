import type { ReactNode } from "react";

export function PanelFacts({ items, simple = false, className }: {
  items: readonly (readonly [string, ReactNode])[]; simple?: boolean; className?: string;
}) {
  return <dl className={className ?? (simple ? "doctor-definition" : "reception-info")}>
    {items.map(([label, value]) => simple
      ? <Pair key={label} label={label} value={value} />
      : <div key={label}><Pair label={label} value={value} /></div>)}
  </dl>;
}

function Pair({ label, value }: { label: string; value: ReactNode }) {
  return <><dt>{label}</dt><dd>{value ?? "—"}</dd></>;
}
