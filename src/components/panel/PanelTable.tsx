import type { ReactNode } from "react";

export function PanelTable({ headings, rows, label, className = "", tableClassName, mobileLabels = false }: {
  headings: readonly string[]; rows: readonly (readonly ReactNode[])[];
  label?: string; className?: string; tableClassName?: string; mobileLabels?: boolean;
}) {
  return <div className={"doctor-table-wrap " + className} tabIndex={0} role="region" aria-label={label ?? headings[0]}>
    <table className={tableClassName}>
      <thead><tr>{headings.map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
      <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, column) =>
        <td key={column} data-label={mobileLabels ? headings[column] : undefined}>{cell}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}
